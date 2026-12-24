import crypto from 'crypto';
import { Router } from 'express';
import { db, novelsDb } from '@workspace/db';
import { novelsTable, chaptersTable, likesTable, usersTable } from '@workspace/db/schema';
import { eq, and, desc, sql } from 'drizzle-orm';
import { sanitizeIslamicContent } from '../lib/sanitizer';
import {
  queueImageForAdminApproval,
  isImageAlreadyVerifiedClean,
  triggerBackgroundModerationSweep,
} from '../lib/imageModeration';
import { createNotificationAndPush, notifyFollowersOfNovelEvent } from '../lib/webPush';

const router = Router();

function queueNovelCoverForReviewInBackground(novel: any, extraApiKey?: string) {
  if (!novel || !novel.coverImage || isImageAlreadyVerifiedClean(novel.coverImage)) return;
  void (async () => {
    let authorUsername = 'user';
    let authorDisplayName = novel.authorName || 'كاتب';
    if (novel.authorUid) {
      const aRows = await db
        .select({ username: usersTable.username, displayName: usersTable.displayName })
        .from(usersTable)
        .where(eq(usersTable.uid, novel.authorUid))
        .limit(1)
        .catch(() => []);
      if (aRows[0]) {
        authorUsername = aRows[0].username || 'user';
        authorDisplayName = aRows[0].displayName || authorDisplayName;
      }
    }
    await queueImageForAdminApproval({
      userUid: novel.authorUid || '',
      displayName: authorDisplayName,
      username: authorUsername,
      imageUrl: novel.coverImage,
      imageType: 'novel_cover',
      novelId: novel.id,
      novelTitle: novel.title,
      extraApiKey,
    });
  })();
}

