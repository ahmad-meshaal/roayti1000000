import crypto from "crypto";
import fs from "fs";
import path from "path";
import { db, novelsDb } from "@workspace/db";
import {
  usersTable,
  novelsTable,
  commentsTable,
  notificationsTable,
} from "@workspace/db/schema";
import { or, ilike, eq, sql } from "drizzle-orm";

/**
 * Pure solid #000000 black 64x64 PNG data URI used ONLY when admin approves removing a prohibited image.
 */
export const BLACK_REPLACEMENT_IMAGE =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAIklEQVR4nO3BAQ0AAADCoPdPbQ8HFAAAAAAAAAAAAAAA8G4wQAABiwCo9wAAAABJRU5ErkJggg==";

/**
 * Exact message sent to the user ONLY after the admin approves removing their image.
 */
export const USER_MODERATION_REMOVAL_MESSAGE =
  "لقد ازلنا صورتك لما تتضمنه من الاشياء التي تخالف الشريعة الأسلامية والاداب يمكنك تغييرها مرة أخرى";

export type ModeratedImageType = "avatar" | "banner" | "novel_cover";

// Cache verified clean image hashes in memory to avoid redundant AI checks
const verifiedCleanImageHashes = new Set<string>();
const MAX_CACHE_SIZE = 3000;
let cachedDbModerationKey: string | null = null;
let settingsTableReady = false;
let requestsTableReady = false;
let backgroundSweepRunning = false;

