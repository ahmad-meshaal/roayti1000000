import { Router } from "express";
import { db, novelsDb } from "@workspace/db";
import { usersTable, novelsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { isAdminEmail } from "./notifications";
import {
  BLACK_REPLACEMENT_IMAGE,
  USER_MODERATION_REMOVAL_MESSAGE,
  isBlackReplacementImage,
  queueImageForAdminApproval,
  listModerationRequests,
  decideModerationRequest,
  sendClientRemovalNotice,
  syncBlackAvatarAcrossUserContent,
  saveServerModerationKey,
  getServerModerationStatus,
  triggerBackgroundModerationSweep,
  restoreUnapprovedBlackenedImages,
  type ModeratedImageType,
} from "../lib/imageModeration";

const router = Router();

/**
 * GET /admin/moderation-status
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
      message: "تم ربط وتفعيل مفتاح الفحص بالذكاء الاصطناعي على السيرفر بنجاح ✓",
    });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

/**
 * GET /admin/moderation-requests?adminEmail=...
 * Returns all pending moderation review requests awaiting Admin approval or rejection.
 */
router.get("/admin/moderation-requests", async (req, res) => {
  try {
    const { adminEmail } = req.query as { adminEmail?: string };
    if (!isAdminEmail(adminEmail)) {
      return res.status(403).json({
        error: "ممنوع: هذه الصلاحية محصورة حصراً بالمدير ahmad.meshaal.2040@gmail.com فقط",
      });
    }
    const requests = await listModerationRequests();
    res.json(requests);
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

/**
 * POST /admin/moderation-requests/:id/decide
 * Admin explicitly approves (changes image to black + notifies client) or rejects (keeps image intact).
 */
router.post("/admin/moderation-requests/:id/decide", async (req, res) => {
  try {
    const { id } = req.params;
    const { adminEmail, decision } = req.body as {
      adminEmail?: string;
      decision: "approve" | "reject";
    };

    if (!isAdminEmail(adminEmail)) {
      return res.status(403).json({
        error: "ممنوع: هذه الصلاحية محصورة حصراً بالمدير ahmad.meshaal.2040@gmail.com فقط",
      });
    }

    if (decision !== "approve" && decision !== "reject") {
      return res.status(400).json({ error: "decision must be 'approve' or 'reject'" });
    }

    const result = await decideModerationRequest({ requestId: id, decision });
    res.json(result);
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

/**
 * POST /admin/restore-novel-images
 * Restores all blackened novel covers and user photos that were changed automatically
 * before Admin approval.
 */
router.post("/admin/restore-novel-images", async (req, res) => {
  try {
    const { adminEmail } = req.body as { adminEmail?: string };
    if (!isAdminEmail(adminEmail)) {
      return res.status(403).json({
        error: "ممنوع: هذه الصلاحية محصورة حصراً بالمدير ahmad.meshaal.2040@gmail.com فقط",
      });
    }

    const result = await restoreUnapprovedBlackenedImages();
    res.json({
      success: true,
      ...result,
      message: `تمت الاستعادة بنجاح: استُعيدت ${result.restoredNovels} صورة غلاف رواية و ${result.restoredUsers} صورة حساب، وأُزيلت ${result.clearedUnrecoverableBlack} صورة سوداء غير معتمدة من المدير.`,
    });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

/**
 * POST /admin/moderate-user-image
 * Direct 1-click admin action on a specific profile or novel cover (Admin explicitly initiates it).
 */
router.post("/admin/moderate-user-image", async (req, res) => {
  try {
    const { adminEmail, targetUid, imageType = "avatar", novelId } = req.body as {
      adminEmail?: string;
      targetUid: string;
      imageType?: ModeratedImageType;
      novelId?: string;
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
      const nRows = await novelsDb
        .select()
        .from(novelsTable)
        .where(eq(novelsTable.id, novelId))
        .limit(1);
      if (!nRows.length) {
        return res.status(404).json({ error: "الرواية غير موجودة" });
      }
      resolvedUid = resolvedUid || nRows[0].authorUid;
      novelTitle = nRows[0].title;

      await novelsDb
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

    await sendClientRemovalNotice({
      userUid: resolvedUid,
      imageType,
      novelId,
      novelTitle,
    });

    res.json({
      success: true,
      replacementUrl: BLACK_REPLACEMENT_IMAGE,
      moderationNotice: USER_MODERATION_REMOVAL_MESSAGE,
      message: "تم استبدال الصورة بصورة سوداء وإرسال رسالة التنبيه للعميل بنجاح.",
    });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

/**
 * POST /admin/scan-all-images
 * Scans all existing user avatars, banners, and novel covers across the platform
 * and queues any suspicious images for Admin Approval (NEVER changes anything automatically).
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
    const allNovels = await novelsDb.select().from(novelsTable);

    let scannedImages = 0;
    let aiVerifiedCount = 0;
    let flaggedCount = 0;

    for (const user of allUsers) {
      if (user.photoURL && !isBlackReplacementImage(user.photoURL) && user.photoURL.trim().length >= 20) {
        scannedImages++;
        const check = await queueImageForAdminApproval({
          userUid: user.uid,
          displayName: user.displayName,
          username: user.username || undefined,
          imageUrl: user.photoURL,
          imageType: "avatar",
          extraApiKey,
        });
        if (check.checked) aiVerifiedCount++;
        if (check.isFlagged) flaggedCount++;
      }

      if (user.bannerURL && !isBlackReplacementImage(user.bannerURL) && user.bannerURL.trim().length >= 20) {
        scannedImages++;
        const check = await queueImageForAdminApproval({
          userUid: user.uid,
          displayName: user.displayName,
          username: user.username || undefined,
          imageUrl: user.bannerURL,
          imageType: "banner",
          extraApiKey,
        });
        if (check.checked) aiVerifiedCount++;
        if (check.isFlagged) flaggedCount++;
      }
    }

    for (const novel of allNovels) {
      if (novel.coverImage && !isBlackReplacementImage(novel.coverImage) && novel.coverImage.trim().length >= 20) {
        scannedImages++;
        const check = await queueImageForAdminApproval({
          userUid: novel.authorUid,
          displayName: novel.authorName || "كاتب",
          imageUrl: novel.coverImage,
          imageType: "novel_cover",
          novelId: novel.id,
          novelTitle: novel.title,
          extraApiKey,
        });
        if (check.checked) aiVerifiedCount++;
        if (check.isFlagged) flaggedCount++;
      }
    }

    const pendingRequests = await listModerationRequests();

    res.json({
      success: true,
      scannedUsers: allUsers.length,
      scannedNovels: allNovels.length,
      scannedImages,
      aiVerifiedCount,
      flaggedCount,
      pendingRequests,
      message:
        pendingRequests.length > 0
          ? `تم فحص ${scannedImages} صورة — يوجد ${pendingRequests.length} صورة بانتظار قرارك (موافقة أو رفض) أدناه.`
          : `تم فحص ${scannedImages} صورة بنجاح (${aiVerifiedCount} بالذكاء الاصطناعي)، ولا توجد صور معلّقة للمراجعة.`,
    });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

export default router;
