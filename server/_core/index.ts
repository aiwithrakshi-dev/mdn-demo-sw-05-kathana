/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import { createServer } from "http";
import { publicPlatformScript } from "./publicConfig";
import { serveStatic, setupVite } from "./vite";
import { attachStandardHeaders, loadSession } from "../src/api/middleware";
import { authRouter } from "../src/api/authRoutes";
import { studioRouter } from "../src/api/studioRoutes";
import { adminRouter, deliveryRouter, publicApiRouter } from "../src/api/deliveryRoutes";
import { DEMO_STORE_PRODUCTS, renderDemoStoreHtml, renderProductSvg } from "../src/domain/demoStore";
import { startWorkersAndCron } from "../src/worker/queue";
import { ensureMediaDirs } from "../../render/renderer";
import { APP_NAME, CREDIT } from "../../shared/credits";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  app.use(cookieParser());
  app.use(attachStandardHeaders);

  // Health & platform config
  app.get("/api/health", (_req, res) =>
    res.json({
      status: "ok",
      app: APP_NAME,
      builtBy: CREDIT.name,
      timestamp: new Date().toISOString(),
    })
  );

  app.get("/api/platform/config.js", (_req, res) => {
    res.set("Cache-Control", "no-store").type("application/javascript").send(publicPlatformScript());
  });

  // Demo Store product SVG art & JSON-LD HTML pages (for server-side import + browser viewing)
  app.get("/demo-store/img/:slug.svg", (req, res) => {
    const product = DEMO_STORE_PRODUCTS.find((p) => p.slug === req.params.slug);
    if (!product) return res.status(404).send("Not found");
    res.setHeader("Content-Type", "image/svg+xml");
    res.setHeader("Cache-Control", "public, max-age=86400");
    return res.send(renderProductSvg(product));
  });

  app.get("/demo-store/:slug", (req, res, next) => {
    // If requested by Kathana importer or curl/bot, serve full JSON-LD HTML; browsers also render it cleanly
    const product = DEMO_STORE_PRODUCTS.find((p) => p.slug === req.params.slug);
    if (!product) return next();
    const accept = String(req.headers.accept || "");
    if (req.query.raw === "1" || !accept.includes("text/html") || req.headers["user-agent"]?.includes("Kathana")) {
      return res.type("html").send(renderDemoStoreHtml(product, ""));
    }
    // Serve SSR HTML with JSON-LD directly so both crawlers and humans see real Product JSON-LD
    return res.type("html").send(renderDemoStoreHtml(product, ""));
  });

  // Load session on all /api/v1 requests
  app.use("/api/v1", loadSession);

  // Public API routes (media, demo-video, public showcase, client review portal)
  app.use("/api/v1", publicApiRouter);

  // Auth routes
  app.use("/api/v1/auth", authRouter);

  // Authenticated Studio & Delivery routes
  app.use("/api/v1", studioRouter);
  app.use("/api/v1", deliveryRouter);

  // Platform Admin routes
  app.use("/api/v1/admin", adminRouter);

  // Error handler
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error("[API Error]", err);
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected server error occurred.",
      },
    });
  });

  return app;
}

async function startServer() {
  ensureMediaDirs();
  const app = createApp();
  const server = createServer(app);

  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  startWorkersAndCron();

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
  server.on("error", (error) => {
    console.error("Server failed:", error.message);
    process.exit(1);
  });
  server.listen(port, "0.0.0.0", () => {
    console.info(`${APP_NAME} · ${CREDIT.line} (${CREDIT.url}) · Listening on port ${port}`);
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startServer().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