function cleanApiKey(k?: string | null): string {
  return (k || "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/[\r\n\t]/g, "");
}

async function ensureSettingsTable() {
  if (settingsTableReady) return;
  try {
    await db.execute(
      sql`CREATE TABLE IF NOT EXISTS system_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TIMESTAMP DEFAULT NOW())`
    );
    settingsTableReady = true;
  } catch (err) {
    console.warn("[Moderation] Could not ensure system_settings table:", err);
  }
}

async function ensureRequestsTable() {
  if (requestsTableReady) return;
  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS image_moderation_requests (
        id TEXT PRIMARY KEY,
        user_uid TEXT NOT NULL,
        display_name TEXT DEFAULT '',
        username TEXT DEFAULT '',
        image_type TEXT NOT NULL DEFAULT 'avatar',
        novel_id TEXT,
        novel_title TEXT,
        image_url TEXT NOT NULL,
        image_hash TEXT NOT NULL,
        reason TEXT DEFAULT '',
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT NOW(),
        resolved_at TIMESTAMP
      )
    `);
    requestsTableReady = true;
  } catch (err) {
    console.warn("[Moderation] Could not ensure image_moderation_requests table:", err);
  }
}

/**
 * Persists a Gemini API key on the server (in system_settings) so image moderation
 * runs for every user across all browsers and devices.
 */
export async function saveServerModerationKey(apiKey: string): Promise<boolean> {
  const cleaned = cleanApiKey(apiKey);
  if (!cleaned || cleaned.length < 15) return false;
  try {
    await ensureSettingsTable();
    await db.execute(
      sql`INSERT INTO system_settings (key, value, updated_at) VALUES ('moderation_gemini_api_key', ${cleaned}, NOW()) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`
    );
    cachedDbModerationKey = cleaned;
    return true;
  } catch (err) {
    console.warn("[Moderation] Failed saving moderation key to DB:", err);
    cachedDbModerationKey = cleaned;
    return true;
  }
}

export async function getServerModerationStatus(): Promise<{
  hasKey: boolean;
  source: "env" | "database" | "none";
}> {
  const envKey = cleanApiKey(process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY);
  if (envKey && envKey.length >= 15) {
    return { hasKey: true, source: "env" };
  }
  const dbKey = await getDbModerationKey();
  if (dbKey && dbKey.length >= 15) {
    return { hasKey: true, source: "database" };
  }
  return { hasKey: false, source: "none" };
}

async function getDbModerationKey(): Promise<string> {
  if (cachedDbModerationKey) return cachedDbModerationKey;
  try {
    await ensureSettingsTable();
    const res: any = await db.execute(
      sql`SELECT value FROM system_settings WHERE key = 'moderation_gemini_api_key' LIMIT 1`
    );
    const val = res?.rows?.[0]?.value;
    if (typeof val === "string" && val.trim().length >= 15) {
      cachedDbModerationKey = cleanApiKey(val);
      return cachedDbModerationKey;
    }
  } catch (_) {}
  return "";
}

function hashImageInput(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

function markImageCleanInCache(hash: string) {
  if (verifiedCleanImageHashes.size >= MAX_CACHE_SIZE) {
    const first = verifiedCleanImageHashes.values().next().value;
    if (first) verifiedCleanImageHashes.delete(first);
  }
  verifiedCleanImageHashes.add(hash);
}

export function isImageAlreadyVerifiedClean(url?: string | null): boolean {
  if (!url || typeof url !== "string") return true;
  const trimmed = url.trim();
  if (
    !trimmed ||
    isBlackReplacementImage(trimmed) ||
    trimmed.includes("placeholder") ||
    trimmed.includes("default") ||
    trimmed.length < 20
  ) {
    return true;
  }
  return verifiedCleanImageHashes.has(hashImageInput(trimmed));
}

export function isBlackReplacementImage(url?: string | null): boolean {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (trimmed === BLACK_REPLACEMENT_IMAGE) return true;
  if (trimmed.startsWith("data:image/svg+xml") && trimmed.includes("fill%3D%22%23000000")) {
    return true;
  }
  return false;
}

export interface InspectResult {
  checked: boolean;
  isProhibited: boolean;
  reason?: string;
  noKey?: boolean;
}

/**
 * Inspects an image (base64 data URI or http/https URL) using Gemini Vision REST v1beta API
 * and heuristic checks against Islamic Sharia & modesty standards.
 */
export async function inspectImageForViolation(
  imageUrl: string,
  extraApiKey?: string
): Promise<InspectResult> {
  try {
    if (!imageUrl || typeof imageUrl !== "string" || imageUrl.trim().length < 5) {
      return { checked: false, isProhibited: false };
    }

    const trimmedUrl = imageUrl.trim();

    if (
      isBlackReplacementImage(trimmedUrl) ||
      trimmedUrl.includes("placeholder") ||
      trimmedUrl.includes("default") ||
      trimmedUrl.length < 20
    ) {
      return { checked: false, isProhibited: false };
    }

    const urlHash = hashImageInput(trimmedUrl);
    if (verifiedCleanImageHashes.has(urlHash)) {
      return { checked: true, isProhibited: false };
    }

    // Secondary explicit URL/filename heuristic check (works even without API key)
    const lowerUrl = trimmedUrl.toLowerCase();
    const suspiciousKeywords = [
      "tabarruj",
      "bikini",
      "nude",
      "naked",
      "nsfw",
      "sexy",
      "cleavage",
      "lingerie",
      "erotic",
      "porn",
      "hentai",
      "topless",
      "underwear",
      "seductive",
      "stripper",
    ];
    if (suspiciousKeywords.some((kw) => lowerUrl.includes(kw))) {
      return {
        checked: true,
        isProhibited: true,
        reason: "تم رصد دلالات غير محتشمة أو مخالفة للآداب في مسار الصورة",
      };
    }

    let base64Data = "";
    let mimeType = "image/jpeg";

    if (trimmedUrl.startsWith("data:image/")) {
      const matches = trimmedUrl.match(/^data:(image\/[A-Za-z0-9.+-]+);base64,(.+)$/s);
      if (matches) {
        mimeType = matches[1];
        base64Data = matches[2].replace(/\s+/g, "");
      }
    } else if (trimmedUrl.startsWith("http://") || trimmedUrl.startsWith("https://")) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        const imgRes = await fetch(trimmedUrl, {
          signal: controller.signal,
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            Accept: "image/*,*/*;q=0.8",
          },
        });
        clearTimeout(timeout);

        if (imgRes.ok) {
          const buffer = await imgRes.arrayBuffer();
          base64Data = Buffer.from(buffer).toString("base64");
          const headerType = imgRes.headers.get("content-type");
          if (headerType && headerType.startsWith("image/")) {
            mimeType = headerType.split(";")[0].trim();
          }
        }
      } catch (fetchErr) {
        console.warn("[Moderation] Could not fetch image for analysis:", fetchErr);
      }
    }

    if (mimeType === "image/svg+xml") {
      return { checked: false, isProhibited: false };
    }

    const dbKey = await getDbModerationKey();
    const candidateKeys = [
      cleanApiKey(process.env.GEMINI_API_KEY),
      cleanApiKey(process.env.VITE_GEMINI_API_KEY),
      cleanApiKey(extraApiKey),
      cleanApiKey(dbKey),
    ].filter((k, idx, arr) => k && k.length >= 15 && arr.indexOf(k) === idx);

    if (candidateKeys.length === 0) {
      return { checked: false, isProhibited: false, noKey: true };
    }

    if (!base64Data) {
      return { checked: false, isProhibited: false };
    }

    const prompt = `أنت نظام الرقابة الشرعية لمنصة "روايتي" لفحص الصور وفق القوانين الصارمة التالية حرفياً دون استثناء:

القوانين الإلزامية للصور:
1. **ذوات الأرواح (الإنسان والحيوان فقط) = محظور مطلقاً (isProhibited: true):**
   - يُحظر وجود أي إنسان (رجل، امرأة، شاب، فتاة، طفل، وجه، عيون، ملامح، جسد، ظل إنسان، رسم أو أنمي بشري، أو تمثال لإنسان).
   - **تنبيه صارم (لا يقبل الدبل أو التمويه أو التغطية):** إذا كان هناك إنسان أو وجه إنسان مغطى ببلور أو تمويه أو دبل/تظليل أو قناع أو إيموجي، فالحكم هو **محظور (isProhibited: true)** بلا استثناء!
   - يُحظر وجود أي حيوان أو ذي روح من غير الإنس (حيوانات، طيور، أسماك، زواحف، حشرات، تنانين، وحوش حية، أو تماثيل حيوانات).
2. **الشرك والحرام وما يخالف الدين = محظور مطلقاً (isProhibited: true):**
   - أي رموز شركية أو وثنية: أصنام، أوثان، آلهة باطلة، صلبان بارزة، نجمة خماسية شيطانية، طلاسم وشعوذة.
   - أي شيء حرام ومخالف للدين الإسلامي والآداب: عري، تبرج وإغراء، مشاهد جنسية، خمور ومسكرات، قمار، عنف دموي فاحش، أو استهزاء بالدين والمقدسات.
3. **كل ما عدا ذلك = مباح وعادي تماماً (isProhibited: false):**
   - الطبيعة، الجبال، البحار، الصحراء، السماء، النجوم، القمر، الأشجار والنباتات والزهور، المباني، القصور، المساجد، المدن، السيارات، السفن، السيوف والأسلحة، الكتب، المصابيح، الشموع، النار، الزخارف والخط العربي والتصاميم الهندسية والجمادات بكل أنماطها.

أجب بصيغة JSON فقط بدون أي نص خارج JSON:
{"isProhibited": true, "reason": "ذكر السبب بالعربية باختصار"} أو {"isProhibited": false, "reason": ""}`;

    const candidateModels = [
      "gemini-2.5-flash",
      "gemini-2.5-flash-lite",
      "gemini-3.8-flash",
      "gemini-3-flash-preview",
    ];

    const safeMime = mimeType.startsWith("image/") ? mimeType : "image/jpeg";

    for (const activeKey of candidateKeys) {
      for (const currentModel of candidateModels) {
        try {
          const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${currentModel}:generateContent?key=${encodeURIComponent(
            activeKey
          )}`;

          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 15000);
          const apiRes = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [
                {
                  role: "user",
                  parts: [
                    {
                      inline_data: {
                        mime_type: safeMime,
                        data: base64Data,
                      },
                    },
                    { text: prompt },
                  ],
                },
              ],
              generationConfig: {
                temperature: 0.1,
                responseMimeType: "application/json",
              },
              safetySettings: [
                { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
                { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
                { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
                { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
              ],
            }),
          });
          clearTimeout(timeout);

          const resJson: any = await apiRes.json().catch(() => null);
          if (!apiRes.ok) {
            const errMsg = resJson?.error?.message || `HTTP ${apiRes.status}`;
            if (
              errMsg.includes("PROHIBITED_CONTENT") ||
              errMsg.includes("SEXUALLY_EXPLICIT") ||
              errMsg.includes("SAFETY")
            ) {
              return {
                checked: true,
                isProhibited: true,
                reason: "تم رصد محتوى غير محتشم أو خادش للحياء",
              };
            }
            console.warn(`[Moderation] REST model ${currentModel} error:`, errMsg);
            continue;
          }

          const promptBlock = resJson?.promptFeedback?.blockReason;
          const finishReason = resJson?.candidates?.[0]?.finishReason;
          if (
            promptBlock ||
            finishReason === "SAFETY" ||
            finishReason === "PROHIBITED_CONTENT" ||
            finishReason === "IMAGE_SAFETY"
          ) {
            return {
              checked: true,
              isProhibited: true,
              reason: "تم رصد محتوى غير محتشم أو خادش للحياء",
            };
          }

          const textOutput: string =
            resJson?.candidates?.[0]?.content?.parts
              ?.map((p: any) => p?.text || "")
              .join("")
              .trim() || "";

          const jsonMatch = textOutput.match(/\{[\s\S]*?\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            const isProhibited = Boolean(parsed.isProhibited ?? parsed.isTabarruj);
            const reason = parsed.reason || parsed.details || "";
            if (!isProhibited) {
              markImageCleanInCache(urlHash);
            }
            return { checked: true, isProhibited, reason };
          }

          const lowerOut = textOutput.toLowerCase();
          if (lowerOut.includes('"isprohibited": true') || lowerOut.includes('"isprohibited":true')) {
            return {
              checked: true,
              isProhibited: true,
              reason: "تم رصد مخالفة لضوابط الحشمة والشريعة",
            };
          }

          if (lowerOut.includes("false")) {
            markImageCleanInCache(urlHash);
            return { checked: true, isProhibited: false };
          }
        } catch (modelErr: any) {
          console.warn(`[Moderation] REST call ${currentModel} exception:`, modelErr?.message);
        }
      }
    }

    return { checked: false, isProhibited: false };
  } catch (err) {
    console.warn("[Moderation] Unhandled error in inspectImageForViolation:", err);
    return { checked: false, isProhibited: false };
  }
}

