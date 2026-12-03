import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, novelsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { isAdminEmail } from "./notifications";
import {
  BLACK_REPLACEMENT_IMAGE,
  USER_MODERATION_REMOVAL_MESSAGE,
  isBlackReplacementImage,
  inspectImageForViolation,
  sendModerationNotices,
  syncBlackAvatarAcrossUserContent,
  saveServerModerationKey,
  getServerModerationStatus,
  triggerBackgroundModerationSweep,
  type ModeratedImageType,
} from "../lib/imageModeration";

const router = Router();

/**
 * GET /admin/moderation-status
 * Checks whether the server currently has an active Gemini Vision API key for automatic image moderation.
 */
router.get("/admin/moderation-status", async (_req, res) => {
  try {
    const status = await getServerModerationStatus();
    res.json(status);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

/**
 * POST /admin/moderation-key
 * Allows admin (ahmad.meshaal.2040@gmail.com) to save/sync their Gemini API key to the server database
 * so automatic Sharia image moderation works for ALL users on all devices.
 */
router.post("/admin/moderation-key", async (req, res) => {
  try {
    const { adminEmail, apiKey, runSweep } = req.body as {
      adminEmail?: string;
      apiKey?: string;
      runSweep?: boolean;
    };

    if (!isAdminEmail(adminEmail)) {
      return res.status(403).json({
        error: "ممنوع: هذه الصلاحية محصورة حصراً بالمدير ahmad.meshaal.2040@gmail.com فقط",
      });
    }

    if (!apiKey || apiKey.trim().length < 15) {
      return res.status(400).json({ error: "يرجى إدخال مفتاح Google Gemini صحيح" });
    }

    const ok = await saveServerModerationKey(apiKey);
    if (!ok) {
      return res.status(400).json({ error: "تعذر حفظ المفتاح" });
    }

    if (runSweep) {
      triggerBackgroundModerationSweep(apiKey);
    }

    res.json({
      success: true,
      hasKey: true,
      message: "تم ربط وتفعيل مفتاح الرقابة التلقائية على السيرفر لجميع المستخدمين بنجاح ✓",
    });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

/**
 * POST /admin/moderate-user-image
 * Exclusively for admin (ahmad.meshaal.2040@gmail.com) to manually remove an offending
 * avatar, banner, or novel cover, replace it with a pure black image, and send
 * the official Sharia/morals removal message to the user.
 */
router.post("/admin/moderate-user-image", async (req, res) => {
  try {
    const { adminEmail, targetUid, imageType = "avatar", novelId, reason } = req.body as {
      adminEmail?: string;
      targetUid: string;
      imageType?: ModeratedImageType;
      novelId?: string;
      reason?: string;
    };

    if (!isAdminEmail(adminEmail)) {
      return res.status(403).json({
        error: "ممنوع: هذه الصلاحية محصورة حصراً بالمدير ahmad.meshaal.2040@gmail.com فقط",
      });
    }

    if (!targetUid && !novelId) {
      return res.status(400).json({ error: "targetUid or novelId is required" });
    }

    let resolvedUid = targetUid;
    let novelTitle: string | undefined;

    if (imageType === "novel_cover" && novelId) {
      const nRows = await db
        .select()
        .from(novelsTable)
        .where(eq(novelsTable.id, novelId))
        .limit(1);
      if (!nRows.length) {
        return res.status(404).json({ error: "الرواية غير موجودة" });
      }
      resolvedUid = resolvedUid || nRows[0].authorUid;
      novelTitle = nRows[0].title;

      await db
        .update(novelsTable)
        .set({ coverImage: BLACK_REPLACEMENT_IMAGE, updatedAt: new Date() })
        .where(eq(novelsTable.id, novelId));
    } else if (imageType === "banner") {
      await db
        .update(usersTable)
        .set({ bannerURL: BLACK_REPLACEMENT_IMAGE, updatedAt: new Date() })
        .where(eq(usersTable.uid, resolvedUid));
    } else {
      await syncBlackAvatarAcrossUserContent(resolvedUid);
    }

    const uRows = resolvedUid
      ? await db
          .select({ displayName: usersTable.displayName, username: usersTable.username })
          .from(usersTable)
          .where(eq(usersTable.uid, resolvedUid))
          .limit(1)
      : [];

    await sendModerationNotices({
      userUid: resolvedUid,
      displayName: uRows[0]?.displayName || "مستخدم",
      username: uRows[0]?.username || "user",
      imageType,
      novelId,
      novelTitle,
      reason: reason || "قرار إداري: مخالفة ضوابط الشريعة الإسلامية والآداب",
    });

    res.json({
      success: true,
      replacementUrl: BLACK_REPLACEMENT_IMAGE,
      moderationNotice: USER_MODERATION_REMOVAL_MESSAGE,
      message: "تم استبدال الصورة المخالفة بصورة سوداء وإرسال رسالة التنبيه للعميل بنجاح.",
    });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

/**
 * POST /admin/scan-all-images
 * Scans all existing user avatars, banners, and novel covers across the platform.
 * Automatically replaces any violating image with BLACK_REPLACEMENT_IMAGE
 * and sends the removal notification to each offending user.
 */
router.post("/admin/scan-all-images", async (req, res) => {
  try {
    const { adminEmail } = req.body as { adminEmail?: string };
    const extraApiKey = (req.headers["x-gemini-api-key"] as string) || "";

    if (!isAdminEmail(adminEmail)) {
      return res.status(403).json({
        error: "ممنوع: هذه الصلاحية محصورة حصراً بالمدير ahmad.meshaal.2040@gmail.com فقط",
      });
    }

    if (extraApiKey && extraApiKey.trim().length >= 15) {
      await saveServerModerationKey(extraApiKey);
    }

    const modStatus = await getServerModerationStatus();
    if (!modStatus.hasKey && (!extraApiKey || extraApiKey.trim().length < 15)) {
      return res.status(400).json({
        error:
          "⚠️ لا يوجد مفتاح Google Gemini مفعّل على السيرفر لفحص الصور! يرجى إدخال مفتاح Gemini الخاص بك في صفحة الإعدادات ثم إعادة المحاولة.",
      });
    }

    const allUsers = await db.select().from(usersTable);
    const allNovels = await db.select().from(novelsTable);

    let scannedImages = 0;
    let aiVerifiedCount = 0;
    const replacements: Array<{
      uid: string;
      displayName: string;
      username?: string | null;
      imageType: ModeratedImageType;
      novelTitle?: string;
      reason?: string;
    }> = [];

    for (const user of allUsers) {
      if (user.photoURL && !isBlackReplacementImage(user.photoURL) && user.photoURL.trim().length >= 20) {
        scannedImages++;
        const check = await inspectImageForViolation(user.photoURL, extraApiKey);
        if (check.checked) aiVerifiedCount++;
        if (check.isProhibited) {
          await syncBlackAvatarAcrossUserContent(user.uid);
          await sendModerationNotices({
            userUid: user.uid,
            displayName: user.displayName,
            username: user.username || undefined,
            imageType: "avatar",
            reason: check.reason,
          });
          replacements.push({
            uid: user.uid,
            displayName: user.displayName,
            username: user.username,
            imageType: "avatar",
            reason: check.reason,
          });
        }
      }

      if (user.bannerURL && !isBlackReplacementImage(user.bannerURL) && user.bannerURL.trim().length >= 20) {
        scannedImages++;
        const check = await inspectImageForViolation(user.bannerURL, extraApiKey);
        if (check.checked) aiVerifiedCount++;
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
          replacements.push({
            uid: user.uid,
            displayName: user.displayName,
            username: user.username,
            imageType: "banner",
            reason: check.reason,
          });
        }
      }
    }

    for (const novel of allNovels) {
      if (novel.coverImage && !isBlackReplacementImage(novel.coverImage) && novel.coverImage.trim().length >= 20) {
        scannedImages++;
        const check = await inspectImageForViolation(novel.coverImage, extraApiKey);
        if (check.checked) aiVerifiedCount++;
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
          replacements.push({
            uid: novel.authorUid,
            displayName: novel.authorName || "كاتب",
            imageType: "novel_cover",
            novelTitle: novel.title,
            reason: check.reason,
          });
        }
      }
    }

    res.json({
      success: true,
      scannedUsers: allUsers.length,
      scannedNovels: allNovels.length,
      scannedImages,
      aiVerifiedCount,
      replacedCount: replacements.length,
      replacements,
      message:
        replacements.length > 0
          ? `تم فحص ${scannedImages} صورة (تحليل ذكي: ${aiVerifiedCount})، واستبدال ${replacements.length} صورة مخالفة بصورة سوداء وإشعار أصحابها.`
          : aiVerifiedCount === 0 && scannedImages > 0
            ? `تعذر تحليل الصور بالذكاء الاصطناعي (يرجى التحقق من صلاحية مفتاح Gemini الخاص بك في الإعدادات).`
            : `تم فحص ${scannedImages} صورة بنجاح (${aiVerifiedCount} صورة تم فحصها بالذكاء الاصطناعي)، وجميعها ملتزمة.`,
    });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

export default router;
