import express from "express";
import apiApp from "./app";
import { registerSeoRoutes } from "./seo";

const app = express();

registerSeoRoutes(app);
app.use(apiApp);

export default app;
