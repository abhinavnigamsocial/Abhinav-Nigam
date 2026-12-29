import { mkdir, readdir, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import lighthouse from "lighthouse";
import desktop from "lighthouse/core/config/desktop-config.js";

const [base = "http://localhost:3100", output = "test-results/lighthouse", ...selection] = process.argv.slice(2);
const routes = selection.length ? selection : (await readdir("dist/public", { recursive: true }))
  .filter(file => /(^|[\\/])index\.html$/.test(file))
  .map(file => "/" + file.replaceAll("\\", "/").replace(/index\.html$/, "")).sort();
const releaseRoutes = new Set(["/", "/ask/", "/blog/", "/google-refer/", "/ideologies/", "/knowme/"]);
const metrics = ["first-contentful-paint", "largest-contentful-paint", "speed-index", "total-blocking-time", "cumulative-layout-shift"];
const devices = [["mobile", undefined], ["desktop", desktop]];
const batches = [routes.filter(route => releaseRoutes.has(route)), routes.filter(route => !releaseRoutes.has(route))];
const audits = batches.flatMap(batch => devices.flatMap(([device, options]) => batch.map(route => ({ device, options, route }))));

const socket = createServer();
await new Promise((resolve, reject) => socket.once("error", reject).listen(0, "127.0.0.1", resolve));
const { port } = socket.address();
await new Promise((resolve, reject) => socket.close(error => error ? reject(error) : resolve()));

await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" }),
  args: [`--remote-debugging-port=${port}`],
});
const rows = [];
try {
  for (const { device, options, route } of audits) {
      try {
        const { lhr } = await lighthouse(new URL(route, base).href, { port, logLevel: "error" }, options);
        if (lhr.runtimeError) throw new Error(lhr.runtimeError.message);
        const scores = Object.fromEntries(Object.entries(lhr.categories).map(([name, value]) => [name, Math.round(value.score * 100)]));
        rows.push({ device, route, scores, metrics: Object.fromEntries(metrics.map(key => [key, lhr.audits[key]?.numericValue])) });
        if (!route.startsWith("/bucket-list/") || route === "/bucket-list/") {
          const name = route === "/" ? "home" : route.replace(/^\/|\/$/g, "").replaceAll("/", "-");
          await writeFile(join(output, `${device}-${name}.json`), JSON.stringify(lhr));
        }
        console.log(device, route, JSON.stringify(scores));
      } catch (error) {
        rows.push({ device, route, error: error instanceof Error ? error.message : String(error) });
        console.error(device, route, rows.at(-1).error);
      }
      await writeFile(join(output, "summary.json"), JSON.stringify(rows, null, 2) + "\n");
  }
} finally {
  await browser.close();
}

const belowTarget = rows.filter(row => row.error || (releaseRoutes.has(row.route) && row.scores.performance < 99));
console.log(`${rows.length} audits. ${belowTarget.length} release audits below target or failed.`);
if (belowTarget.length) process.exitCode = 1;
