import {
  enforceImageModeration,
  isBlackReplacementImage,
  isImageAlreadyVerifiedClean,
  syncBlackAvatarAcrossUserContent,
  saveServerModerationKey,
  triggerBackgroundModerationSweep,
  BLACK_REPLACEMENT_IMAGE,
  USER_MODERATION_REMOVAL_MESSAGE,
} from '../lib/imageModeration';
import { Router } from 'express';
import { db } from '@workspace/db';
import {
  usersTable,
  novelsTable,
  followsTable,
  libraryTable,
  readingProgressTable,
  commentsTable,
  likesTable,
  notificationsTable,
} from '@workspace/db/schema';
import { eq, ilike, or, desc, sql } from 'drizzle-orm';

const router = Router();

const isAdminEmail = (email?: string | null): boolean => {
  if (!email) return false;
  const clean = String(email).trim().toLowerCase();
  return (
    clean === 'ahmad.meshaal.2040@gmail.com' ||
    clean === 'ahnad.meshaal.2040@gmail.com'
  );
};

const sanitizeUser = (user: any) => {
  if (!user) return user;
  return {
    ...user,
    role: isAdminEmail(user.email) ? 'admin' : 'user'
  };
};

async function moderateUserRecordIfNeeded(user: any, extraApiKey?: string) {
  if (!user) return { user, moderationNotice: undefined as string | undefined };
  let updatedUser = { ...user };
  let moderationNotice: string | undefined;

  if (updatedUser.photoURL && !isImageAlreadyVerifiedClean(updatedUser.photoURL)) {
    const modRes = await enforceImageModeration({
      userUid: updatedUser.uid,
      displayName: updatedUser.displayName,
      username: updatedUser.username,
      imageUrl: updatedUser.photoURL,
      imageType: 'avatar',
      extraApiKey,
    });
    if (modRes.isProhibited) {
      updatedUser.photoURL = BLACK_REPLACEMENT_IMAGE;
      await syncBlackAvatarAcrossUserContent(updatedUser.uid);
      moderationNotice = USER_MODERATION_REMOVAL_MESSAGE;
    }
  }

  if (updatedUser.bannerURL && !isImageAlreadyVerifiedClean(updatedUser.bannerURL)) {
    const modRes = await enforceImageModeration({
      userUid: updatedUser.uid,
      displayName: updatedUser.displayName,
      username: updatedUser.username,
      imageUrl: updatedUser.bannerURL,
      imageType: 'banner',
      extraApiKey,
    });
    if (modRes.isProhibited) {
      updatedUser.bannerURL = BLACK_REPLACEMENT_IMAGE;
      await db
        .update(usersTable)
        .set({ bannerURL: BLACK_REPLACEMENT_IMAGE, updatedAt: new Date() })
        .where(eq(usersTable.uid, updatedUser.uid));
      moderationNotice = USER_MODERATION_REMOVAL_MESSAGE;
    }
  }

  return { user: updatedUser, moderationNotice };
}

