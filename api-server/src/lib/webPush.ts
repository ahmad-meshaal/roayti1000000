import webpush from "web-push";
import crypto from "crypto";
import { db } from "@workspace/db";
import {
  followsTable,
  libraryTable,
  notificationsTable,
  readingProgressTable,
  usersTable,
} from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  icon?: string;
}

let pushTablesReady = false;
let cachedVapidKeys: { publicKey: string; privateKey: string } | null = null;
let vapidConfigured = false;

async function ensurePushTables(): Promise<void> {
  if (pushTablesReady) return;
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TIMESTAMP DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS push_subscriptions (
      id TEXT PRIMARY KEY,
      uid TEXT NOT NULL,
      endpoint TEXT NOT NULL UNIQUE,
      p256dh TEXT NOT NULL,
      auth TEXT NOT NULL,
      user_agent TEXT DEFAULT '',
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_push_subscriptions_uid ON push_subscriptions (uid)
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS user_activity (
      uid TEXT PRIMARY KEY,
      last_seen_at TIMESTAMP DEFAULT NOW(),
      last_reengagement_push_at TIMESTAMP
    )
  `);
  pushTablesReady = true;
}

async function getOrCreateVapidKeys(): Promise<{ publicKey: string; privateKey: string }> {
  if (cachedVapidKeys) return cachedVapidKeys;

  const envPub = (process.env.VAPID_PUBLIC_KEY || "").trim();
  const envPriv = (process.env.VAPID_PRIVATE_KEY || "").trim();
  if (envPub && envPriv) {
    cachedVapidKeys = { publicKey: envPub, privateKey: envPriv };
    return cachedVapidKeys;
  }

  await ensurePushTables();
  const existingRes: any = await db.execute(sql`
    SELECT key, value FROM system_settings
    WHERE key IN ('push_vapid_public_key', 'push_vapid_private_key')
  `);
  const map = new Map<string, string>();
  for (const r of existingRes?.rows || []) {
    if (r?.key && r?.value) map.set(String(r.key), String(r.value));
  }

  let pub = map.get("push_vapid_public_key") || "";
  let priv = map.get("push_vapid_private_key") || "";

  if (!pub || !priv) {
    const generated = webpush.generateVAPIDKeys();
    await db.execute(sql`
      INSERT INTO system_settings (key, value, updated_at)
      VALUES ('push_vapid_public_key', ${generated.publicKey}, NOW())
      ON CONFLICT (key) DO NOTHING
    `);
    await db.execute(sql`
      INSERT INTO system_settings (key, value, updated_at)
      VALUES ('push_vapid_private_key', ${generated.privateKey}, NOW())
      ON CONFLICT (key) DO NOTHING
    `);

    const reread: any = await db.execute(sql`
      SELECT key, value FROM system_settings
      WHERE key IN ('push_vapid_public_key', 'push_vapid_private_key')
    `);
    const map2 = new Map<string, string>();
    for (const r of reread?.rows || []) {
      if (r?.key && r?.value) map2.set(String(r.key), String(r.value));
    }
    pub = map2.get("push_vapid_public_key") || generated.publicKey;
    priv = map2.get("push_vapid_private_key") || generated.privateKey;
  }

  cachedVapidKeys = { publicKey: pub, privateKey: priv };
  return cachedVapidKeys;
}

async function ensureWebPushConfigured() {
  const { publicKey, privateKey } = await getOrCreateVapidKeys();
  if (!vapidConfigured) {
    const contact = process.env.VAPID_SUBJECT || "mailto:roayti0@gmail.com";
    webpush.setVapidDetails(contact, publicKey, privateKey);
    vapidConfigured = true;
  }
  return { publicKey, privateKey };
}

export async function getVapidPublicKey(): Promise<string> {
  const { publicKey } = await getOrCreateVapidKeys();
  return publicKey;
}

export async function recordUserActivity(uid?: string | null): Promise<void> {
  const cleanUid = String(uid || "").trim();
  if (!cleanUid) return;
  try {
    await ensurePushTables();
    await db.execute(sql`
      INSERT INTO user_activity (uid, last_seen_at)
      VALUES (${cleanUid}, NOW())
      ON CONFLICT (uid) DO UPDATE SET last_seen_at = NOW()
    `);
  } catch (err) {
    console.warn("[Push] recordUserActivity error:", err);
  }
}

export async function savePushSubscription(params: {
  uid: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string;
}): Promise<void> {
  await ensurePushTables();
  const cleanUid = String(params.uid || "").trim() || "guest";
  const endpoint = String(params.endpoint || "").trim();
  const p256dh = String(params.p256dh || "").trim();
  const auth = String(params.auth || "").trim();
  if (!endpoint || !p256dh || !auth) {
    throw new Error("Invalid push subscription payload");
  }

  await db.execute(sql`
    INSERT INTO push_subscriptions (id, uid, endpoint, p256dh, auth, user_agent, created_at, updated_at)
    VALUES (${crypto.randomUUID()}, ${cleanUid}, ${endpoint}, ${p256dh}, ${auth}, ${params.userAgent || ""}, NOW(), NOW())
    ON CONFLICT (endpoint) DO UPDATE SET
      uid = EXCLUDED.uid,
      p256dh = EXCLUDED.p256dh,
      auth = EXCLUDED.auth,
      user_agent = EXCLUDED.user_agent,
      updated_at = NOW()
  `);

  if (cleanUid !== "guest") {
    await recordUserActivity(cleanUid);
  }
}

export async function removePushSubscription(endpoint: string): Promise<void> {
  const clean = String(endpoint || "").trim();
  if (!clean) return;
  await ensurePushTables();
  await db.execute(sql`DELETE FROM push_subscriptions WHERE endpoint = ${clean}`);
}

export async function getUserPushSubscriptionCount(uid: string): Promise<number> {
  const cleanUid = String(uid || "").trim();
  if (!cleanUid) return 0;
  await ensurePushTables();
  const res: any = await db.execute(
    sql`SELECT COUNT(*)::int AS cnt FROM push_subscriptions WHERE uid = ${cleanUid}`
  );
  return Number(res?.rows?.[0]?.cnt || 0);
}

async function deliverToSubscriptionRows(rows: any[], payload: PushPayload): Promise<{ sent: number; failed: number }> {
  if (!rows || rows.length === 0) return { sent: 0, failed: 0 };
  await ensureWebPushConfigured();

  const wirePayload = JSON.stringify({
    source: "roayti",
    title: payload.title || "منصة روايتي",
    body: payload.body || "",
    url: payload.url || "/",
    icon: payload.icon || "/pwa-192x192.png",
    badge: "/pwa-192x192.png",
    tag: payload.tag || `roayti-${Date.now()}`,
  });

  let sent = 0;
  let failed = 0;

  const CHUNK = 25;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const batch = rows.slice(i, i + CHUNK);
    await Promise.allSettled(
      batch.map(async (row) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: row.endpoint,
              keys: { p256dh: row.p256dh, auth: row.auth },
            },
            wirePayload,
            { TTL: 60 * 60 * 24 }
          );
          sent++;
        } catch (err: any) {
          failed++;
          const code = Number(err?.statusCode || 0);
          if (code === 404 || code === 410) {
            await db.execute(sql`DELETE FROM push_subscriptions WHERE endpoint = ${row.endpoint}`).catch(() => {});
          }
        }
      })
    );
  }

  return { sent, failed };
}

export async function sendPushToUser(uid: string, payload: PushPayload): Promise<{ sent: number; failed: number }> {
  const cleanUid = String(uid || "").trim();
  if (!cleanUid) return { sent: 0, failed: 0 };
  try {
    await ensurePushTables();
    const res: any = await db.execute(
      sql`SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE uid = ${cleanUid}`
    );
    return await deliverToSubscriptionRows(res?.rows || [], payload);
  } catch (err) {
    console.warn("[Push] sendPushToUser error:", err);
    return { sent: 0, failed: 0 };
  }
}

export async function sendPushToUsers(uids: string[], payload: PushPayload): Promise<{ sent: number; failed: number }> {
  const uniqueUids = Array.from(new Set(uids.map((u) => String(u || "").trim()).filter(Boolean)));
  if (uniqueUids.length === 0) return { sent: 0, failed: 0 };
  try {
    await ensurePushTables();
    const res: any = await db.execute(
      sql`SELECT DISTINCT endpoint, p256dh, auth FROM push_subscriptions WHERE uid = ANY(${uniqueUids}::text[])`
    );
    return await deliverToSubscriptionRows(res?.rows || [], payload);
  } catch (err) {
    console.warn("[Push] sendPushToUsers error:", err);
    return { sent: 0, failed: 0 };
  }
}

export async function sendPushToAllSubscribers(payload: PushPayload): Promise<{ sent: number; failed: number }> {
  try {
    await ensurePushTables();
    const res: any = await db.execute(
      sql`SELECT DISTINCT endpoint, p256dh, auth FROM push_subscriptions`
    );
    return await deliverToSubscriptionRows(res?.rows || [], payload);
  } catch (err) {
    console.warn("[Push] sendPushToAllSubscribers error:", err);
    return { sent: 0, failed: 0 };
  }
}

export async function createNotificationAndPush(params: {
  uid: string;
  title: string;
  body: string;
  type?: string;
  url?: string;
  actorUid?: string | null;
  actorName?: string | null;
  actorPhoto?: string | null;
  novelId?: string | null;
  novelTitle?: string | null;
}) {
  const [inserted] = await db
    .insert(notificationsTable)
    .values({
      id: crypto.randomUUID(),
      uid: params.uid,
      title: params.title,
      body: params.body || "",
      type: params.type || "general",
      actorUid: params.actorUid || null,
      actorName: params.actorName || null,
      actorPhoto: params.actorPhoto || null,
      novelId: params.novelId || null,
      novelTitle: params.novelTitle || null,
      read: false,
      createdAt: new Date(),
    })
    .returning();

  await sendPushToUser(params.uid, {
    title: params.title,
    body: params.body,
    url: params.url || (params.novelId ? `/?novelId=${encodeURIComponent(params.novelId)}` : "/"),
    tag: `${params.type || "general"}-${params.novelId || params.uid}`,
  });

  return inserted;
}

export async function notifyFollowersOfNovelEvent(params: {
  authorUid: string;
  authorName?: string;
  novelId: string;
  novelTitle: string;
  chapterTitle?: string;
  kind: "new_novel" | "new_chapter";
}) {
  try {
    if (!params.authorUid || !params.novelId) return;

    const followerRows = await db
      .select({ followerUid: followsTable.followerUid })
      .from(followsTable)
      .where(eq(followsTable.followedUid, params.authorUid))
      .catch(() => []);

    const recipientSet = new Set<string>(
      followerRows.map((r: any) => String(r?.followerUid || "").trim()).filter(Boolean)
    );

    // For new chapters, also notify readers who saved the novel in their library or reading progress
    if (params.kind === "new_chapter") {
      const [libRows, progRows] = await Promise.all([
        db
          .select({ uid: libraryTable.uid })
          .from(libraryTable)
          .where(eq(libraryTable.novelId, params.novelId))
          .catch(() => []),
        db
          .select({ uid: readingProgressTable.uid })
          .from(readingProgressTable)
          .where(eq(readingProgressTable.novelId, params.novelId))
          .catch(() => []),
      ]);
      for (const r of [...libRows, ...progRows]) {
        const u = String(r?.uid || "").trim();
        if (u) recipientSet.add(u);
      }
    }

    // Never notify the author about their own publish
    recipientSet.delete(params.authorUid);

    const recipients = Array.from(recipientSet);
    if (recipients.length === 0) return;

    const authorLabel = (params.authorName || "").trim() || "كاتب تتابعه";
    const title =
      params.kind === "new_novel"
        ? `📖 رواية جديدة من ${authorLabel}`
        : `✨ فصل جديد في «${params.novelTitle}»`;
    const body =
      params.kind === "new_novel"
        ? `نشر ${authorLabel} رواية جديدة بعنوان «${params.novelTitle}». اقرأها الآن!`
        : `نُشر فصل جديد بعنوان «${params.chapterTitle || "فصل جديد"}» في رواية «${params.novelTitle}».`;

    const values = recipients.map((uid) => ({
      id: crypto.randomUUID(),
      uid,
      type: params.kind,
      title,
      body,
      actorUid: params.authorUid,
      actorName: authorLabel,
      novelId: params.novelId,
      novelTitle: params.novelTitle,
      read: false,
      createdAt: new Date(),
    }));

    for (let i = 0; i < values.length; i += 100) {
      await db.insert(notificationsTable).values(values.slice(i, i + 100));
    }

    await sendPushToUsers(recipients, {
      title,
      body,
      url: `/?novelId=${encodeURIComponent(params.novelId)}`,
      tag: `${params.kind}-${params.novelId}`,
    });
  } catch (err) {
    console.warn("[Push] notifyFollowersOfNovelEvent error:", err);
  }
}

export async function runInactivityReengagementSweep(opts?: { inactiveDays?: number }): Promise<{
  checked: number;
  notified: number;
  sentPush: number;
}> {
  await ensurePushTables();
  const inactiveDays = Math.max(1, Number(opts?.inactiveDays || 5));

  const res: any = await db.execute(sql`
    SELECT DISTINCT ps.uid, u.display_name
    FROM push_subscriptions ps
    LEFT JOIN user_activity ua ON ua.uid = ps.uid
    LEFT JOIN users u ON u.uid = ps.uid
    WHERE ps.uid <> 'guest'
      AND COALESCE(ua.last_seen_at, ps.updated_at) < NOW() - (${inactiveDays} || ' days')::interval
      AND (
        ua.last_reengagement_push_at IS NULL
        OR ua.last_reengagement_push_at < NOW() - INTERVAL '7 days'
      )
    LIMIT 200
  `);

  const rows = res?.rows || [];
  let notified = 0;
  let sentPush = 0;

  for (const row of rows) {
    const uid = String(row.uid || "").trim();
    if (!uid) continue;
    const name = String(row.display_name || "").trim();
    const title = "اشتقنا لك في منصة روايتي ✨";
    const body = name
      ? `مرحباً ${name}، هناك روايات وفصول جديدة بانتظارك على روايتي. عد لاستكمال القراءة والكتابة الآن!`
      : "هناك روايات وفصول جديدة بانتظارك على روايتي. عد لاستكمال القراءة والكتابة الآن!";

    await db
      .insert(notificationsTable)
      .values({
        id: crypto.randomUUID(),
        uid,
        type: "reengagement",
        title,
        body,
        read: false,
        createdAt: new Date(),
      })
      .catch(() => {});

    const pushRes = await sendPushToUser(uid, {
      title,
      body,
      url: "/?view=explore",
      tag: `reengage-${uid}`,
    });

    await db.execute(sql`
      INSERT INTO user_activity (uid, last_seen_at, last_reengagement_push_at)
      VALUES (${uid}, NOW() - (${inactiveDays} || ' days')::interval, NOW())
      ON CONFLICT (uid) DO UPDATE SET last_reengagement_push_at = NOW()
    `);

    notified++;
    sentPush += pushRes.sent;
  }

  return { checked: rows.length, notified, sentPush };
}
