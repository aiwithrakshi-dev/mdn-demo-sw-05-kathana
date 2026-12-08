/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import { execFile } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { chromium } from "playwright-core";
import { CREDIT, type AspectRatio, type LanguageCode } from "../shared/credits";
import { LANGUAGE_PACKS } from "../shared/languages";

const execFileAsync = promisify(execFile);

export const MEDIA_ROOT = path.resolve(process.cwd(), "data/media");
export const RENDERS_DIR = path.join(MEDIA_ROOT, "renders");
export const AUDIO_DIR = path.join(MEDIA_ROOT, "audio");
export const EXPORTS_DIR = path.join(MEDIA_ROOT, "exports");

export function ensureMediaDirs() {
  for (const dir of [MEDIA_ROOT, RENDERS_DIR, AUDIO_DIR, EXPORTS_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export interface RenderInput {
  renderId: number;
  variantCode: string;
  brandName: string;
  brandPrimaryColor: string;
  productTitle: string;
  priceText: string;
  language: LanguageCode;
  aspectRatio: AspectRatio;
  templateName: string;
  presenterName: string;
  presenterColor: string;
  scenes: Array<{ label: string; text: string; durationS: number }>;
  cta: string;
  disclosureText: string;
  aiLabelRequired: boolean;
  watermarkOn: boolean;
  onProgress?: (framesDone: number, framesTotal: number) => Promise<void> | void;
}

export interface RenderOutput {
  mp4Path: string;
  thumbnailPath: string;
  captionsPath: string;
  durationMs: number;
  checksum: string;
}

const DIMENSIONS: Record<AspectRatio, { width: number; height: number }> = {
  "9:16": { width: 720, height: 1280 },
  "4:5": { width: 720, height: 900 },
  "1:1": { width: 720, height: 720 },
};

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildSceneHtml(input: RenderInput, sceneIndex: number): string {
  const { width, height } = DIMENSIONS[input.aspectRatio];
  const scene = input.scenes[sceneIndex];
  const pack = LANGUAGE_PACKS[input.language];
  const isVertical = input.aspectRatio === "9:16";
  const topSafe = isVertical ? 140 : 48;
  const bottomSafe = isVertical ? 220 : 72;

  return `<!doctype html>
<html lang="${input.language}">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: ${width}px;
      height: ${height}px;
      background: #0E1014;
      color: #EEF0F3;
      font-family: "Manrope", "Noto Sans", system-ui, sans-serif;
      overflow: hidden;
      position: relative;
    }
    .canvas {
      width: 100%;
      height: 100%;
      padding: ${topSafe}px 44px ${bottomSafe}px 44px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      border: 2px solid #2B303B;
    }
    .top-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .brand-pill {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      background: #161920;
      border: 1px solid #2B303B;
      padding: 8px 16px;
      border-radius: 999px;
      font-size: 16px;
      font-weight: 700;
      color: #EEF0F3;
    }
    .brand-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: ${input.brandPrimaryColor || "#FF8A3D"};
    }
    .ai-badge {
      background: #1E222B;
      border: 1px solid #2B303B;
      color: #A3A9B4;
      font-size: 13px;
      font-weight: 600;
      padding: 6px 12px;
      border-radius: 6px;
    }
    .stage {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      gap: 24px;
      padding: 20px 0;
    }
    .product-card {
      width: 100%;
      background: #161920;
      border: 1px solid #2B303B;
      border-radius: 20px;
      padding: 28px;
      display: flex;
      align-items: center;
      gap: 22px;
    }
    .presenter-avatar {
      width: 88px;
      height: 88px;
      border-radius: 20px;
      background: ${input.presenterColor || "#FF8A3D"};
      color: #0E1014;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 32px;
      font-weight: 800;
      flex-shrink: 0;
    }
    .product-meta { flex: 1; }
    .product-title { font-size: 20px; font-weight: 700; line-height: 1.3; margin-bottom: 6px; }
    .product-price { font-family: monospace; font-size: 22px; font-weight: 700; color: #FF8A3D; }
    .caption-box {
      width: 100%;
      background: #161920;
      border-left: 4px solid #FF8A3D;
      border-radius: 12px;
      padding: 24px 26px;
      font-family: ${pack.captionFont}, "Noto Sans Devanagari", "Noto Sans Kannada", "Noto Sans Tamil", "Noto Sans Telugu", sans-serif;
      font-size: ${isVertical ? 32 : 26}px;
      font-weight: 700;
      line-height: 1.35;
      color: #EEF0F3;
    }
    .scene-tag {
      font-family: monospace;
      font-size: 13px;
      color: #FF8A3D;
      margin-bottom: 8px;
      letter-spacing: 0.04em;
    }
    .footer {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .cta-bar {
      background: #FF8A3D;
      color: #1A0B02;
      font-size: 20px;
      font-weight: 700;
      text-align: center;
      padding: 14px 20px;
      border-radius: 12px;
    }
    .legal-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 13px;
      color: #A3A9B4;
    }
    .watermark {
      font-family: monospace;
      font-size: 13px;
      color: rgba(238, 240, 243, 0.42);
    }
  </style>
</head>
<body>
  <div class="canvas">
    <div class="top-bar">
      <div class="brand-pill">
        <span class="brand-dot"></span>
        <span>${escapeHtml(input.brandName)}</span>
      </div>
      ${input.aiLabelRequired ? `<div class="ai-badge">${escapeHtml(pack.aiLabel)}</div>` : ""}
    </div>

    <div class="stage">
      <div class="product-card">
        <div class="presenter-avatar">${escapeHtml(input.presenterName.slice(0, 2).toUpperCase())}</div>
        <div class="product-meta">
          <div class="product-title">${escapeHtml(input.productTitle)}</div>
          <div class="product-price">${escapeHtml(input.priceText)}</div>
        </div>
      </div>

      <div class="caption-box">
        <div class="scene-tag">${escapeHtml(input.variantCode)} · SCENE ${sceneIndex + 1}/${input.scenes.length} · ${escapeHtml(scene.label.toUpperCase())}</div>
        <div>${escapeHtml(scene.text)}</div>
      </div>
    </div>

    <div class="footer">
      <div class="cta-bar">${escapeHtml(input.cta)}</div>
      <div class="legal-row">
        <span>${escapeHtml(input.disclosureText)}</span>
        ${input.watermarkOn ? `<span class="watermark">${CREDIT.watermark}</span>` : `<span></span>`}
      </div>
    </div>
  </div>
</body>
</html>`;
}

function buildWebVtt(scenes: Array<{ text: string; durationS: number }>): string {
  const lines = ["WEBVTT", ""];
  let cursor = 0;
  const fmt = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.round((sec - Math.floor(sec)) * 1000);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(ms).padStart(3, "0")}`;
  };
  scenes.forEach((sc, idx) => {
    const start = cursor;
    const end = cursor + Math.max(2, sc.durationS);
    lines.push(`${idx + 1}`);
    lines.push(`${fmt(start)} --> ${fmt(end)}`);
    lines.push(sc.text);
    lines.push("");
    cursor = end;
  });
  return lines.join("\n");
}

export async function synthesizeLocalTts(text: string, language: LanguageCode, outWav: string): Promise<boolean> {
  const voice = LANGUAGE_PACKS[language]?.espeakVoice || "en-in";
  try {
    await execFileAsync("espeak-ng", ["-v", voice, "-s", "145", "-w", outWav, text], { timeout: 15000 });
    return fs.existsSync(outWav) && fs.statSync(outWav).size > 200;
  } catch {
    return false;
  }
}

export async function renderAdVideo(input: RenderInput): Promise<RenderOutput> {
  ensureMediaDirs();
  const { width, height } = DIMENSIONS[input.aspectRatio];
  const baseName = `render_${input.renderId}_${input.variantCode}_${input.aspectRatio.replace(":", "x")}`;
  const workDir = path.join(RENDERS_DIR, `tmp_${baseName}_${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });

  const totalDurationS = input.scenes.reduce((acc, s) => acc + Math.max(2, s.durationS), 0);
  const framesTotal = totalDurationS * 30;
  const mp4Path = path.join(RENDERS_DIR, `${baseName}.mp4`);
  const thumbnailPath = path.join(RENDERS_DIR, `${baseName}.png`);
  const captionsPath = path.join(RENDERS_DIR, `${baseName}.vtt`);

  try {
    // 1. Render each scene to PNG via headless Chromium so all 5 Indic scripts shape natively
    const browser = await chromium.launch({
      executablePath: "/usr/bin/chromium",
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    });
    const page = await browser.newPage({ viewport: { width, height } });

    const sceneImages: Array<{ imgPath: string; durationS: number }> = [];
    for (let i = 0; i < input.scenes.length; i++) {
      const html = buildSceneHtml(input, i);
      await page.setContent(html, { waitUntil: "load" });
      const imgPath = path.join(workDir, `scene_${i}.png`);
      await page.screenshot({ path: imgPath, type: "png" });
      sceneImages.push({ imgPath, durationS: Math.max(2, input.scenes[i].durationS) });
      if (i === 0) {
        fs.copyFileSync(imgPath, thumbnailPath);
      }
      if (input.onProgress) {
        await input.onProgress(Math.round(((i + 1) / (input.scenes.length + 2)) * framesTotal), framesTotal);
      }
    }
    await browser.close();

    // 2. Synthesize local TTS audio with espeak-ng
    const fullNarration = input.scenes.map((s) => s.text).join(". ");
    const rawWav = path.join(workDir, "tts.wav");
    const hasTts = await synthesizeLocalTts(fullNarration, input.language, rawWav);

    // 3. Write ffmpeg concat file for scene images
    const concatListPath = path.join(workDir, "scenes.txt");
    const concatLines: string[] = [];
    for (const sc of sceneImages) {
      concatLines.push(`file '${sc.imgPath}'`);
      concatLines.push(`duration ${sc.durationS}`);
    }
    concatLines.push(`file '${sceneImages[sceneImages.length - 1].imgPath}'`);
    fs.writeFileSync(concatListPath, concatLines.join("\n"));

    // 4. Mix video + TTS + subtle ambient pad into H.264 MP4 (+faststart)
    const ffmpegArgs: string[] = [
      "-y",
      "-f", "concat",
      "-safe", "0",
      "-i", concatListPath,
    ];

    if (hasTts) {
      ffmpegArgs.push(
        "-i", rawWav,
        "-f", "lavfi",
        "-i", `sine=frequency=220:duration=${totalDurationS}`,
        "-filter_complex",
        `[1:a]apad=whole_dur=${totalDurationS}[vo];[2:a]volume=0.025[bed];[vo][bed]amix=inputs=2:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11[aout]`,
        "-map", "0:v:0",
        "-map", "[aout]"
      );
    } else {
      ffmpegArgs.push(
        "-f", "lavfi",
        "-i", `sine=frequency=220:duration=${totalDurationS}`,
        "-filter_complex", "[1:a]volume=0.03[aout]",
        "-map", "0:v:0",
        "-map", "[aout]"
      );
    }

    ffmpegArgs.push(
      "-c:v", "libx264",
      "-preset", "veryfast",
      "-crf", "23",
      "-pix_fmt", "yuv420p",
      "-r", "30",
      "-t", String(totalDurationS),
      "-c:a", "aac",
      "-b:a", "128k",
      "-movflags", "+faststart",
      "-metadata", `title=${input.variantCode} - ${input.brandName}`,
      "-metadata", `artist=${CREDIT.name}`,
      "-metadata", `comment=${CREDIT.line}, ${CREDIT.url} | DigitalSourceType: trainedAlgorithmicMedia`,
      mp4Path
    );

    await execFileAsync("ffmpeg", ffmpegArgs, { timeout: 90000 });

    if (input.onProgress) {
      await input.onProgress(framesTotal, framesTotal);
    }

    // 5. Write WebVTT captions
    fs.writeFileSync(captionsPath, buildWebVtt(input.scenes), "utf8");

    const checksum = crypto.createHash("sha256").update(fs.readFileSync(mp4Path)).digest("hex").slice(0, 16);

    return {
      mp4Path,
      thumbnailPath,
      captionsPath,
      durationMs: totalDurationS * 1000,
      checksum,
    };
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}