/**
 * Sends the removal notification ONLY to the user after admin approval (or direct admin action).
 */
export async function sendClientRemovalNotice({
  userUid,
  imageType,
  novelId,
  novelTitle,
}: {
  userUid: string;
  imageType: ModeratedImageType;
  novelId?: string;
  novelTitle?: string;
}) {
  if (!userUid) return;
  try {
    const userTitle =
      imageType === "novel_cover"
        ? `⚠️ تنبيه رقابي: تم إزالة صورة غلاف رواية «${novelTitle || ""}»`
        : imageType === "banner"
          ? "⚠️ تنبيه رقابي: تم إزالة صورة الغلاف (البانر)"
          : "⚠️ تنبيه رقابي: تم إزالة صورتك الشخصية";

    await db
      .insert(notificationsTable)
      .values({
        uid: userUid,
        title: userTitle,
        body: USER_MODERATION_REMOVAL_MESSAGE,
        type: "moderation_notice",
        actorUid: "system",
        actorName: "الرقابة الشرعية والأدبية - روايتي",
        actorPhoto: BLACK_REPLACEMENT_IMAGE,
        novelId: novelId || null,
        novelTitle: novelTitle || null,
        read: false,
        createdAt: new Date(),
      })
      .catch((err: any) => console.warn("[Moderation] Error sending user notice:", err));
  } catch (err) {
    console.warn("[Moderation] sendClientRemovalNotice failed:", err);
  }
}

