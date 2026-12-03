import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, novelsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import {
  inspectImageForViolation,
  sendModerationNotices,
  syncBlackAvatarAcrossUserContent,
  BLACK_REPLACEMENT_IMAGE,
  USER_MODERATION_REMOVAL_MESSAGE,
  type ModeratedImageType,
} from "../lib/imageModeration";

const router = Router();

const STORAGE_BUCKET =
  process.env.FIREBASE_STORAGE_BUCKET || "gen-lang-client-0313303198.firebasestorage.app";
const FIREBASE_API_KEY =
  process.env.FIREBASE_API_KEY || "AIzaSyDPHpkz-G0wKRSePRSYz2FMc_HR8iuTgFw";

router.post("/upload", async (req, res) => {
  try {
    const { base64Data, path: storagePath, uid: explicitUid } = req.body as {
      base64Data: string;
      path: string;
      uid?: string;
    };

    if (!base64Data || !storagePath) {
      res.status(400).json({ error: "base64Data and path are required" });
      return;
    }

    const extraApiKey = (req.headers["x-gemini-api-key"] as string) || "";

    // Check image before storing it publicly
    const inspection = await inspectImageForViolation(base64Data, extraApiKey);
    if (inspection.isProhibited) {
      let targetUid = explicitUid || "";
      let imageType: ModeratedImageType = "avatar";
      let novelId: string | undefined;
      let novelTitle: string | undefined;

      if (storagePath.startsWith("banners/")) {
        imageType = "banner";
        if (!targetUid) {
          const base = storagePath.replace(/^banners\/(admin_assigned\/)?/, "");
          targetUid = base.replace(/\.(png|jpe?g|webp|gif)$/i, "").replace(/_\d+$/, "");
        }
      } else if (storagePath.startsWith("covers/")) {
        imageType = "novel_cover";
        const base = storagePath.replace(/^covers\//, "");
        novelId = base.replace(/\.(png|jpe?g|webp|gif)$/i, "").replace(/_\d+$/, "");
        if (novelId) {
          const nRows = await db
            .select({ authorUid: novelsTable.authorUid, title: novelsTable.title })
            .from(novelsTable)
            .where(eq(novelsTable.id, novelId))
            .limit(1);
          if (nRows[0]) {
            targetUid = targetUid || nRows[0].authorUid;
            novelTitle = nRows[0].title;
            await db
              .update(novelsTable)
              .set({ coverImage: BLACK_REPLACEMENT_IMAGE, updatedAt: new Date() })
              .where(eq(novelsTable.id, novelId))
              .catch(() => {});
          }
        }
      } else if (storagePath.startsWith("avatars/")) {
        imageType = "avatar";
        if (!targetUid) {
          const base = storagePath.replace(/^avatars\/(admin_assigned\/)?/, "");
          targetUid = base.replace(/\.(png|jpe?g|webp|gif)$/i, "").replace(/_\d+$/, "");
        }
      }

      if (targetUid) {
        const uRows = await db
          .select({ displayName: usersTable.displayName, username: usersTable.username })
          .from(usersTable)
          .where(eq(usersTable.uid, targetUid))
          .limit(1);

        await sendModerationNotices({
          userUid: targetUid,
          displayName: uRows[0]?.displayName || "مستخدم",
          username: uRows[0]?.username || "user",
          imageType,
          novelId,
          novelTitle,
          reason: inspection.reason,
        });

        if (imageType === "avatar") {
          await syncBlackAvatarAcrossUserContent(targetUid);
        } else if (imageType === "banner") {
          await db
            .update(usersTable)
            .set({ bannerURL: BLACK_REPLACEMENT_IMAGE, updatedAt: new Date() })
            .where(eq(usersTable.uid, targetUid))
            .catch(() => {});
        }
      }

      res.json({
        url: BLACK_REPLACEMENT_IMAGE,
        moderated: true,
        moderationNotice: USER_MODERATION_REMOVAL_MESSAGE,
      });
      return;
    }

    const matches = base64Data.match(/^data:([A-Za-z-+/]+);base64,(.+)$/);
    let buffer: Buffer;
    let mimeType = "image/jpeg";

    if (matches) {
      mimeType = matches[1];
      buffer = Buffer.from(matches[2], "base64");
    } else {
      buffer = Buffer.from(base64Data, "base64");
    }

    const encodedPath = encodeURIComponent(storagePath);
    const uploadUrl = `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET}/o?uploadType=media&name=${encodedPath}&key=${FIREBASE_API_KEY}`;

    const uploadResponse = await fetch(uploadUrl, {
      method: "POST",
      headers: { "Content-Type": mimeType },
      body: buffer as any,
    });

    if (!uploadResponse.ok) {
      const errText = await uploadResponse.text();
      req.log.error({ errText }, "Firebase Storage upload failed");
      throw new Error(`Firebase Storage upload failed: ${errText}`);
    }

    const uploadData = (await uploadResponse.json()) as any;
    const downloadToken = uploadData.downloadTokens;
    const downloadUrl = `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET}/o/${encodedPath}?alt=media&token=${downloadToken}`;

    res.json({ url: downloadUrl });
  } catch (err: any) {
    req.log.error({ err }, "Upload route error");
    res.status(500).json({ error: err?.message || "Upload failed" });
  }
});

export default router;
