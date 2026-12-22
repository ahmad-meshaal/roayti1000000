import type { Express, Request } from "express";
import { ensureDbReady } from "@workspace/db";
import { generateSitemapXml, generateSitemapHtml } from "./routes/sitemap";

function resolveBaseUrl(req: Request): string {
  const host = req.headers["x-forwarded-host"] || req.get("host") || "roayti.com";
  const proto = (req.headers["x-forwarded-proto"] as string) || req.protocol || "https";
  return `${proto}://${host}`;
}

export function registerSeoRoutes(app: Express): void {
  // Direct Sitemap at Root /sitemap.xml with 200 OK
  app.get("/sitemap.xml", async (req, res) => {
    try {
      await ensureDbReady().catch(() => {});
      const xml = await generateSitemapXml(resolveBaseUrl(req));
      res.header("Content-Type", "application/xml; charset=utf-8");
      res.header("Cache-Control", "public, max-age=3600, s-maxage=3600");
      res.status(200).send(xml);
    } catch {
      res.status(500).send("Error generating sitemap");
    }
  });

  // Direct HTML Sitemap at /sitemap.html with 200 OK
  app.get(["/sitemap.html", "/sitemap-view"], async (req, res) => {
    try {
      await ensureDbReady().catch(() => {});
      const html = await generateSitemapHtml(resolveBaseUrl(req));
      res.header("Content-Type", "text/html; charset=utf-8");
      res.status(200).send(html);
    } catch {
      res.status(500).send("Error generating HTML sitemap");
    }
  });

  // Robots.txt
  app.get("/robots.txt", (req, res) => {
    const robotsTxt = `User-agent: *\nAllow: /\n\nSitemap: ${resolveBaseUrl(req)}/sitemap.xml\n`;
    res.header("Content-Type", "text/plain; charset=utf-8");
    res.send(robotsTxt);
  });

  // Explicit ads.txt route for Google AdSense crawler
  app.get("/ads.txt", (_req, res) => {
    res.header("Content-Type", "text/plain; charset=utf-8");
    res.header("Cache-Control", "public, max-age=86400");
    res.send(
      "google.com, pub-7108609286164560, DIRECT, f08c47fec0942fa0\ngoogle.com, pub-7086144983381280, DIRECT, f08c47fec0942fa0\n"
    );
  });
}