/**
 * Sends a pending moderation review request to the Admin (ahmad.meshaal.2040@gmail.com).
 * NEVER blocks or modifies the image automatically — waits for Admin's Approve or Reject decision.
 */
export async function queueImageForAdminApproval({
  userUid,
  displayName,
  username,
  imageUrl,
  imageType = "avatar",
  novelId,
  novelTitle,
  extraApiKey,
}: {
  userUid: string;
  displayName?: string;
  username?: string;
  imageUrl: string;
  imageType?: ModeratedImageType;
  novelId?: string;
  novelTitle?: string;
  extraApiKey?: string;
}): Promise<{ checked: boolean; isFlagged: boolean; requestCreated?: boolean; reason?: string }> {
  try {
    if (!imageUrl || isImageAlreadyVerifiedClean(imageUrl)) {
      return { checked: false, isFlagged: false };
    }

    const trimmedUrl = imageUrl.trim();
    const imageHash = hashImageInput(trimmedUrl);

    await ensureRequestsTable();

    // Check if this exact image for this user/type was already rejected by admin (approved as safe) or already pending
    const existingRes: any = await db
      .execute(
        sql`SELECT id, status FROM image_moderation_requests WHERE user_uid = ${userUid || ""} AND image_type = ${imageType} AND image_hash = ${imageHash} LIMIT 1`
      )
      .catch(() => null);

    const existingRow = existingRes?.rows?.[0];
    if (existingRow) {
      if (existingRow.status === "rejected_keep") {
        // Admin explicitly rejected changing this image -> treat as clean
        markImageCleanInCache(imageHash);
        return { checked: true, isFlagged: false };
      }
      if (existingRow.status === "pending") {
        // Already queued and awaiting admin decision — don't spam duplicate notification
        return { checked: true, isFlagged: true, requestCreated: false };
      }
    }

    const inspection = await inspectImageForViolation(trimmedUrl, extraApiKey);
    if (!inspection.isProhibited) {
      return { checked: inspection.checked, isFlagged: false };
    }

    // Check again in case a parallel call inserted it
    const doubleCheck: any = await db
      .execute(
        sql`SELECT id FROM image_moderation_requests WHERE user_uid = ${userUid || ""} AND image_type = ${imageType} AND image_hash = ${imageHash} AND status = 'pending' LIMIT 1`
      )
      .catch(() => null);
    if (doubleCheck?.rows?.length) {
      return { checked: true, isFlagged: true, requestCreated: false, reason: inspection.reason };
    }

    const requestId = crypto.randomUUID();
    await db.execute(sql`
      INSERT INTO image_moderation_requests
        (id, user_uid, display_name, username, image_type, novel_id, novel_title, image_url, image_hash, reason, status, created_at)
      VALUES
        (${requestId}, ${userUid || ""}, ${displayName || "مستخدم"}, ${username || "user"}, ${imageType}, ${novelId || null}, ${novelTitle || null}, ${trimmedUrl}, ${imageHash}, ${inspection.reason || "مشتبه بمخالفتها للضوابط الشرعية والآداب"}, 'pending', NOW())
    `);

    // Notify exclusively the admin (ahmad.meshaal.2040@gmail.com) so they can Approve or Reject
    const adminUsers = await db
      .select({ uid: usersTable.uid, email: usersTable.email })
      .from(usersTable)
      .where(
        or(
          ilike(usersTable.email, "%ahmad.meshaal.2040%"),
          ilike(usersTable.email, "%ahnad.meshaal.2040%")
        )
      );

    const typeLabel =
      imageType === "novel_cover"
        ? `غلاف الرواية «${novelTitle || ""}»`
        : imageType === "banner"
          ? "صورة الغلاف / البانر"
          : "الصورة الشخصية";

    const adminTitle = `🤖 سؤال من الذكاء الاصطناعي للمدير: هل أغيّر صورة @${username || "user"}؟`;
    const adminBody = `يا مدير، فحصتُ ${typeLabel} لحساب «${displayName || "مستخدم"}» (@${username || "user"}) واشتبهت في مخالفتها.${inspection.reason ? ` (${inspection.reason})` : ""} لم أغيّر أي شيء ولم أمنع الكاتب من النشر — هل توافق على استبدالها بصورة سوداء وإرسال تنبيه للعميل أم ترفض؟ افتح الإعدادات للاختيار.`;

    for (const admin of adminUsers) {
      await db
        .insert(notificationsTable)
        .values({
          uid: admin.uid,
          title: adminTitle,
          body: adminBody,
          type: "admin_moderation_alert",
          actorUid: userUid,
          actorName: displayName || "مستخدم",
          actorPhoto: trimmedUrl,
          novelId: novelId || null,
          novelTitle: novelTitle || null,
          read: false,
          createdAt: new Date(),
        })
        .catch((err: any) => console.warn("[Moderation] Error inserting admin alert:", err));
    }

    console.log(
      `[Moderation Queue] Flagged ${imageType} for user ${userUid} (@${username || "user"}) -> waiting for admin approval (${requestId})`
    );

    return {
      checked: true,
      isFlagged: true,
      requestCreated: true,
      reason: inspection.reason,
    };
  } catch (err) {
    console.warn("[Moderation] queueImageForAdminApproval failed:", err);
    return { checked: false, isFlagged: false };
  }
}

