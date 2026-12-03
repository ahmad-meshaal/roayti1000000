import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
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

export default app;
