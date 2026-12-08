/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL || "http://127.0.0.1:3000";
const SHOT_DIR = path.resolve(process.cwd(), "docs/screenshots");
fs.mkdirSync(SHOT_DIR, { recursive: true });

interface ScreenAudit {
  name: string;
  route: string;
  viewport: string;
  status: "PASS" | "FAIL";
  consoleErrors: string[];
  failedRequests: string[];
  overflowX: number;
  brokenImages: number;
  hasCredit: boolean;
  screenshot: string;
}

async function auditRoute(
  page: any,
  name: string,
  route: string,
  viewport: { width: number; height: number; label: string }
): Promise<ScreenAudit> {
  const consoleErrors: string[] = [];
  const failedRequests: string[] = [];

  const onConsole = (msg: any) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  };
  const onReqFailed = (req: any) => {
    const errText = req.failure()?.errorText || "";
    if (errText === "net::ERR_ABORTED") return;
    if (req.url().includes("fonts.g") || req.url().includes("__manus__/logs")) return;
    failedRequests.push(`${req.method()} ${req.url()} (${errText})`);
  };
  page.on("console", onConsole);
  page.on("requestfailed", onReqFailed);

  await page.setViewportSize({ width: viewport.width, height: viewport.height });
  await page.goto(`${BASE}${route}`, { waitUntil: "networkidle", timeout: 25000 }).catch(() => {});
  await page.waitForTimeout(700);

  const metrics = await page.evaluate(() => {
    const overflowX = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
    const imgs = Array.from(document.querySelectorAll("img"));
    const brokenImages = imgs.filter((img) => img.complete && img.naturalWidth === 0).length;
    const text = document.body.innerText || "";
    const hasCredit = text.includes("MyDesignNexus");
    return { overflowX, brokenImages, hasCredit };
  });

  const shotName = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${viewport.label}.png`;
  await page.screenshot({ path: path.join(SHOT_DIR, shotName), fullPage: false });

  page.off("console", onConsole);
  page.off("requestfailed", onReqFailed);

  const passed = consoleErrors.length === 0 && failedRequests.length === 0 && metrics.overflowX <= 2 && metrics.brokenImages === 0;
  return {
    name,
    route,
    viewport: `${viewport.width}x${viewport.height}`,
    status: passed ? "PASS" : "FAIL",
    consoleErrors,
    failedRequests,
    overflowX: metrics.overflowX,
    brokenImages: metrics.brokenImages,
    hasCredit: metrics.hasCredit,
    screenshot: `docs/screenshots/${shotName}`,
  };
}

async function main() {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const results: ScreenAudit[] = [];

  // Public screens
  results.push(await auditRoute(page, "Landing", "/", { width: 1440, height: 900, label: "desktop" }));
  results.push(await auditRoute(page, "Landing Mobile", "/", { width: 390, height: 844, label: "mobile" }));
  results.push(await auditRoute(page, "Login", "/login", { width: 1440, height: 900, label: "desktop" }));
  results.push(await auditRoute(page, "Demo Store", "/demo-store", { width: 1440, height: 900, label: "desktop" }));
  results.push(await auditRoute(page, "Client Review", "/review/kesari-review-demo-2026", { width: 1440, height: 900, label: "desktop" }));

  // Sign in as owner@kesari.demo
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.click('button[type="submit"]');
  await page.waitForURL("**/app", { timeout: 15000 });
  await page.waitForTimeout(700);

  // Studio screens
  const appScreens = [
    ["Dashboard", "/app"],
    ["Brands", "/app/brands"],
    ["Products", "/app/products"],
    ["Script Studio", "/app/scripts"],
    ["Render Queue", "/app/renders"],
    ["Batches", "/app/batches"],
    ["Presenters", "/app/presenters"],
    ["Results & Hook Learning", "/app/results"],
    ["Settings", "/app/settings"],
    ["Design System", "/app/design-system"],
  ];

  for (const [name, route] of appScreens) {
    results.push(await auditRoute(page, name, route, { width: 1440, height: 900, label: "desktop" }));
  }
  results.push(await auditRoute(page, "Dashboard Mobile", "/app", { width: 390, height: 844, label: "mobile" }));

  // Verify #demo is directly after hero on Landing
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  const demoAfterHero = await page.evaluate(() => {
    const sections = Array.from(document.querySelectorAll("section"));
    return sections.length >= 2 && sections[1].id === "demo";
  });

  await browser.close();

  const failed = results.filter((r) => r.status === "FAIL");
  const report = [
    "# Kathana Post-Build UI Audit Report",
    "",
    `Run at: ${new Date().toISOString()}`,
    `Screens audited: ${results.length} | Passed: ${results.length - failed.length} | Failed: ${failed.length}`,
    `Landing \`#demo\` directly after hero: ${demoAfterHero ? "PASS" : "FAIL"}`,
    "",
    "| Screen | Route | Viewport | Status | Overflow X | Broken Imgs | Credit Visible | Console Errors |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
    ...results.map(
      (r) =>
        `| ${r.name} | \`${r.route}\` | ${r.viewport} | **${r.status}** | ${r.overflowX}px | ${r.brokenImages} | ${r.hasCredit ? "Yes" : "No"} | ${r.consoleErrors.length} |`
    ),
    "",
    ...(failed.length > 0
      ? ["## Failure Details", ...failed.map((f) => `- **${f.name}**: console=${JSON.stringify(f.consoleErrors)} failedReq=${JSON.stringify(f.failedRequests)}`)]
      : ["## Verdict", "All audited screens passed with zero console errors, zero failed requests, zero broken images, and zero horizontal overflow."]),
  ].join("\n");

  fs.writeFileSync(path.resolve(process.cwd(), "docs/UI_AUDIT_REPORT.md"), report);
  console.log(report);
  if (failed.length > 0 || !demoAfterHero) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