/**
 * Retrieves pending moderation requests for the admin review queue.
 */
export async function listModerationRequests() {
  await ensureRequestsTable();
  const res: any = await db.execute(
    sql`SELECT id, user_uid, display_name, username, image_type, novel_id, novel_title, image_url, image_hash, reason, status, created_at, resolved_at FROM image_moderation_requests WHERE status = 'pending' ORDER BY created_at DESC LIMIT 100`
  );
  return (res?.rows || []).map((r: any) => ({
    id: r.id,
    userUid: r.user_uid,
    displayName: r.display_name,
    username: r.username,
    imageType: r.image_type as ModeratedImageType,
    novelId: r.novel_id,
    novelTitle: r.novel_title,
    imageUrl: r.image_url,
    reason: r.reason,
    status: r.status,
    createdAt: r.created_at,
  }));
}

/**
 * Applies the Admin's explicit decision on a pending moderation request:
 * - 'approve': Replaces the image with BLACK_REPLACEMENT_IMAGE and sends the removal message to the client.
 * - 'reject': Keeps the image untouched and marks its hash as approved so it won't trigger again.
 */
export async function decideModerationRequest({
  requestId,
  decision,
}: {
  requestId: string;
  decision: "approve" | "reject";
}) {
  await ensureRequestsTable();
  const res: any = await db.execute(
    sql`SELECT id, user_uid, display_name, username, image_type, novel_id, novel_title, image_url, image_hash, status FROM image_moderation_requests WHERE id = ${requestId} LIMIT 1`
  );
  const reqRow = res?.rows?.[0];
  if (!reqRow) {
    throw new Error("طلب المراجعة غير موجود");
  }

  if (decision === "approve") {
    const userUid = reqRow.user_uid as string;
    const imageType = reqRow.image_type as ModeratedImageType;
    const novelId = reqRow.novel_id as string | undefined;
    const novelTitle = reqRow.novel_title as string | undefined;

    if (imageType === "novel_cover" && novelId) {
      await novelsDb
        .update(novelsTable)
        .set({ coverImage: BLACK_REPLACEMENT_IMAGE, updatedAt: new Date() })
        .where(eq(novelsTable.id, novelId));
    } else if (imageType === "banner" && userUid) {
      await db
        .update(usersTable)
        .set({ bannerURL: BLACK_REPLACEMENT_IMAGE, updatedAt: new Date() })
        .where(eq(usersTable.uid, userUid));
    } else if (userUid) {
      await syncBlackAvatarAcrossUserContent(userUid);
    }

    await sendClientRemovalNotice({
      userUid,
      imageType,
      novelId,
      novelTitle,
    });

    await db.execute(
      sql`UPDATE image_moderation_requests SET status = 'approved_blackout', resolved_at = NOW() WHERE id = ${requestId}`
    );

    return {
      success: true,
      decision: "approve",
      replacementUrl: BLACK_REPLACEMENT_IMAGE,
      message: "تمت الموافقة: جرى تغيير الصورة إلى سوداء وإرسال رسالة التنبيه للعميل بنجاح.",
    };
  } else {
    // Reject change -> keep image intact and whitelist this hash
    if (reqRow.image_hash) {
      markImageCleanInCache(reqRow.image_hash);
    }
    await db.execute(
      sql`UPDATE image_moderation_requests SET status = 'rejected_keep', resolved_at = NOW() WHERE id = ${requestId}`
    );

    return {
      success: true,
      decision: "reject",
      message: "تم الرفض: تم الإبقاء على صورة العميل كما هي وعدم تغييرها.",
    };
  }
}

