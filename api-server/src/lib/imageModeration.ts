import crypto from "crypto";
import { db } from "@workspace/db";
import {
  usersTable,
  novelsTable,
  commentsTable,
  notificationsTable,
} from "@workspace/db/schema";
import { or, ilike, eq, sql } from "drizzle-orm";

/**
 * Pure solid #000000 black 64x64 PNG data URI used to replace prohibited images.
 */
export const BLACK_REPLACEMENT_IMAGE =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAIklEQVR4nO3BAQ0AAADCoPdPbQ8HFAAAAAAAAAAAAAAA8G4wQAABiwCo9wAAAABJRU5ErkJggg==";

/**
 * Exact message sent to the user when their violating image is removed & replaced.
 */
export const USER_MODERATION_REMOVAL_MESSAGE =
  "لقد ازلنا صورتك لما تتضمنه من الاشياء التي تخالف الشريعة الأسلامية والاداب يمكنك تغييرها مرة أخرى";

export type ModeratedImageType = "avatar" | "banner" | "novel_cover";

// Cache verified clean image hashes in memory to avoid redundant AI checks
const verifiedCleanImageHashes = new Set<string>();
const MAX_CACHE_SIZE = 3000;
let cachedDbModerationKey: string | null = null;
let settingsTableReady = false;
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

/**
 * Persists a Gemini API key on the server (in system_settings) so image moderation
 * runs automatically for every user across all browsers and devices.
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

    const urlHash = hashImageInput(trimmedUrl);
    if (verifiedCleanImageHashes.has(urlHash)) {
      return { checked: true, isProhibited: false };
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

    const prompt = `أنت نظام رقابي شرعي وأخلاقي صارم لمنصة الروايات العربية "روايتي".
المهمة: افحص هذه الصورة بدقة لتحديد ما إذا كانت تحتوي على أي مخالفة للشريعة الإسلامية أو الآداب العامة والأخلاق.

تُعتبر الصورة **محرمة ومخالفة (isProhibited: true)** إذا احتوت على أي من التالي (سواء كانت صورة حقيقية أو رسم أو أنمي أو فن ذكاء اصطناعي):
1. تبرج النساء والفتيات: إظهار شعر المرأة/الفتاة، الرقبة، الصدر، الكتفين، الذراعين، البطن، الساقين، أو ارتداء ملابس ضيقة تصف الجسد أو شفافة أو قصيرة، أو إظهار زينة ومكياج فاضح وإغراء (حتى لو كانت صورة وجه فتاة/امرأة كاشفة للشعر أو متزينة).
2. تبرج الرجال وكشف العورات: ظهور الرجل عاري الصدر أو البطن أو كاشفاً الفخذين/العورة، أو ملابس السباحة/الملابس الداخلية، أو مظهر مخل بالآداب والرجولة.
3. العري وشبه العري والمشاهد المخلة بالحياء: أي إيحاءات جنسية، قبلات، أحضان غرامية فاضحة، وضعيات إغراء.
4. المحرمات الظاهرة الأخرى: خمور ومسكرات، قمار، صلبان بارزة أو رموز شركية وعبادة أوثان/شياطين أو سحر، أو عنف دموي فاحش.

تُعتبر الصورة **مباحة وآمنة (isProhibited: false)** إذا كانت:
- صورة رجل بلباس ساتر ومحتشم.
- صورة طفل أو طفلة محتشمين.
- صورة امرأة محجبة بحجاب شرعي كامل ساتر أو منقبة دون تبرج أو إغراء.
- مناظر طبيعية، مساجد، كتب، خط عربي، سيارات، جماد، حيوانات، مباني، تصاميم هندسية أو تجريدية، أو صورة سوداء/بلون واحد.

أجب بصيغة JSON فقط بدون أي نص خارج JSON:
{"isProhibited": true, "reason": "..."} أو {"isProhibited": false, "reason": ""}`;

    const candidateModels = [
      "gemini-2.0-flash",
      "gemini-2.5-flash",
      "gemini-1.5-flash",
      "gemini-2.0-flash-lite",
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
                reason: "تم رفض الصورة لتضمنها محتوى يخالف الآداب والحياء",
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
              reason: "تم رفض الصورة لاحتوائها على محتوى غير محتشم أو خادش للحياء",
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
 * Sends the official removal notification to the client/user
 * AND logs a moderation alert to the exclusive admin (ahmad.meshaal.2040@gmail.com).
 */
