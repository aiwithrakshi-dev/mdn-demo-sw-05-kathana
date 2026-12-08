/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const CLIENT_SRC = path.join(ROOT, "client/src");

function walk(dir: string, files: string[] = []): string[] {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "styles" || entry.name === "ui") continue;
      walk(full, files);
    } else if (entry.name.endsWith(".tsx") || entry.name.endsWith(".ts")) {
      files.push(full);
    }
  }
  return files;
}

const FORBIDDEN_PATTERNS: Array<{ name: string; regex: RegExp; skipFiles?: RegExp }> = [
  { name: "Hardcoded hex colour literal in TSX/CSS class", regex: /(bg|text|border)-\[#[0-9a-fA-F]{3,8}\]/ },
  { name: "Tailwind purple colour utility", regex: /\b(bg|text|border|from|to|via)-(purple|violet|fuchsia)-\d+\b/ },
  { name: "Glassmorphism backdrop-blur surface", regex: /\bbackdrop-blur-(md|lg|xl|2xl)\b/ },
];

let warnings = 0;
let errors = 0;

for (const file of walk(CLIENT_SRC)) {
  const rel = path.relative(ROOT, file);
  // Allow colour literals inside design-system showcase & 3D canvas definitions
  if (rel.includes("DesignSystem") || rel.includes("ReelWall3D") || rel.includes("BrandKit")) continue;
  const content = fs.readFileSync(file, "utf8");
  for (const rule of FORBIDDEN_PATTERNS) {
    if (rule.regex.test(content)) {
      console.error(`[lint:design] ${rule.name} in ${rel}`);
      errors++;
    }
  }
}

if (errors > 0) {
  console.error(`\n[lint:design] FAILED with ${errors} violation(s).`);
  process.exit(1);
}

console.log(`[lint:design] PASSED (${warnings} warnings). All scanned UI files conform to Kathana design tokens.`);
