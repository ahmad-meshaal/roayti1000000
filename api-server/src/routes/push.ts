import { Router } from "express";
import {
  getVapidPublicKey,
  savePushSubscription,
  removePushSubscription,
  getUserPushSubscriptionCount,
  recordUserActivity,
  sendPushToUser,
  runInactivityReengagementSweep,
} from "../lib/webPush";

const router = Router();

router.get("/push/vapid-public-key", async (_req, res) => {
  try {
    const publicKey = await getVapidPublicKey();
    res.json({ publicKey });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "Failed to load VAPID key" });
  }
});

router.get("/push/status", async (req, res) => {
  try {
    const uid = String(req.query?.uid || "").trim();
    const count = uid ? await getUserPushSubscriptionCount(uid) : 0;
    res.json({ subscribedDevices: count, active: count > 0 });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "Failed to get push status" });
  }
});

router.post("/push/subscribe", async (req, res) => {
  try {
    const { uid, subscription } = req.body as {
      uid?: string;
      subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
    };
    if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
      return res.status(400).json({ error: "بيانات اشتراك الإشعارات غير مكتملة" });
    }
    await savePushSubscription({
      uid: uid || "guest",
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
      userAgent: (req.headers["user-agent"] as string) || "",
    });
    res.json({ success: true });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e?.message || "Failed to save subscription" });
  }
});

router.post("/push/unsubscribe", async (req, res) => {
  try {
    const endpoint = String(req.body?.endpoint || "").trim();
    if (endpoint) {
      await removePushSubscription(endpoint);
    }
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "Failed to unsubscribe" });
  }
});

router.post("/push/heartbeat", async (req, res) => {
  try {
    const uid = String(req.body?.uid || "").trim();
    if (uid) {
      await recordUserActivity(uid);
    }
    res.json({ ok: true });
  } catch {
    res.json({ ok: false });
  }
});

router.post("/push/test", async (req, res) => {
  try {
    const uid = String(req.body?.uid || "").trim();
    if (!uid) {
      return res.status(400).json({ error: "يرجى تسجيل الدخول أولاً" });
    }
    const result = await sendPushToUser(uid, {
      title: "إشعارات الجوال تعمل بنجاح! 🔔",
      body: "ستصلك من الآن كل إشعارات روايتي مباشرة على جوالك: الفصول الجديدة، التعليقات، المتابعات، ورسائل الإدارة.",
      url: "/",
      tag: `test-push-${Date.now()}`,
    });
    res.json({ success: result.sent > 0, ...result });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "Failed to send test push" });
  }
});

router.get("/push/cron-reengage", async (req, res) => {
  try {
    const cronSecret = (process.env.CRON_SECRET || "").trim();
    const authHeader = String(req.headers["authorization"] || "").trim();
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    const summary = await runInactivityReengagementSweep({ inactiveDays: 5 });
    res.json({ ok: true, ...summary });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e?.message || "Cron sweep failed" });
  }
});

export default router;
