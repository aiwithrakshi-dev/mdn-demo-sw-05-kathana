/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import fs from "node:fs";
import path from "node:path";
import { CREDIT } from "../shared/credits";

const ROOT = process.cwd();
const SCAN_DIRS = ["client/src", "server/src", "shared", "render", "demo-video", "scripts", "docs"];
const EXTENSIONS = new Set([".ts", ".tsx", ".js", ".css", ".html", ".md"]);
const IGNORE_DIRS = new Set(["node_modules", "dist", ".git", "ui"]); // shadcn starter ui primitives exempted only if unmodified; we'll check our own

function walk(dir: string, files: string[] = []): string[] {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules" || entry.name === "dist") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (full.endsWith(path.join("client", "src", "components", "ui"))) continue;
      walk(full, files);
    } else if (EXTENSIONS.has(path.extname(entry.name))) {
      files.push(full);
    }
  }
  return files;
}

let errors = 0;

// 1. Check source file headers
for (const dir of SCAN_DIRS) {
  const files = walk(path.join(ROOT, dir));
  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    const head = content.slice(0, 400);
    if (!head.includes(CREDIT.name) || !head.includes(CREDIT.watermark)) {
      console.error(`[check:credits] Missing credit header in ${path.relative(ROOT, file)}`);
      errors++;
    }
  }
}

// 2. Check package.json author
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
if (!String(pkg.author || "").includes(CREDIT.name)) {
  console.error(`[check:credits] package.json missing author ${CREDIT.name}`);
  errors++;
}

// 3. Check NOTICE and humans.txt
for (const requiredFile of ["NOTICE", "client/public/humans.txt", "client/index.html"]) {
  const full = path.join(ROOT, requiredFile);
  if (!fs.existsSync(full)) {
    console.error(`[check:credits] Missing required file: ${requiredFile}`);
    errors++;
    continue;
  }
  const text = fs.readFileSync(full, "utf8");
  if (!text.includes(CREDIT.name)) {
    console.error(`[check:credits] ${requiredFile} missing ${CREDIT.name}`);
    errors++;
  }
}

// 4. Check built bundles if dist/ exists
const distPublic = path.join(ROOT, "dist/public/assets");
if (fs.existsSync(distPublic)) {
  for (const file of fs.readdirSync(distPublic)) {
    if (file.endsWith(".js")) {
      const content = fs.readFileSync(path.join(distPublic, file), "utf8");
      if (!content.slice(0, 300).includes(CREDIT.watermark)) {
        console.error(`[check:credits] Built JS chunk missing banner: ${file}`);
        errors++;
      }
    }
  }
}

if (errors > 0) {
  console.error(`\n[check:credits] FAILED with ${errors} issue(s).`);
  process.exit(1);
}

console.log(`[check:credits] PASSED — all checked source files, metadata, and bundles carry ${CREDIT.name} (${CREDIT.watermark}).`);
