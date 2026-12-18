import express, { type Express, type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import geminiRouter from "./routes/gemini";
import geminiImagesRouter from "./routes/geminiImages";
import healthRouter from "./routes/health";
import { logger } from "./lib/logger";
import { ensureDbReady } from "@workspace/db";
import { restoreUnapprovedBlackenedImages } from "./lib/imageModeration";

const app: Express = express();
let didRunStartupRestore = false;

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Mount stateless Gemini (Text + Images routes) & Health routes BEFORE DB initialization so AI never stalls on cold DB boot
app.use("/api", healthRouter);
app.use("/api", geminiRouter);
app.use("/api", geminiImagesRouter);

app.use("/api", async (req, res, next) => {
  try {
    await ensureDbReady();
    if (!didRunStartupRestore) {
      didRunStartupRestore = true;
      await restoreUnapprovedBlackenedImages().catch(() => {});
    }
    next();
  } catch (err) {
    next(err);
  }
}, router);

// Ensure unmatched /api/* routes return JSON instead of SPA HTML
app.use("/api", (_req: Request, res: Response) => {
  res.status(404).json({ error: "API endpoint not found" });
});

// Ensure Express errors under /api/* always return JSON instead of <!DOCTYPE html>
app.use("/api", (err: any, _req: Request, res: Response, _next: NextFunction) => {
  const status = typeof err?.status === "number" ? err.status : 500;
  res.status(status).json({ error: err?.message || "Internal server error" });
});

export default app;
