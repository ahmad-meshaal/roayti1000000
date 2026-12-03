import crypto from "crypto";
import { GoogleGenAI } from "@google/genai";
import { db } from "@workspace/db";
import {
  usersTable,
  novelsTable,
  commentsTable,
  notificationsTable,
} from "@workspace/db/schema";
import { or, ilike, eq } from "drizzle-orm";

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
const MAX_CACHE_SIZE = 2000;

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
}

/**
 * Inspects an image (base64 data URI or http/https URL) using Gemini Vision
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
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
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

    const cleanKey = (k?: string) =>
      (k || "")
        .trim()
        .replace(/^["']|["']$/g, "")
        .replace(/[\r\n\t]/g, "");

    const candidateKeys = [
      cleanKey(process.env.GEMINI_API_KEY),
      cleanKey(process.env.VITE_GEMINI_API_KEY),
      cleanKey(extraApiKey),
    ].filter((k, idx, arr) => k && k.length > 10 && arr.indexOf(k) === idx);

    if (!base64Data || candidateKeys.length === 0) {
      return { checked: false, isProhibited: false };
    }

    const prompt = `أنت نظام رقابي شرعي وأخلاقي صارم لمنصة الروايات العربية "روايتي".
المهمة: افحص هذه الصورة بدقة لتحديد ما إذا كانت تحتوي على أي مخالفة للشريعة الإسلامية أو الآداب العامة والأخلاق.

تُعتبر الصورة **محرمة ومخالفة (isProhibited: true)** إذا احتوت على أي من التالي (سواء كانت صورة حقيقية أو رسم أو أنمي أو فن ذكاء اصطناعي):
1. تبرج النساء والفتيات: إظهار شعر المرأة/الفتاة، الرقبة، الصدر، الكتفين، الذراعين، البطن، الساقين، أو ارتداء ملابس ضيقة تصف الجسد أو شفافة أو قصيرة، أو إظهار زينة ومكياج فاضح وإغراء.
2. تبرج الرجال وكشف العورات: ظهور الرجل عاري الصدر/البطن بشكل فاضح أو كشف الفخذين/العورة، أو ملابس السباحة/الملابس الداخلية، أو مظهر مخل بالآداب والرجولة.
3. العري وشبه العري والمشاهد المخلة بالحياء: أي إيحاءات جنسية، قبلات، أحضان غرامية فاضحة، وضعيات إغراء.
4. المحرمات الظاهرة الأخرى: خمور ومسكرات، قمار، صلبان بارزة أو رموز شركية وعبادة أوثان/شياطين أو سحر، أو عنف دموي فاحش.

تُعتبر الصورة **مباحة وآمنة (isProhibited: false)** إذا كانت:
- صورة رجل بلباس ساتر ومحتشم.
- صورة طفل أو طفلة محتشمين.
- صورة امرأة محجبة بحجاب شرعي كامل ساتر أو منقبة دون تبرج أو إغراء.
- مناظر طبيعية، مساجد، كتب، خط عربي، سيارات، أشياء جماد، حيوانات، مباني، تصاميم هندسية أو تجريدية، أو صورة سوداء/بلون واحد.

أجب بصيغة JSON فقط بدون أي نص خارج JSON:
{"isProhibited": true أو false, "reason": "سبب موجز بالعربية"}`;

    const candidateModels = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"];

    for (const activeKey of candidateKeys) {
      const ai = new GoogleGenAI({ apiKey: activeKey });

      for (const currentModel of candidateModels) {
        try {
          const response = await ai.models.generateContent({
            model: currentModel,
            contents: [
              {
                role: "user",
                parts: [
                  {
                    inlineData: {
                      mimeType: mimeType.startsWith("image/") ? mimeType : "image/jpeg",
                      data: base64Data,
                    },
                  },
                  { text: prompt },
                ],
              },
            ],
            config: {
              temperature: 0.1,
              safetySettings: [
                { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
                { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
                { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
                { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
              ] as any,
            },
          });

          const promptBlock = (response as any)?.promptFeedback?.blockReason;
          const finishReason = (response as any)?.candidates?.[0]?.finishReason;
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

          const textOutput = (response.text || "").trim();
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
          if (lowerOut.includes('"isprohibited": true') || lowerOut.includes('"istabarruj": true')) {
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
          const msg = String(modelErr?.message || "");
          if (
            msg.includes("PROHIBITED_CONTENT") ||
            msg.includes("SEXUALLY_EXPLICIT") ||
            msg.includes("SAFETY")
          ) {
            return {
              checked: true,
              isProhibited: true,
              reason: "تم رفض الصورة لتضمنها محتوى يخالف الآداب والحياء",
            };
          }
          console.warn(`[Moderation] Model ${currentModel} failed:`, msg);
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
        .catch((err) => console.warn("[Moderation] Error sending user notice:", err));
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
        .catch((err) => console.warn("[Moderation] Error inserting admin alert:", err));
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
}): Promise<{ checked: boolean; isProhibited: boolean; finalUrl: string; reason?: string }> {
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
