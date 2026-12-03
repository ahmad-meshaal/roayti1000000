import { Router } from 'express';
import { db } from '@workspace/db';
import { novelsTable, likesTable, usersTable } from '@workspace/db/schema';
import { eq, and, desc, sql } from 'drizzle-orm';
import { sanitizeIslamicContent } from '../lib/sanitizer';
import {
  enforceImageModeration,
  isBlackReplacementImage,
  isImageAlreadyVerifiedClean,
  triggerBackgroundModerationSweep,
  BLACK_REPLACEMENT_IMAGE,
  USER_MODERATION_REMOVAL_MESSAGE,
} from '../lib/imageModeration';

const router = Router();

router.get('/novels', async (req, res) => {
  try {
    const extraApiKey = (req.headers['x-gemini-api-key'] as string) || '';
    triggerBackgroundModerationSweep(extraApiKey);

    const { authorUid, status, language } = req.query as Record<string, string>;
    let q = db.select().from(novelsTable).orderBy(desc(novelsTable.updatedAt));
    const conditions = [];
    if (authorUid) conditions.push(eq(novelsTable.authorUid, authorUid));
    if (status) conditions.push(eq(novelsTable.status, status));
    if (language && language !== 'all') conditions.push(eq(novelsTable.language!, language));
    const results = conditions.length
      ? await db.select().from(novelsTable).where(and(...conditions)).orderBy(desc(novelsTable.updatedAt))
      : await db.select().from(novelsTable).orderBy(desc(novelsTable.updatedAt));
    const sanitizedResults = results.map(n => ({
      ...n,
      title: sanitizeIslamicContent(n.title),
      summary: sanitizeIslamicContent(n.summary || ''),
    }));
    res.json(sanitizedResults);
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.get('/novels/:id', async (req, res) => {
  try {
    const extraApiKey = (req.headers['x-gemini-api-key'] as string) || '';
    const rows = await db.select().from(novelsTable).where(eq(novelsTable.id, req.params.id)).limit(1);
    if (!rows.length) return res.status(404).json({ error: 'Novel not found' });
    let novel = rows[0];
    let moderationNotice: string | undefined;

    if (novel.coverImage && !isImageAlreadyVerifiedClean(novel.coverImage)) {
      const modRes = await enforceImageModeration({
        userUid: novel.authorUid,
        displayName: novel.authorName || 'كاتب',
        imageUrl: novel.coverImage,
        imageType: 'novel_cover',
        novelId: novel.id,
        novelTitle: novel.title,
        extraApiKey,
      });
      if (modRes.isProhibited) {
        novel = { ...novel, coverImage: BLACK_REPLACEMENT_IMAGE };
        moderationNotice = USER_MODERATION_REMOVAL_MESSAGE;
        await db
          .update(novelsTable)
          .set({ coverImage: BLACK_REPLACEMENT_IMAGE, updatedAt: new Date() })
          .where(eq(novelsTable.id, novel.id))
          .catch(() => {});
      }
    }

    res.json({
      ...novel,
      title: sanitizeIslamicContent(novel.title),
      summary: sanitizeIslamicContent(novel.summary || ''),
      ...(moderationNotice ? { moderationNotice } : {}),
    });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.post('/novels', async (req, res) => {
  try {
    const data = { ...req.body };
    const extraApiKey = (req.headers['x-gemini-api-key'] as string) || '';
    const novelId = data.id || crypto.randomUUID();
    if (data.title) data.title = sanitizeIslamicContent(data.title);
    if (data.summary) data.summary = sanitizeIslamicContent(data.summary);

    let moderationNotice: string | undefined;
    let authorUsername = 'user';
    let authorDisplayName = data.authorName || 'كاتب';

    if (data.authorUid) {
      const authorRows = await db
        .select({ username: usersTable.username, displayName: usersTable.displayName, photoURL: usersTable.photoURL })
        .from(usersTable)
        .where(eq(usersTable.uid, data.authorUid))
        .limit(1);
      if (authorRows[0]) {
        authorUsername = authorRows[0].username || 'user';
        authorDisplayName = authorRows[0].displayName || authorDisplayName;
        if (isBlackReplacementImage(authorRows[0].photoURL)) {
          data.authorPhoto = BLACK_REPLACEMENT_IMAGE;
        }
      }
    }

    if (typeof data.coverImage === 'string' && data.coverImage.trim() && !isBlackReplacementImage(data.coverImage)) {
      const modRes = await enforceImageModeration({
        userUid: data.authorUid || '',
        displayName: authorDisplayName,
        username: authorUsername,
        imageUrl: data.coverImage,
        imageType: 'novel_cover',
        novelId,
        novelTitle: data.title,
        extraApiKey,
      });
      if (modRes.isProhibited) {
        data.coverImage = BLACK_REPLACEMENT_IMAGE;
        moderationNotice = USER_MODERATION_REMOVAL_MESSAGE;
      }
    }

    const inserted = await db.insert(novelsTable).values({
      id: novelId,
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();
    res.status(201).json({
      ...inserted[0],
      ...(moderationNotice ? { moderationNotice } : {}),
    });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.put('/novels/:id', async (req, res) => {
  try {
    const data = { ...req.body };
    delete data.id;
    delete data.createdAt;
    const extraApiKey = (req.headers['x-gemini-api-key'] as string) || '';
    if (data.title) data.title = sanitizeIslamicContent(data.title);
    if (data.summary) data.summary = sanitizeIslamicContent(data.summary);

    let moderationNotice: string | undefined;
    if (typeof data.coverImage === 'string' && data.coverImage.trim() && !isBlackReplacementImage(data.coverImage)) {
      const existingNovels = await db.select().from(novelsTable).where(eq(novelsTable.id, req.params.id)).limit(1);
      const existingNovel = existingNovels[0];
      const authorUid = existingNovel?.authorUid || '';
      let authorUsername = 'user';
      let authorDisplayName = existingNovel?.authorName || 'كاتب';
      if (authorUid) {
        const authorRows = await db
          .select({ username: usersTable.username, displayName: usersTable.displayName })
          .from(usersTable)
          .where(eq(usersTable.uid, authorUid))
          .limit(1);
        if (authorRows[0]) {
          authorUsername = authorRows[0].username || 'user';
          authorDisplayName = authorRows[0].displayName || authorDisplayName;
        }
      }

      const modRes = await enforceImageModeration({
        userUid: authorUid,
        displayName: authorDisplayName,
        username: authorUsername,
        imageUrl: data.coverImage,
        imageType: 'novel_cover',
        novelId: req.params.id,
        novelTitle: data.title || existingNovel?.title,
        extraApiKey,
      });
      if (modRes.isProhibited) {
        data.coverImage = BLACK_REPLACEMENT_IMAGE;
        moderationNotice = USER_MODERATION_REMOVAL_MESSAGE;
      }
    }

    const rows = await db.update(novelsTable)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(novelsTable.id, req.params.id))
      .returning();
    if (!rows.length) return res.status(404).json({ error: 'Novel not found' });
    res.json({
      ...rows[0],
      ...(moderationNotice ? { moderationNotice } : {}),
    });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.delete('/novels/:id', async (req, res) => {
  try {
    const { chaptersTable, charactersTable, worldNotesTable, commentsTable, likesTable: lt } = await import('@workspace/db/schema');
    await db.delete(chaptersTable).where(eq(chaptersTable.novelId, req.params.id));
    await db.delete(charactersTable).where(eq(charactersTable.novelId, req.params.id));
    await db.delete(worldNotesTable).where(eq(worldNotesTable.novelId, req.params.id));
    await db.delete(commentsTable).where(eq(commentsTable.novelId, req.params.id));
    await db.delete(lt).where(eq(lt.novelId, req.params.id));
    await db.delete(novelsTable).where(eq(novelsTable.id, req.params.id));
    res.json({ success: true });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.post('/novels/:id/like', async (req, res) => {
  try {
    const { uid } = req.body;
    if (!uid) return res.status(400).json({ error: 'uid required' });
    const existing = await db.select().from(likesTable).where(and(eq(likesTable.novelId, req.params.id), eq(likesTable.uid, uid))).limit(1);
    if (existing.length) {
      await db.delete(likesTable).where(and(eq(likesTable.novelId, req.params.id), eq(likesTable.uid, uid)));
      await db.update(novelsTable).set({ likesCount: sql`${novelsTable.likesCount} - 1` }).where(eq(novelsTable.id, req.params.id));
      return res.json({ liked: false });
    }
    await db.insert(likesTable).values({ novelId: req.params.id, uid });
    await db.update(novelsTable).set({ likesCount: sql`${novelsTable.likesCount} + 1` }).where(eq(novelsTable.id, req.params.id));
    res.json({ liked: true });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.get('/novels/:id/liked', async (req, res) => {
  try {
    const { uid } = req.query as { uid: string };
    if (!uid) return res.json({ liked: false });
    const rows = await db.select().from(likesTable).where(and(eq(likesTable.novelId, req.params.id), eq(likesTable.uid, uid))).limit(1);
    res.json({ liked: rows.length > 0 });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.post('/novels/:id/view', async (req, res) => {
  try {
    await db.update(novelsTable).set({ viewsCount: sql`${novelsTable.viewsCount} + 1` }).where(eq(novelsTable.id, req.params.id));
    res.json({ success: true });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.post('/novels/:id/share', async (req, res) => {
  try {
    await db.update(novelsTable).set({ sharesCount: sql`${novelsTable.sharesCount} + 1` }).where(eq(novelsTable.id, req.params.id));
    res.json({ success: true });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

export default router;