export async function sendModerationNotices({
  userUid,
  displayName,
  username,
  imageType,
  novelId,
  novelTitle,
  reason,
}: {
  userUid: string;
  displayName?: string;
  username?: string;
  imageType: ModeratedImageType;
  novelId?: string;
  novelTitle?: string;
  reason?: string;
}) {
  try {
    const userTitle =
      imageType === "novel_cover"
        ? `⚠️ تنبيه رقابي: تم إزالة صورة غلاف رواية «${novelTitle || ""}»`
        : imageType === "banner"
          ? "⚠️ تنبيه رقابي: تم إزالة صورة الغلاف (البانر)"
          : "⚠️ تنبيه رقابي: تم إزالة صورتك الشخصية";

    // 1. Notify the offending client with the exact required message
    if (userUid) {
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
    }

    // 2. Notify exclusively the admin (ahmad.meshaal.2040@gmail.com)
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
          : "الصورة الشخصية (الأفاتار)";

    const adminTitle = `🛡️ إجراء رقابي تلقائي: استبدال صورة مخالفة بحساب @${username || "user"}`;
    const adminBody = `رصد النظام صورة مخالفة للشريعة والآداب في ${typeLabel} لدى «${displayName || "مستخدم"}» (@${username || "user"}) [UID: ${userUid}]. تم استبدالها تلقائياً بصورة سوداء وإرسال تنبيه للمستخدم.${reason ? ` السبب: ${reason}` : ""}`;

    for (const admin of adminUsers) {
      if (admin.uid === userUid) continue;
      await db
        .insert(notificationsTable)
        .values({
          uid: admin.uid,
          title: adminTitle,
          body: adminBody,
          type: "admin_moderation_alert",
          actorUid: userUid,
          actorName: displayName || "مستخدم",
          actorPhoto: BLACK_REPLACEMENT_IMAGE,
          novelId: novelId || null,
          novelTitle: novelTitle || null,
          read: false,
          createdAt: new Date(),
        })
        .catch((err: any) => console.warn("[Moderation] Error inserting admin alert:", err));
    }
  } catch (err) {
    console.warn("[Moderation] sendModerationNotices failed:", err);
  }
}

/**
 * Full moderation pipeline:
 * Checks an image, and if prohibited:
 * 1) Returns BLACK_REPLACEMENT_IMAGE as finalUrl
 * 2) Sends the exact Arabic removal notice to the user
 * 3) Alerts the admin
 */
export async function enforceImageModeration({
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
}): Promise<{ checked: boolean; isProhibited: boolean; finalUrl: string; reason?: string; noKey?: boolean }> {
  const inspection = await inspectImageForViolation(imageUrl, extraApiKey);

  if (inspection.isProhibited) {
    console.log(
      `[Content Moderation] Replaced prohibited ${imageType} for user ${userUid} (@${username || "user"}): ${inspection.reason || ""}`
    );
    await sendModerationNotices({
      userUid,
      displayName,
      username,
      imageType,
      novelId,
      novelTitle,
      reason: inspection.reason,
    });

    return {
      checked: true,
      isProhibited: true,
      finalUrl: BLACK_REPLACEMENT_IMAGE,
      reason: inspection.reason,
    };
  }

  return {
    checked: inspection.checked,
    isProhibited: false,
    finalUrl: imageUrl,
    noKey: inspection.noKey,
  };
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
    await db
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
 * Triggers a non-blocking background sweep over existing unverified users and novels
 * so legacy prohibited images are automatically detected, turned black, and notified.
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
          const check = await inspectImageForViolation(user.photoURL, extraApiKey);
          if (check.isProhibited) {
            await syncBlackAvatarAcrossUserContent(user.uid);
            await sendModerationNotices({
              userUid: user.uid,
              displayName: user.displayName,
              username: user.username || undefined,
              imageType: "avatar",
              reason: check.reason,
            });
          }
        }
        if (user.bannerURL && !isImageAlreadyVerifiedClean(user.bannerURL)) {
          const check = await inspectImageForViolation(user.bannerURL, extraApiKey);
          if (check.isProhibited) {
            await db
              .update(usersTable)
              .set({ bannerURL: BLACK_REPLACEMENT_IMAGE, updatedAt: new Date() })
              .where(eq(usersTable.uid, user.uid));
            await sendModerationNotices({
              userUid: user.uid,
              displayName: user.displayName,
              username: user.username || undefined,
              imageType: "banner",
              reason: check.reason,
            });
          }
        }
      }

      const novels = await db.select().from(novelsTable).limit(200);
      for (const novel of novels) {
        if (novel.coverImage && !isImageAlreadyVerifiedClean(novel.coverImage)) {
          const check = await inspectImageForViolation(novel.coverImage, extraApiKey);
          if (check.isProhibited) {
            await db
              .update(novelsTable)
              .set({ coverImage: BLACK_REPLACEMENT_IMAGE, updatedAt: new Date() })
              .where(eq(novelsTable.id, novel.id));
            await sendModerationNotices({
              userUid: novel.authorUid,
              displayName: novel.authorName || "كاتب",
              imageType: "novel_cover",
              novelId: novel.id,
              novelTitle: novel.title,
              reason: check.reason,
            });
          }
        }
      }
    } catch (err) {
      console.warn("[Moderation] Background sweep error:", err);
    } finally {
      backgroundSweepRunning = false;
    }
  })();
}

/**
 * Backward-compatible helper alias.
 */
export async function checkImageForTabarrujAndNotifyAdmin(params: {
  userUid: string;
  displayName: string;
  username?: string;
  imageUrl: string;
  imageType?: "avatar" | "banner";
}): Promise<{ checked: boolean; isTabarruj?: boolean }> {
  const res = await enforceImageModeration(params);
  return { checked: res.checked, isTabarruj: res.isProhibited };
}