router.get('/users', async (req, res) => {
  try {
    const extraApiKey = (req.headers['x-gemini-api-key'] as string) || '';
    triggerBackgroundModerationSweep(extraApiKey);

    const { q } = req.query as { q?: string };
    if (q) {
      const results = await db
        .select()
        .from(usersTable)
        .where(
          or(ilike(usersTable.displayName, `%${q}%`), ilike(usersTable.username!, `%${q}%`))
        )
        .limit(50);
      return res.json(results.map(sanitizeUser));
    }
    const results = await db.select().from(usersTable).limit(200);
    res.json(results.map(sanitizeUser));
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.get('/users/by-username/:username', async (req, res) => {
  try {
    const { username } = req.params;
    const extraApiKey = (req.headers['x-gemini-api-key'] as string) || '';
    const rows = await db
      .select()
      .from(usersTable)
      .where(ilike(usersTable.username!, username.trim().toLowerCase()))
      .limit(1);
    if (!rows.length) return res.status(404).json({ error: 'User not found' });
    const { user: moderatedUser } = await moderateUserRecordIfNeeded(rows[0], extraApiKey);
    res.json(sanitizeUser(moderatedUser));
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.get('/users/:uid', async (req, res) => {
  try {
    const { uid } = req.params;
    const extraApiKey = (req.headers['x-gemini-api-key'] as string) || '';
    // Try exact UID first
    let rows = await db.select().from(usersTable).where(eq(usersTable.uid, uid)).limit(1);

    // Fallback try by username
    if (!rows.length) {
      rows = await db.select().from(usersTable).where(ilike(usersTable.username!, uid.toLowerCase())).limit(1);
    }

    // Fallback try by email
    if (!rows.length && uid.includes('@')) {
      rows = await db.select().from(usersTable).where(ilike(usersTable.email!, uid.toLowerCase())).limit(1);
    }

    if (!rows.length) return res.status(404).json({ error: 'User not found' });
    if (isAdminEmail(rows[0].email) && extraApiKey) {
      await saveServerModerationKey(extraApiKey);
    }
    const { user: moderatedUser, moderationNotice } = await moderateUserRecordIfNeeded(rows[0], extraApiKey);
    res.json({
      ...sanitizeUser(moderatedUser),
      ...(moderationNotice ? { moderationNotice } : {}),
    });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.post('/users', async (req, res) => {
  try {
    const data = { ...req.body };
    if (!data.uid) return res.status(400).json({ error: 'uid required' });
    const extraApiKey = (req.headers['x-gemini-api-key'] as string) || '';
    if (isAdminEmail(data.email) && extraApiKey) {
      await saveServerModerationKey(extraApiKey);
    }
    let moderationNotice: string | undefined;

    // 1. Check if user already exists by exact UID
    const existingByUid = await db.select().from(usersTable).where(eq(usersTable.uid, data.uid)).limit(1);
    if (existingByUid.length) {
      const safeUpdate: Record<string, any> = { updatedAt: new Date() };
      if (data.email && data.email !== existingByUid[0].email) safeUpdate.email = data.email;
      if (data.displayName && (!existingByUid[0].displayName || existingByUid[0].displayName === 'كاتب مجهول')) {
        safeUpdate.displayName = data.displayName;
      }
      if (data.photoURL && !existingByUid[0].photoURL) {
        const modRes = await enforceImageModeration({
          userUid: data.uid,
          displayName: existingByUid[0].displayName || data.displayName,
          username: existingByUid[0].username || data.username,
          imageUrl: data.photoURL,
          imageType: 'avatar',
          extraApiKey,
        });
        safeUpdate.photoURL = modRes.finalUrl;
        if (modRes.isProhibited) moderationNotice = USER_MODERATION_REMOVAL_MESSAGE;
      }

      const updated = await db
        .update(usersTable)
        .set(safeUpdate)
        .where(eq(usersTable.uid, data.uid))
        .returning();
      const { user: moderatedUser, moderationNotice: existingNotice } = await moderateUserRecordIfNeeded(updated[0], extraApiKey);
      const finalNotice = moderationNotice || existingNotice;
      return res.json({
        ...sanitizeUser(moderatedUser),
        ...(finalNotice ? { moderationNotice: finalNotice } : {}),
      });
    }

    // 2. Check if user exists by EMAIL (e.g. seeded user logging in with same email but new Clerk UID)
    if (data.email) {
      const existingByEmail = await db
        .select()
        .from(usersTable)
        .where(ilike(usersTable.email!, data.email.trim().toLowerCase()))
        .limit(1);

      if (existingByEmail.length) {
        const oldUid = existingByEmail[0].uid;
        const newUid = data.uid;

        // If old UID is different, re-link all child table references from oldUid -> newUid
        if (oldUid !== newUid) {
          try {
            await db.update(novelsTable).set({ authorUid: newUid }).where(eq(novelsTable.authorUid, oldUid));
            await db.update(followsTable).set({ followerUid: newUid }).where(eq(followsTable.followerUid, oldUid));
            await db.update(followsTable).set({ followedUid: newUid }).where(eq(followsTable.followedUid, oldUid));
            await db.update(libraryTable).set({ uid: newUid }).where(eq(libraryTable.uid, oldUid));
            await db.update(readingProgressTable).set({ uid: newUid }).where(eq(readingProgressTable.uid, oldUid));
            await db.update(commentsTable).set({ authorUid: newUid }).where(eq(commentsTable.authorUid, oldUid));
            await db.update(likesTable).set({ uid: newUid }).where(eq(likesTable.uid, oldUid));
            await db.update(notificationsTable).set({ uid: newUid }).where(eq(notificationsTable.uid, oldUid));
          } catch (relErr) {
            req.log.warn(relErr, 'Error re-linking user child table references');
          }
        }

        const safeUpdate: Record<string, any> = {
          uid: newUid,
          updatedAt: new Date(),
        };
        if (data.displayName) safeUpdate.displayName = data.displayName;
        if (data.photoURL && !isBlackReplacementImage(existingByEmail[0].photoURL)) {
          const modRes = await enforceImageModeration({
            userUid: newUid,
            displayName: data.displayName || existingByEmail[0].displayName,
            username: existingByEmail[0].username || data.username,
            imageUrl: data.photoURL,
            imageType: 'avatar',
            extraApiKey,
          });
          safeUpdate.photoURL = modRes.finalUrl;
          if (modRes.isProhibited) moderationNotice = USER_MODERATION_REMOVAL_MESSAGE;
        }

        const updated = await db
          .update(usersTable)
          .set(safeUpdate)
          .where(eq(usersTable.uid, oldUid))
          .returning();
        return res.json({
          ...sanitizeUser(updated[0]),
          ...(moderationNotice ? { moderationNotice } : {}),
        });
      }
    }

    // 3. Prevent UNIQUE constraint violation on username
    let targetUsername = data.username ? data.username.toLowerCase().replace(/[^a-z0-9_]/g, '_') : '';
    if (!targetUsername) {
      targetUsername = `user_${Math.floor(100000 + Math.random() * 900000)}`;
    }

    const existingByUsername = await db
      .select()
      .from(usersTable)
      .where(ilike(usersTable.username!, targetUsername))
      .limit(1);

    if (existingByUsername.length) {
      targetUsername = `${targetUsername}_${Math.floor(1000 + Math.random() * 9000)}`;
    }
    data.username = targetUsername;

    if (data.photoURL && !isBlackReplacementImage(data.photoURL)) {
      const modRes = await enforceImageModeration({
        userUid: data.uid,
        displayName: data.displayName,
        username: targetUsername,
        imageUrl: data.photoURL,
        imageType: 'avatar',
        extraApiKey,
      });
      data.photoURL = modRes.finalUrl;
      if (modRes.isProhibited) moderationNotice = USER_MODERATION_REMOVAL_MESSAGE;
    }

    if (data.bannerURL && !isBlackReplacementImage(data.bannerURL)) {
      const modRes = await enforceImageModeration({
        userUid: data.uid,
        displayName: data.displayName,
        username: targetUsername,
        imageUrl: data.bannerURL,
        imageType: 'banner',
        extraApiKey,
      });
      data.bannerURL = modRes.finalUrl;
      if (modRes.isProhibited) moderationNotice = USER_MODERATION_REMOVAL_MESSAGE;
    }

    const inserted = await db.insert(usersTable).values({
      ...data,
      role: isAdminEmail(data.email) ? 'admin' : 'user',
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();

    res.status(201).json({
      ...sanitizeUser(inserted[0]),
      ...(moderationNotice ? { moderationNotice } : {}),
    });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.get('/users/check-username/:username', async (req, res) => {
  try {
    const { username } = req.params;
    const { currentUid } = req.query as { currentUid?: string };
    const cleanUsername = String(username).trim().toLowerCase();

    if (cleanUsername.length < 3 || cleanUsername.length > 30) {
      return res.json({ available: false, message: 'اسم المستخدم يجب أن يتكون من 3 إلى 30 حرفاً' });
    }
    if (!/^[a-z0-9_]+$/.test(cleanUsername)) {
      return res.json({ available: false, message: 'يسمح فقط بالأحرف الإنجليزية والأرقام والشرطة السفلية (_)' });
    }

    const existing = await db
      .select()
      .from(usersTable)
      .where(ilike(usersTable.username!, cleanUsername))
      .limit(1);

    if (existing.length > 0 && existing[0].uid !== currentUid) {
      return res.json({ available: false, message: 'اسم المستخدم هذا محجوز ومستخدم بالفعل' });
    }

    return res.json({ available: true, message: 'اسم المستخدم متاح' });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.put('/users/:uid', async (req, res) => {
  try {
    const { uid } = req.params;
    const { adminEmail, currentUserId, ...data } = req.body;
    delete data.uid;
    delete data.createdAt;
    const extraApiKey = (req.headers['x-gemini-api-key'] as string) || '';

    // Strict Admin Authorization Check:
    // If modifying another user's profile, require strictly that requester is ahmad.meshaal.2040@gmail.com
    if (currentUserId && currentUserId !== uid) {
      if (!isAdminEmail(adminEmail)) {
        return res.status(403).json({
          error: 'ممنوع: تعديل حسابات أو صور المستخدمين الآخرين محصور حصراً بالمدير ahmad.meshaal.2040@gmail.com فقط'
        });
      }
    }

    const existingRows = await db.select().from(usersTable).where(eq(usersTable.uid, uid)).limit(1);
    const existingTargetUser = existingRows[0];

    if ((isAdminEmail(adminEmail) || isAdminEmail(existingTargetUser?.email) || isAdminEmail(data.email)) && extraApiKey) {
      await saveServerModerationKey(extraApiKey);
    }

    // Role cannot be updated to admin unless the user's email is an admin email
    if (data.role) {
      const email = existingTargetUser?.email;
      if (!isAdminEmail(email)) {
        data.role = 'user';
      }
    }

    // Handle username update if provided
    if (data.username !== undefined && data.username !== null) {
      const cleanUsername = String(data.username).trim().toLowerCase();
      if (cleanUsername.length < 3 || cleanUsername.length > 30) {
        return res.status(400).json({
          error: 'اسم المستخدم يجب أن يتكون من 3 إلى 30 حرفاً'
        });
      }
      if (!/^[a-z0-9_]+$/.test(cleanUsername)) {
        return res.status(400).json({
          error: 'اسم المستخدم يجب أن يحتوي فقط على أحرف إنجليزية صغيرة، أرقام، أو شرطة سفلية (_)'
        });
      }

      // Check if another user already has this username
      const existingUser = await db
        .select()
        .from(usersTable)
        .where(ilike(usersTable.username!, cleanUsername))
        .limit(1);

      if (existingUser.length > 0 && existingUser[0].uid !== uid) {
        return res.status(409).json({
          error: 'اسم المستخدم هذا محجوز ومستخدم بالفعل من قبل حساب آخر. يرجى اختيار اسم مستخدم مختلف.'
        });
      }

      data.username = cleanUsername;
    }

    // Enforce Sharia & Islamic morals moderation on avatar and banner images
    let moderationNotice: string | undefined;
    let avatarReplacedWithBlack = false;

    if (typeof data.photoURL === 'string' && data.photoURL.trim() && !isBlackReplacementImage(data.photoURL)) {
      const modRes = await enforceImageModeration({
        userUid: uid,
        displayName: data.displayName || existingTargetUser?.displayName || 'مستخدم',
        username: data.username || existingTargetUser?.username || 'user',
        imageUrl: data.photoURL,
        imageType: 'avatar',
        extraApiKey,
      });
      if (modRes.isProhibited) {
        data.photoURL = BLACK_REPLACEMENT_IMAGE;
        avatarReplacedWithBlack = true;
        moderationNotice = USER_MODERATION_REMOVAL_MESSAGE;
      }
    } else if (data.photoURL === BLACK_REPLACEMENT_IMAGE) {
      avatarReplacedWithBlack = true;
    }

    if (typeof data.bannerURL === 'string' && data.bannerURL.trim() && !isBlackReplacementImage(data.bannerURL)) {
      const modRes = await enforceImageModeration({
        userUid: uid,
        displayName: data.displayName || existingTargetUser?.displayName || 'مستخدم',
        username: data.username || existingTargetUser?.username || 'user',
        imageUrl: data.bannerURL,
        imageType: 'banner',
        extraApiKey,
      });
      if (modRes.isProhibited) {
        data.bannerURL = BLACK_REPLACEMENT_IMAGE;
        moderationNotice = USER_MODERATION_REMOVAL_MESSAGE;
      }
    }

    const rows = await db.update(usersTable)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(usersTable.uid, uid))
      .returning();
    if (!rows.length) return res.status(404).json({ error: 'User not found' });

    if (avatarReplacedWithBlack) {
      await db.update(novelsTable).set({ authorPhoto: BLACK_REPLACEMENT_IMAGE }).where(eq(novelsTable.authorUid, uid)).catch(() => {});
      await db.update(commentsTable).set({ authorPhoto: BLACK_REPLACEMENT_IMAGE }).where(eq(commentsTable.authorUid, uid)).catch(() => {});
    }

    res.json({
      ...sanitizeUser(rows[0]),
      ...(moderationNotice ? { moderationNotice } : {}),
    });
  } catch (e: any) {
    req.log.error(e);
    if (e.code === '23505' || e.message?.includes('users_username_unique')) {
      return res.status(409).json({ error: 'اسم المستخدم هذا محجوز ومستخدم بالفعل من قبل حساب آخر.' });
    }
    res.status(500).json({ error: e.message });
  }
});

router.get('/users/:uid/stats', async (req, res) => {
  try {
    const { uid } = req.params;
    const { followsTable, libraryTable } = await import('@workspace/db/schema');
    const [followersCount, followingCount, novelsCount, libraryCount] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(followsTable).where(eq(followsTable.followedUid, uid)),
      db.select({ count: sql<number>`count(*)` }).from(followsTable).where(eq(followsTable.followerUid, uid)),
      db.select({ count: sql<number>`count(*)` }).from(novelsTable).where(eq(novelsTable.authorUid, uid)),
      db.select({ count: sql<number>`count(*)` }).from(libraryTable).where(eq(libraryTable.uid, uid)),
    ]);
    res.json({
      followersCount: Number(followersCount[0].count),
      followingCount: Number(followingCount[0].count),
      novelsCount: Number(novelsCount[0].count),
      libraryCount: Number(libraryCount[0].count),
    });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

export default router;

