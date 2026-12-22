import { Router, type IRouter } from "express";
import { ensureDbReady, getDbDiagnostics } from "@workspace/db";

const router: IRouter = Router();

router.get("/healthz", async (_req, res) => {
  await ensureDbReady().catch(() => {});
  res.json({ status: "ok", ...getDbDiagnostics() });
});

export default router;
