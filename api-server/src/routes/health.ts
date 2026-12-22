import { Router, type IRouter } from "express";
import { ensureDbReady, getDbDiagnostics } from "@workspace/db";

const router: IRouter = Router();

router.get("/healthz", async (_req, res) => {
  await ensureDbReady().catch(() => {});
  const envKeys = Object.keys(process.env).filter((k) =>
    /DB|DATABASE|NOVEL|PRISMA|GEMINI|VERCEL_ENV/i.test(k)
  );
  res.json({
    status: "ok",
    vercelEnv: process.env.VERCEL_ENV || null,
    envKeys,
    ...getDbDiagnostics(),
  });
});

export default router;