/**
 * Replaces a user's avatar across usersTable, novelsTable, and commentsTable with the pure black image.
 */
export async function syncBlackAvatarAcrossUserContent(userUid: string) {
  try {
    await db
      .update(usersTable)
      .set({ photoURL: BLACK_REPLACEMENT_IMAGE, updatedAt: new Date() })
      .where(eq(usersTable.uid, userUid));
    await novelsDb
      .update(novelsTable)
      .set({ authorPhoto: BLACK_REPLACEMENT_IMAGE })
      .where(eq(novelsTable.authorUid, userUid));
    await db
      .update(commentsTable)
      .set({ authorPhoto: BLACK_REPLACEMENT_IMAGE })
      .where(eq(commentsTable.authorUid, userUid));
  } catch (err) {
    console.warn("[Moderation] Failed syncing black avatar across content:", err);
  }
}

/**
 * Non-blocking background sweep: ONLY flags suspicious existing images into the Admin approval queue.
 * Never modifies or blocks anything without admin approval.
 */
export function triggerBackgroundModerationSweep(extraApiKey?: string) {
  if (backgroundSweepRunning) return;
  backgroundSweepRunning = true;

  (async () => {
    try {
      const status = await getServerModerationStatus();
      if (!status.hasKey && !cleanApiKey(extraApiKey)) {
        return;
      }

      const users = await db.select().from(usersTable).limit(200);
      for (const user of users) {
        if (user.photoURL && !isImageAlreadyVerifiedClean(user.photoURL)) {
          await queueImageForAdminApproval({
            userUid: user.uid,
            displayName: user.displayName,
            username: user.username || undefined,
            imageUrl: user.photoURL,
            imageType: "avatar",
            extraApiKey,
          });
        }
        if (user.bannerURL && !isImageAlreadyVerifiedClean(user.bannerURL)) {
          await queueImageForAdminApproval({
            userUid: user.uid,
            displayName: user.displayName,
            username: user.username || undefined,
            imageUrl: user.bannerURL,
            imageType: "banner",
            extraApiKey,
          });
        }
      }

      const novels = await novelsDb.select().from(novelsTable).limit(200);
      for (const novel of novels) {
        if (novel.coverImage && !isImageAlreadyVerifiedClean(novel.coverImage)) {
          await queueImageForAdminApproval({
            userUid: novel.authorUid,
            displayName: novel.authorName || "كاتب",
            imageUrl: novel.coverImage,
            imageType: "novel_cover",
            novelId: novel.id,
            novelTitle: novel.title,
            extraApiKey,
          });
        }
      }
    } catch (err) {
      console.warn("[Moderation] Background sweep error:", err);
    } finally {
      backgroundSweepRunning = false;
    }
  })();
}

const STORAGE_BUCKET =
  process.env.FIREBASE_STORAGE_BUCKET || "gen-lang-client-0313303198.firebasestorage.app";
const FIREBASE_API_KEY =
  process.env.FIREBASE_API_KEY || "AIzaSyDPHpkz-G0wKRSePRSYz2FMc_HR8iuTgFw";

