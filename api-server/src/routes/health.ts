import { Router, type IRouter } from "express";
import { ensureDbReady, getDbDiagnostics } from "@workspace/db";

const router: IRouter = Router();

router.get("/healthz", async (_req, res) => {
  await ensureDbReady().catch(() => {});
  const envKeys = Object.keys(process.env).filter((k) =>
    /DB|DATABASE|NOVEL|PRISMA|GEMINI|VERCEL_ENV/i.test(k)
  );
  const envInfo = {
    dbLen: (process.env.DATABASE_URL || "").trim().length,
    novelsLen: (process.env.NOVELS_DATABASE_URL || "").trim().length,
    geminiLen: (process.env.GEMINI_API_KEY || "").trim().length,
  };
  res.json({
    status: "ok",
    vercelEnv: process.env.VERCEL_ENV || null,
    envKeys,
    envInfo,
    ...getDbDiagnostics(),
  });
});

export default router;