router.get('/novels', async (req, res) => {
  try {
    const extraApiKey = (req.headers['x-gemini-api-key'] as string) || '';
    triggerBackgroundModerationSweep(extraApiKey);

    const { authorUid, status, language } = req.query as Record<string, string>;
    const conditions = [];
    if (authorUid) conditions.push(eq(novelsTable.authorUid, authorUid));
    if (status) conditions.push(eq(novelsTable.status, status));
    if (language && language !== 'all') conditions.push(eq(novelsTable.language!, language));
    const results = conditions.length
      ? await novelsDb.select().from(novelsTable).where(and(...conditions)).orderBy(desc(novelsTable.updatedAt))
      : await novelsDb.select().from(novelsTable).orderBy(desc(novelsTable.updatedAt));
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

router.get('/novels/period-views', async (req, res) => {
  try {
    const rawPeriod = String(req.query.period || 'all').toLowerCase();
    if (rawPeriod !== 'week' && rawPeriod !== 'month' && rawPeriod !== 'year') {
      return res.json({ period: 'all', counts: {}, totalLogged: 0 });
    }
    const days = rawPeriod === 'week' ? 7 : rawPeriod === 'month' ? 30 : 365;
    const sinceDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const result: any = await db.execute(
      sql`SELECT novel_id, COUNT(*)::int AS cnt FROM novel_views_log WHERE viewed_at >= ${sinceDate} GROUP BY novel_id`
    ).catch(() => ({ rows: [] }));

    const counts: Record<string, number> = {};
    let totalLogged = 0;
    for (const row of result?.rows || []) {
      const nId = String(row.novel_id || '');
      const cnt = Number(row.cnt || 0);
      if (nId && cnt > 0) {
        counts[nId] = cnt;
        totalLogged += cnt;
      }
    }
    res.json({ period: rawPeriod, counts, totalLogged });
  } catch (e: any) {
    req.log.error(e);
    res.json({ period: 'all', counts: {}, totalLogged: 0 });
  }
});

router.get('/novels/:id', async (req, res) => {
  try {
    const extraApiKey = (req.headers['x-gemini-api-key'] as string) || '';
    const rows = await novelsDb.select().from(novelsTable).where(eq(novelsTable.id, req.params.id)).limit(1);
    if (!rows.length) return res.status(404).json({ error: 'Novel not found' });
    const novel = rows[0];
    queueNovelCoverForReviewInBackground(novel, extraApiKey);
    res.json({
      ...novel,
      title: sanitizeIslamicContent(novel.title),
      summary: sanitizeIslamicContent(novel.summary || ''),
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

    const inserted = await novelsDb.insert(novelsTable).values({
      id: novelId,
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();

    queueNovelCoverForReviewInBackground(inserted[0], extraApiKey);
    if (inserted[0]?.status === 'published' && inserted[0]?.authorUid) {
      await notifyFollowersOfNovelEvent({
        authorUid: inserted[0].authorUid,
        authorName: inserted[0].authorName || '',
        novelId: inserted[0].id,
        novelTitle: sanitizeIslamicContent(inserted[0].title),
        kind: 'new_novel',
      }).catch(() => {});
    }
    res.status(201).json(inserted[0]);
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

    const prevRows = await novelsDb.select({ status: novelsTable.status }).from(novelsTable).where(eq(novelsTable.id, req.params.id)).limit(1).catch(() => []);
    const prevStatus = prevRows[0]?.status;

    const rows = await novelsDb.update(novelsTable)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(novelsTable.id, req.params.id))
      .returning();
    if (!rows.length) return res.status(404).json({ error: 'Novel not found' });

    queueNovelCoverForReviewInBackground(rows[0], extraApiKey);
    if (prevStatus !== 'published' && rows[0]?.status === 'published' && rows[0]?.authorUid) {
      await notifyFollowersOfNovelEvent({
        authorUid: rows[0].authorUid,
        authorName: rows[0].authorName || '',
        novelId: rows[0].id,
        novelTitle: sanitizeIslamicContent(rows[0].title),
        kind: 'new_novel',
      }).catch(() => {});
    }
    res.json(rows[0]);
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.delete('/novels/:id', async (req, res) => {
  try {
    const { charactersTable, worldNotesTable, commentsTable, likesTable: lt } = await import('@workspace/db/schema');
    await novelsDb.delete(chaptersTable).where(eq(chaptersTable.novelId, req.params.id));
    await db.delete(charactersTable).where(eq(charactersTable.novelId, req.params.id));
    await db.delete(worldNotesTable).where(eq(worldNotesTable.novelId, req.params.id));
    await db.delete(commentsTable).where(eq(commentsTable.novelId, req.params.id));
    await db.delete(lt).where(eq(lt.novelId, req.params.id));
    await novelsDb.delete(novelsTable).where(eq(novelsTable.id, req.params.id));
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
      await novelsDb.update(novelsTable).set({ likesCount: sql`${novelsTable.likesCount} - 1` }).where(eq(novelsTable.id, req.params.id));
      return res.json({ liked: false });
    }
    await db.insert(likesTable).values({ novelId: req.params.id, uid });
    const updatedNovelRows = await novelsDb.update(novelsTable).set({ likesCount: sql`${novelsTable.likesCount} + 1` }).where(eq(novelsTable.id, req.params.id)).returning();
    const likedNovel = updatedNovelRows[0];
    if (likedNovel?.authorUid && likedNovel.authorUid !== uid) {
      const likerRows = await db.select({ displayName: usersTable.displayName }).from(usersTable).where(eq(usersTable.uid, uid)).limit(1).catch(() => []);
      const likerName = likerRows[0]?.displayName || 'قارئ';
      await createNotificationAndPush({
        uid: likedNovel.authorUid,
        type: 'novel_like',
        title: `❤️ إعجاب جديد بروايتك «${likedNovel.title}»`,
        body: `أُعجب «${likerName}» بروايتك «${likedNovel.title}».`,
        url: `/?novelId=${encodeURIComponent(req.params.id)}`,
        actorUid: uid,
        actorName: likerName,
        novelId: req.params.id,
        novelTitle: likedNovel.title,
      }).catch(() => {});
    }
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
    await novelsDb.update(novelsTable).set({ viewsCount: sql`${novelsTable.viewsCount} + 1` }).where(eq(novelsTable.id, req.params.id));
    await db.execute(
      sql`INSERT INTO novel_views_log (id, novel_id, viewed_at) VALUES (${crypto.randomUUID()}, ${req.params.id}, NOW())`
    ).catch(() => {});
    res.json({ success: true });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.post('/novels/:id/share', async (req, res) => {
  try {
    await novelsDb.update(novelsTable).set({ sharesCount: sql`${novelsTable.sharesCount} + 1` }).where(eq(novelsTable.id, req.params.id));
    res.json({ success: true });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

export default router;
