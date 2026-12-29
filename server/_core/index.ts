import "dotenv/config";
process.env.NODE_ENV = process.env.NODE_ENV || "development";
import { createServer } from "http";
import path from "node:path";
import { subdomainRootPath } from "../../shared/site-origin";
import { createApiApp } from "./apiApp";
import { serveStatic, setupVite } from "./vite";

async function startServer() {
  const app = createApiApp();
  const server = createServer(app);

  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    app.get(["/experiences", "/experiences/*"], (_req, res) => res.redirect(301, "/bucket-list/"));
    const pageFiles: Record<string, string> = {
      "/": "home",
      "/blog": "blog",
      "/ideologies": "ideologies",
      "/bucket-list": "bucket-list",
      "/google-refer": "google-refer",
      "/ask": "ask",
      "/knowme": "knowme",
      "/ide": "ide",
    };
    app.get(Object.keys(pageFiles), (req, res, next) => {
      const rootPath = subdomainRootPath(req.hostname, req.path, new URL(req.originalUrl, "http://localhost").search);
      const page = pageFiles[rootPath ? rootPath.slice(0, -1) : req.path];
      const file = page && path.resolve(process.cwd(), "dist", "prerender", `${page}.html`);
      if (!file) return next();
      res.set("Cache-Control", "public, max-age=0, must-revalidate").sendFile(file, error => { if (error) next(error); });
    });
    serveStatic(app, { fallbackToIndex: false });
    app.use("*", (req, res, next) => {
      if (req.path.startsWith("/api/")) return res.set("Cache-Control", "no-store").status(404).json({ error: "Not found" });
      const notFoundFile = path.resolve(process.cwd(), "dist", "prerender", "404.html");
      res.status(404).set("Cache-Control", "public, max-age=0, must-revalidate").sendFile(notFoundFile, error => { if (error) next(error); });
    });
  }

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
  server.on("error", error => { console.error("Server failed:", error.message); process.exit(1); });
  server.listen(port, process.env.HOST || "0.0.0.0", () => console.log(`Server listening on port ${port}`));
}

startServer().catch(error => { console.error(error); process.exit(1); });
