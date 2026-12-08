/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL || "http://127.0.0.1:3000";
const RAW_DIR = path.resolve(process.cwd(), "demo-video/raw");
fs.mkdirSync(RAW_DIR, { recursive: true });

async function main() {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: { dir: RAW_DIR, size: { width: 1920, height: 1080 } },
  });

  const page = await context.newPage();

  // Chapter 1: Sign in & Dashboard
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  await page.click('button[type="submit"]');
  await page.waitForURL("**/app", { timeout: 15000 });
  await page.waitForSelector('h1:has-text("Studio")', { timeout: 10000 });
  await page.waitForTimeout(4500);

  // Chapter 2: Products & Sourced Facts
  await page.goto(`${BASE}/app/products`, { waitUntil: "networkidle" });
  await page.waitForTimeout(3000);
  await page.locator('a[href^="/app/products/"]').first().click();
  await page.waitForURL("**/app/products/*");
  await page.waitForTimeout(5500);

  // Chapter 3: Script Studio (5 Languages) & Claims Guard
  await page.goto(`${BASE}/app/scripts`, { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  await page.getByRole("button", { name: "Kannada" }).click();
  await page.waitForTimeout(3000);
  await page.locator('a[href^="/app/scripts/"]').first().click();
  await page.waitForURL("**/app/scripts/*");
  await page.waitForTimeout(5500);

  // Chapter 4: Timeline Editor & Safe Zones
  await page.getByRole("button", { name: /Open in Timeline Editor/i }).click();
  await page.waitForURL("**/app/editor/*", { timeout: 15000 });
  await page.waitForTimeout(4000);
  await page.getByRole("button", { name: "4:5" }).click();
  await page.waitForTimeout(2000);
  await page.getByRole("button", { name: "9:16" }).click();
  await page.waitForTimeout(3500);

  // Chapter 5: Render Queue & Client Review
  await page.goto(`${BASE}/app/renders`, { waitUntil: "networkidle" });
  await page.waitForTimeout(4500);
  await page.goto(`${BASE}/review/kesari-review-demo-2026`, { waitUntil: "networkidle" });
  await page.waitForTimeout(5500);

  // Chapter 6: Results & Hook Learning Board
  await page.goto(`${BASE}/app/results`, { waitUntil: "networkidle" });
  await page.waitForTimeout(8000);

  const videoPath = await page.video()?.path();
  await context.close();
  await browser.close();

  if (videoPath && fs.existsSync(videoPath)) {
    const dest = path.join(RAW_DIR, "capture.webm");
    fs.copyFileSync(videoPath, dest);
    console.log("Recorded raw screen capture:", dest);
  } else {
    throw new Error("Playwright did not produce a recorded video file.");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