function loadSeedMediaMaps(): {
  novelCovers: Map<string, string>;
  userPhotos: Map<string, string>;
} {
  const novelCovers = new Map<string, string>();
  const userPhotos = new Map<string, string>();

  const candidates = [
    path.join(process.cwd(), "clean_inserts_perfect.sql"),
    path.join(process.cwd(), "dist", "clean_inserts_perfect.sql"),
    path.join(process.cwd(), "roayti-FULL-DATABASE.sql"),
    path.join(process.cwd(), "dist", "roayti-FULL-DATABASE.sql"),
  ];

  for (const filePath of candidates) {
    if (!fs.existsSync(filePath)) continue;
    try {
      const content = fs.readFileSync(filePath, "utf8");
      const lines = content.split(/\r?\n/);

      for (const line of lines) {
        if (line.startsWith("INSERT INTO public.novels VALUES (")) {
          // Format: VALUES ('id', 'author_uid', 'author_name', 'author_photo', 'title', 'genre', 'summary', 'cover_image', ...)
          const match = line.match(
            /^INSERT INTO public\.novels VALUES \('([^']*)',\s*'([^']*)',\s*'[^']*',\s*'([^']*)',\s*'[^']*',\s*'[^']*',\s*'(?:[^']|'')*',\s*'([^']*)'/
          );
          if (match) {
            const [, novelId, , authorPhoto, coverImage] = match;
            if (coverImage && !isBlackReplacementImage(coverImage) && !novelCovers.has(novelId)) {
              novelCovers.set(novelId, coverImage);
            }
            if (authorPhoto && !isBlackReplacementImage(authorPhoto)) {
              const authorUid = match[2];
              if (authorUid && !userPhotos.has(authorUid)) userPhotos.set(authorUid, authorPhoto);
            }
          }
        } else if (line.startsWith("INSERT INTO public.users VALUES (")) {
          // Format: VALUES ('uid', 'display_name', 'username'|NULL, 'email', 'photo_url', 'banner_url', ...)
          const match = line.match(
            /^INSERT INTO public\.users VALUES \('([^']*)',\s*'(?:[^']|'')*',\s*(?:'[^']*'|NULL),\s*'([^']*)',\s*'([^']*)'/
          );
          if (match) {
            const [, uid, , photoUrl] = match;
            if (photoUrl && !isBlackReplacementImage(photoUrl) && !userPhotos.has(uid)) {
              userPhotos.set(uid, photoUrl);
            }
          }
        }
      }
      if (novelCovers.size > 0 || userPhotos.size > 0) break;
    } catch (err) {
      console.warn("[Moderation Restore] Error reading seed file:", filePath, err);
    }
  }

  return { novelCovers, userPhotos };
}

async function lookupFirebasePublicUrl(storagePaths: string[]): Promise<string | null> {
  for (const p of storagePaths) {
    try {
      const encoded = encodeURIComponent(p);
      const metaUrl = `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET}/o/${encoded}?key=${FIREBASE_API_KEY}`;
      const res = await fetch(metaUrl);
      if (res.ok) {
        const meta: any = await res.json().catch(() => null);
        const tokens = meta?.downloadTokens;
        if (tokens && typeof tokens === "string") {
          const firstToken = tokens.split(",")[0].trim();
          return `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET}/o/${encoded}?alt=media&token=${firstToken}`;
        }
        return `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET}/o/${encoded}?alt=media`;
      }
    } catch (_) {}
  }
  return null;
}

/**
 * Restores any novel covers, author photos, or user avatars/banners that were turned black
 * WITHOUT explicit admin approval ('approved_blackout').
 */
export async function restoreUnapprovedBlackenedImages(): Promise<{
  restoredNovels: number;
  restoredUsers: number;
  clearedUnrecoverableBlack: number;
}> {
  let restoredNovels = 0;
  let restoredUsers = 0;
  let clearedUnrecoverableBlack = 0;

  try {
    await ensureRequestsTable();

    // Load explicit admin approvals so we respect intentional blackouts
    const approvedRowsRes: any = await db
      .execute(
        sql`SELECT user_uid, image_type, novel_id FROM image_moderation_requests WHERE status = 'approved_blackout'`
      )
      .catch(() => ({ rows: [] }));

    const approvedSet = new Set<string>(
      (approvedRowsRes?.rows || []).map(
        (r: any) => `${r.user_uid || ""}:${r.image_type}:${r.novel_id || ""}`
      )
    );

    // Load all recoverable URLs from moderation requests & notifications history
    const savedReqRes: any = await db
      .execute(sql`SELECT user_uid, image_type, novel_id, image_url FROM image_moderation_requests`)
      .catch(() => ({ rows: [] }));

    const savedCoverFromReq = new Map<string, string>();
    const savedAvatarFromReq = new Map<string, string>();
    const savedBannerFromReq = new Map<string, string>();
    for (const r of savedReqRes?.rows || []) {
      if (!r.image_url || isBlackReplacementImage(r.image_url)) continue;
      if (r.image_type === "novel_cover" && r.novel_id) {
        savedCoverFromReq.set(r.novel_id, r.image_url);
      } else if (r.image_type === "avatar" && r.user_uid) {
        savedAvatarFromReq.set(r.user_uid, r.image_url);
      } else if (r.image_type === "banner" && r.user_uid) {
        savedBannerFromReq.set(r.user_uid, r.image_url);
      }
    }

    const notifRows = await db.select().from(notificationsTable).limit(500).catch(() => []);
    const savedCoverFromNotif = new Map<string, string>();
    const savedAvatarFromNotif = new Map<string, string>();
    for (const n of notifRows) {
      if (!n.actorPhoto || isBlackReplacementImage(n.actorPhoto)) continue;
      if (n.novelId && !savedCoverFromNotif.has(n.novelId)) {
        savedCoverFromNotif.set(n.novelId, n.actorPhoto);
      }
      if (n.actorUid && !n.novelId && !savedAvatarFromNotif.has(n.actorUid)) {
        savedAvatarFromNotif.set(n.actorUid, n.actorPhoto);
      }
    }

    const { novelCovers: seedNovels, userPhotos: seedUsers } = loadSeedMediaMaps();

    // 1. Restore blackened users first
    const allUsers = await db.select().from(usersTable);
    const userPhotoByUid = new Map<string, string>();

    for (const user of allUsers) {
      let currentPhoto = user.photoURL || "";
      if (isBlackReplacementImage(currentPhoto) && !approvedSet.has(`${user.uid}:avatar:`)) {
        let restored =
          savedAvatarFromReq.get(user.uid) ||
          savedAvatarFromNotif.get(user.uid) ||
          seedUsers.get(user.uid) ||
          (await lookupFirebasePublicUrl([
            `avatars/${user.uid}.png`,
            `avatars/${user.uid}.jpg`,
            `avatars/${user.uid}.jpeg`,
            `avatars/${user.uid}.webp`,
          ]));

        if (restored && !isBlackReplacementImage(restored)) {
          await db
            .update(usersTable)
            .set({ photoURL: restored, updatedAt: new Date() })
            .where(eq(usersTable.uid, user.uid));
          currentPhoto = restored;
          restoredUsers++;
        } else {
          await db
            .update(usersTable)
            .set({ photoURL: "", updatedAt: new Date() })
            .where(eq(usersTable.uid, user.uid));
          currentPhoto = "";
          clearedUnrecoverableBlack++;
        }
      }
      userPhotoByUid.set(user.uid, currentPhoto);

      if (
        user.bannerURL &&
        isBlackReplacementImage(user.bannerURL) &&
        !approvedSet.has(`${user.uid}:banner:`)
      ) {
        const restoredBanner =
          savedBannerFromReq.get(user.uid) ||
          (await lookupFirebasePublicUrl([
            `banners/${user.uid}.jpg`,
            `banners/${user.uid}.png`,
            `banners/${user.uid}.jpeg`,
            `banners/${user.uid}.webp`,
          ]));
        await db
          .update(usersTable)
          .set({ bannerURL: restoredBanner || "", updatedAt: new Date() })
          .where(eq(usersTable.uid, user.uid));
        if (restoredBanner) restoredUsers++;
        else clearedUnrecoverableBlack++;
      }
    }

    // 2. Restore all blackened novel covers and authorPhotos
    const allNovels = await novelsDb.select().from(novelsTable);
    for (const novel of allNovels) {
      const updates: Record<string, any> = {};

      if (
        isBlackReplacementImage(novel.coverImage) &&
        !approvedSet.has(`${novel.authorUid}:novel_cover:${novel.id}`)
      ) {
        const restoredCover =
          savedCoverFromReq.get(novel.id) ||
          savedCoverFromNotif.get(novel.id) ||
          seedNovels.get(novel.id) ||
          (await lookupFirebasePublicUrl([
            `covers/${novel.id}.png`,
            `covers/${novel.id}.jpg`,
            `covers/${novel.id}.jpeg`,
            `covers/${novel.id}.webp`,
          ]));

        if (restoredCover && !isBlackReplacementImage(restoredCover)) {
          updates.coverImage = restoredCover;
          restoredNovels++;
        } else {
          updates.coverImage = "";
          clearedUnrecoverableBlack++;
        }
      }

      if (
        isBlackReplacementImage(novel.authorPhoto) &&
        !approvedSet.has(`${novel.authorUid}:avatar:`)
      ) {
        const restoredAuthorPhoto = userPhotoByUid.get(novel.authorUid) || "";
        updates.authorPhoto = isBlackReplacementImage(restoredAuthorPhoto)
          ? ""
          : restoredAuthorPhoto;
      }

      if (Object.keys(updates).length > 0) {
        await novelsDb
          .update(novelsTable)
          .set({ ...updates, updatedAt: new Date() })
          .where(eq(novelsTable.id, novel.id));
      }
    }

    // 3. Also restore commentsTable.authorPhoto if it was turned black without approval
    const allComments = await db.select().from(commentsTable).catch(() => []);
    for (const comment of allComments) {
      if (
        isBlackReplacementImage(comment.authorPhoto) &&
        !approvedSet.has(`${comment.authorUid}:avatar:`)
      ) {
        const restoredAuthorPhoto = userPhotoByUid.get(comment.authorUid) || "";
        await db
          .update(commentsTable)
          .set({
            authorPhoto: isBlackReplacementImage(restoredAuthorPhoto) ? "" : restoredAuthorPhoto,
          })
          .where(eq(commentsTable.id, comment.id))
          .catch(() => {});
      }
    }

    // 4. Remove automatic removal notifications sent before admin approval existed
    for (const n of notifRows) {
      if (n.type === "moderation_notice" && !approvedSet.has(`${n.uid}:avatar:`) && !approvedSet.has(`${n.uid}:banner:`) && !approvedSet.has(`${n.uid}:novel_cover:${n.novelId || ""}`)) {
        await db.delete(notificationsTable).where(eq(notificationsTable.id, n.id)).catch(() => {});
      }
    }

    console.log(
      `[Moderation Restore] Completed: restoredNovels=${restoredNovels}, restoredUsers=${restoredUsers}, clearedUnrecoverableBlack=${clearedUnrecoverableBlack}`
    );
  } catch (err) {
    console.warn("[Moderation Restore] Error restoring blackened images:", err);
  }

  return { restoredNovels, restoredUsers, clearedUnrecoverableBlack };
}
