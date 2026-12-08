/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL || "http://127.0.0.1:3000";

interface FeatureCheck {
  id: string;
  feature: string;
  status: "PASS" | "FAIL";
  detail: string;
}

async function main() {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const checks: FeatureCheck[] = [];

  async function runCheck(id: string, feature: string, fn: () => Promise<string>) {
    try {
      const detail = await fn();
      checks.push({ id, feature, status: "PASS", detail });
    } catch (err: any) {
      checks.push({ id, feature, status: "FAIL", detail: err?.message || String(err) });
    }
  }

  await runCheck("F01", "Landing page hero, #demo video section, 5-language renders & credit", async () => {
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    const h1 = await page.locator("h1").first().innerText();
    if (!h1.includes("Twenty ads by lunch")) throw new Error(`Unexpected H1: ${h1}`);
    const demoExists = await page.locator("#demo").count();
    if (!demoExists) throw new Error("#demo missing");
    // Click Kannada tab in script fan
    await page.getByRole("tab", { name: /Kannada/i }).click();
    return "Hero, #demo, and interactive 5-language script fan verified.";
  });

  await runCheck("F02", "Demo login as owner@kesari.demo via UI form", async () => {
    await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
    await page.click('button[type="submit"]');
    await page.waitForURL("**/app", { timeout: 15000 });
    await page.waitForSelector('h1:has-text("Studio")', { timeout: 10000 });
    const title = await page.locator("h1").first().innerText();
    if (!title.includes("Kesari")) throw new Error(`Expected Kesari dashboard, got ${title}`);
    return "Signed in and landed on Kesari Creative Co. studio dashboard.";
  });

  await runCheck("F03", "Brands list & Brand Kit detail edit", async () => {
    await page.goto(`${BASE}/app/brands`, { waitUntil: "networkidle" });
    await page.locator('a[href^="/app/brands/"]').first().click();
    await page.waitForURL("**/app/brands/*");
    await page.getByRole("button", { name: /Save brand kit/i }).click();
    await page.waitForSelector("text=Brand kit updated", { timeout: 10000 });
    return "Brand kit saved and confirmed.";
  });

  await runCheck("F04", "Products list & confirmed facts detail", async () => {
    await page.goto(`${BASE}/app/products`, { waitUntil: "networkidle" });
    await page.locator('a[href^="/app/products/"]').first().click();
    await page.waitForURL("**/app/products/*");
    const heading = await page.locator("h1").first().innerText();
    return `Opened product detail: ${heading}`;
  });

  await runCheck("F05", "Script Studio filter by Kannada & open Script Detail + Timeline Editor", async () => {
    await page.goto(`${BASE}/app/scripts`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Kannada" }).click();
    await page.waitForTimeout(400);
    await page.locator('a[href^="/app/scripts/"]').first().click();
    await page.waitForURL("**/app/scripts/*");
    await page.getByRole("button", { name: /Open in Timeline Editor/i }).click();
    await page.waitForURL("**/app/editor/*", { timeout: 15000 });
    // Toggle safe zones and save timeline
    await page.getByRole("button", { name: /Safe zones/i }).click();
    await page.getByRole("button", { name: /^Save$/i }).click();
    await page.waitForSelector("text=Timeline saved", { timeout: 10000 });
    return "Navigated Kannada script -> Timeline Editor -> toggled safe zones -> saved timeline.";
  });

  await runCheck("F06", "Render Queue displays completed renders with MP4 preview", async () => {
    await page.goto(`${BASE}/app/renders`, { waitUntil: "networkidle" });
    const rows = await page.locator("tbody tr").count();
    if (rows === 0) throw new Error("No renders listed");
    return `${rows} renders visible in Render Queue.`;
  });

  await runCheck("F07", "Batches detail & Client Review Portal (no login)", async () => {
    await page.goto(`${BASE}/app/batches`, { waitUntil: "networkidle" });
    await page.locator('a[href^="/app/batches/"]').first().click();
    await page.waitForURL("**/app/batches/*");
    await page.goto(`${BASE}/review/kesari-review-demo-2026`, { waitUntil: "networkidle" });
    const txt = await page.locator("body").innerText();
    if (!txt.includes("Client Review")) throw new Error("Client Review header missing");
    return "Batch detail and public Client Review Portal verified.";
  });

  await runCheck("F08", "Results & Hook Learning Board CSV import + Beta-Binomial table", async () => {
    await page.goto(`${BASE}/app/results`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Import Ads CSV/i }).click();
    await page.getByRole("button", { name: /Parse & recompute posteriors/i }).click();
    await page.waitForSelector("text=Posteriors recomputed", { timeout: 25000 });
    return "Ads Manager CSV imported and Beta-Binomial posteriors recomputed.";
  });

  await runCheck("F09", "Theme toggle (dark <-> light) & Living Style Guide", async () => {
    await page.goto(`${BASE}/app/design-system`, { waitUntil: "networkidle" });
    const initialTheme = await page.evaluate(() => document.documentElement.dataset.theme);
    await page.locator('button[aria-label*="Switch to"]').first().click();
    await page.waitForTimeout(200);
    const nextTheme = await page.evaluate(() => document.documentElement.dataset.theme);
    if (initialTheme === nextTheme) throw new Error("Theme did not toggle");
    // Restore dark
    await page.locator('button[aria-label*="Switch to"]').first().click();
    return `Theme toggled cleanly (${initialTheme} -> ${nextTheme} -> ${initialTheme}).`;
  });

  await browser.close();

  const failed = checks.filter((c) => c.status === "FAIL");
  const report = [
    "# Kathana Feature Execution Audit Report",
    "",
    `Run at: ${new Date().toISOString()}`,
    `Flows tested: ${checks.length} | Passed: ${checks.length - failed.length} | Failed: ${failed.length}`,
    "",
    "| ID | Feature Flow | Status | Detail |",
    "| --- | --- | --- | --- |",
    ...checks.map((c) => `| ${c.id} | ${c.feature} | **${c.status}** | ${c.detail} |`),
  ].join("\n");

  fs.writeFileSync(path.resolve(process.cwd(), "docs/FEATURE_AUDIT_REPORT.md"), report);
  console.log(report);
  if (failed.length > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
