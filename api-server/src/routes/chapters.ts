import { Router } from 'express';
import { novelsDb } from '@workspace/db';
import { chaptersTable, novelsTable } from '@workspace/db/schema';
import { eq, and, asc } from 'drizzle-orm';
import { sanitizeIslamicContent } from '../lib/sanitizer';
import { notifyFollowersOfNovelEvent } from '../lib/webPush';

const router = Router();

router.get('/novels/:novelId/chapters', async (req, res) => {
  try {
    const rows = await novelsDb.select().from(chaptersTable)
      .where(eq(chaptersTable.novelId, req.params.novelId))
      .orderBy(asc(chaptersTable.order));
    const sanitizedRows = rows.map(r => ({
      ...r,
      title: sanitizeIslamicContent(r.title),
      content: sanitizeIslamicContent(r.content || ''),
      description: r.description ? sanitizeIslamicContent(r.description) : r.description,
    }));
    res.json(sanitizedRows);
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.get('/novels/:novelId/chapters/:id', async (req, res) => {
  try {
    const rows = await novelsDb.select().from(chaptersTable)
      .where(and(eq(chaptersTable.id, req.params.id), eq(chaptersTable.novelId, req.params.novelId)))
      .limit(1);
    if (!rows.length) return res.status(404).json({ error: 'Chapter not found' });
    const chapter = rows[0];
    res.json({
      ...chapter,
      title: sanitizeIslamicContent(chapter.title),
      content: sanitizeIslamicContent(chapter.content || ''),
      description: chapter.description ? sanitizeIslamicContent(chapter.description) : chapter.description,
    });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.post('/novels/:novelId/chapters', async (req, res) => {
  try {
    const data = { ...req.body, novelId: req.params.novelId };
    if (data.title) data.title = sanitizeIslamicContent(data.title);
    if (data.content) data.content = sanitizeIslamicContent(data.content);
    if (data.description) data.description = sanitizeIslamicContent(data.description);
    const inserted = await novelsDb.insert(chaptersTable).values({
      id: data.id || crypto.randomUUID(),
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();

    const novelRows = await novelsDb.select().from(novelsTable).where(eq(novelsTable.id, req.params.novelId)).limit(1).catch(() => []);
    const parentNovel = novelRows[0];
    if (parentNovel && parentNovel.status === 'published' && parentNovel.authorUid) {
      await notifyFollowersOfNovelEvent({
        authorUid: parentNovel.authorUid,
        authorName: parentNovel.authorName || '',
        novelId: req.params.novelId,
        novelTitle: sanitizeIslamicContent(parentNovel.title),
        chapterTitle: sanitizeIslamicContent(inserted[0].title),
        kind: 'new_chapter',
      }).catch(() => {});
    }

    res.status(201).json(inserted[0]);
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.put('/novels/:novelId/chapters/:id', async (req, res) => {
  try {
    const data = { ...req.body };
    delete data.id;
    delete data.novelId;
    delete data.createdAt;
    if (data.title) data.title = sanitizeIslamicContent(data.title);
    if (data.content) data.content = sanitizeIslamicContent(data.content);
    if (data.description) data.description = sanitizeIslamicContent(data.description);
    const rows = await novelsDb.update(chaptersTable)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(chaptersTable.id, req.params.id), eq(chaptersTable.novelId, req.params.novelId)))
      .returning();
    if (!rows.length) return res.status(404).json({ error: 'Chapter not found' });
    res.json(rows[0]);
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.delete('/novels/:novelId/chapters/:id', async (req, res) => {
  try {
    await novelsDb.delete(chaptersTable)
      .where(and(eq(chaptersTable.id, req.params.id), eq(chaptersTable.novelId, req.params.novelId)));
    res.json({ success: true });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

export default router;
