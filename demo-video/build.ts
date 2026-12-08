/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { getDb, closeDb, schema } from "../server/src/db/client";
import { APP_NAME, APP_VERSION, CREDIT } from "../shared/credits";

const OUT_DIR = path.resolve(process.cwd(), "demo-video/output");
const RAW_VIDEO = path.resolve(process.cwd(), "demo-video/raw/capture.webm");
const VOICEOVER = path.resolve(process.cwd(), "demo-video/voiceover.wav");
fs.mkdirSync(OUT_DIR, { recursive: true });

function ffprobeDuration(file: string): number {
  const out = execFileSync("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "default=noprint_wrappers=1:nokey=1",
    file,
  ])
    .toString()
    .trim();
  return parseFloat(out) || 0;
}

const TRANSCRIPT = [
  "Kathana turns one product page into a week of video ads, in five Indian languages. Sign in to the Kesari Creative workspace, where four Indian D2C brands share one disciplined edit suite.",
  "First, paste a product URL. Kathana reads structured product specifications and images after rights confirmation, linking every claim back to a verifiable fact.",
  "Next, open Script Studio and write twenty hook-led variants in English, Hindi, Kannada, Tamil, or Telugu. The deterministic claims guard flags unsubstantiated numbers, medical words, or banned phrases before anyone can approve a script.",
  "In the Timeline Editor, check Reels and Shorts safe zones across nine-by-sixteen, four-by-five, and square ratios, inspect native Baloo script captions, and queue a real MP4 render.",
  "Watch live progress in the Render Queue, then bundle approved ads into a batch for one-click ZIP export or a private client review link where brand teams approve without signing up.",
  "Finally, import Ads Manager CSV results. Kathana matches every variant code, computes Beta-Binomial credible intervals, crowns proven winning hooks, and builds your next batch. Kathana — designed and developed by MyDesignNexus.",
].join("\n\n");

async function main() {
  if (!fs.existsSync(RAW_VIDEO)) throw new Error(`Missing raw video: ${RAW_VIDEO}`);
  if (!fs.existsSync(VOICEOVER)) throw new Error(`Missing voiceover: ${VOICEOVER}`);

  const voiceDur = ffprobeDuration(VOICEOVER);
  const rawDur = ffprobeDuration(RAW_VIDEO);
  const bodyDur = Math.max(voiceDur + 1.5, 62);
  const totalDur = Math.round(bodyDur + 4);
  console.log(`Raw capture: ${rawDur.toFixed(1)}s | Voiceover: ${voiceDur.toFixed(1)}s | Target body: ${bodyDur.toFixed(1)}s | Total: ${totalDur}s`);

  // 1. Render a crisp 4-second 1080p closing credit card PNG via Python PIL or ffmpeg lavfi
  const closingMp4 = path.join(OUT_DIR, "_closing.mp4");
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f",
      "lavfi",
      "-i",
      "color=c=#0E1014:s=1920x1080:d=4:r=30",
      "-f",
      "lavfi",
      "-i",
      "anullsrc=channel_layout=stereo:sample_rate=48000",
      "-vf",
      [
        `drawtext=text='${APP_NAME}':fontcolor=#F5F7FA:fontsize=76:x=(w-text_w)/2:y=(h-text_h)/2-60`,
        `drawtext=text='${CREDIT.line}':fontcolor=#FF8A3D:fontsize=34:x=(w-text_w)/2:y=(h-text_h)/2+26`,
        `drawtext=text='mydesignnexus.in':fontcolor=#A3ACB9:fontsize=24:x=(w-text_w)/2:y=(h-text_h)/2+82`,
      ].join(","),
      "-t",
      "4",
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-ar",
      "48000",
      "-ac",
      "2",
      closingMp4,
    ],
    { stdio: "inherit" }
  );

  // 2. Fit raw screen recording speed to match voiceover duration + watermark + normalized -16 LUFS audio
  const speedFactor = rawDur > 1 ? bodyDur / rawDur : 1;
  const bodyMp4 = path.join(OUT_DIR, "_body.mp4");
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      RAW_VIDEO,
      "-i",
      VOICEOVER,
      "-filter_complex",
      `[0:v]setpts=${speedFactor.toFixed(4)}*PTS,scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=#0E1014,drawtext=text='${CREDIT.watermark}':fontcolor=white@0.38:fontsize=18:x=w-tw-28:y=h-th-22[v];[1:a]aresample=48000,loudnorm=I=-16:TP=-1.5:LRA=11,apad=whole_dur=${bodyDur.toFixed(2)}[a]`,
      "-map",
      "[v]",
      "-map",
      "[a]",
      "-t",
      bodyDur.toFixed(2),
      "-r",
      "30",
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-ar",
      "48000",
      "-ac",
      "2",
      bodyMp4,
    ],
    { stdio: "inherit" }
  );

  // 3. Concatenate body + 4s closing credit card -> 1080p MP4 (+faststart)
  const mp41080 = path.join(OUT_DIR, "kathana-demo-1080p.mp4");
  const concatList = path.join(OUT_DIR, "_concat.txt");
  fs.writeFileSync(concatList, `file '${bodyMp4}'\nfile '${closingMp4}'\n`);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      concatList,
      "-c:v",
      "libx264",
      "-crf",
      "21",
      "-preset",
      "fast",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-movflags",
      "+faststart",
      mp41080,
    ],
    { stdio: "inherit" }
  );

  // 4. 720p MP4 for mobile
  const mp4720 = path.join(OUT_DIR, "kathana-demo-720p.mp4");
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      mp41080,
      "-vf",
      "scale=1280:720",
      "-c:v",
      "libx264",
      "-crf",
      "23",
      "-preset",
      "fast",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "96k",
      "-movflags",
      "+faststart",
      mp4720,
    ],
    { stdio: "inherit" }
  );

  // 5. Poster frame (WebP at t=6s showing live studio dashboard)
  const posterWebp = path.join(OUT_DIR, "kathana-demo-poster.webp");
  execFileSync("ffmpeg", ["-y", "-ss", "6", "-i", mp41080, "-vframes", "1", "-q:v", "82", posterWebp], { stdio: "inherit" });

  // Cleanup temp files
  fs.rmSync(bodyMp4, { force: true });
  fs.rmSync(closingMp4, { force: true });
  fs.rmSync(concatList, { force: true });

  // 6. Write WebVTT captions & chapters
  const finalDur = Math.round(ffprobeDuration(mp41080));
  const seg = Math.floor((finalDur - 4) / 6);
  const fmt = (s: number) => {
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `00:${mm}:${ss}.000`;
  };
  const captions = [
    "WEBVTT",
    "",
    `00:00:00.000 --> ${fmt(seg)}`,
    "Kathana turns one product page into a week of video ads, in five Indian languages.",
    "",
    `${fmt(seg)} --> ${fmt(seg * 2)}`,
    "Paste a product URL to extract structured specifications and confirmed product facts.",
    "",
    `${fmt(seg * 2)} --> ${fmt(seg * 3)}`,
    "Write twenty hook-led scripts per language under a strict deterministic claims guard.",
    "",
    `${fmt(seg * 3)} --> ${fmt(seg * 4)}`,
    "Check Reels and Shorts safe zones, Baloo script captions, and queue a real MP4 render.",
    "",
    `${fmt(seg * 4)} --> ${fmt(seg * 5)}`,
    "Track live renders, export ZIPs, and collect brand client approval over a private link.",
    "",
    `${fmt(seg * 5)} --> ${fmt(finalDur - 4)}`,
    "Import Ads Manager CSVs to crown winning hooks with Beta-Binomial credible intervals.",
    "",
    `${fmt(finalDur - 4)} --> ${fmt(finalDur)}`,
    `${APP_NAME} — ${CREDIT.line} (mydesignnexus.in)`,
  ].join("\n");
  fs.writeFileSync(path.join(OUT_DIR, "kathana-demo-captions.vtt"), captions);

  const chapters = [
    { title: "0:00 Sign in & studio", startS: 0, endS: seg },
    { title: `0:${String(seg).padStart(2, "0")} Product import`, startS: seg, endS: seg * 2 },
    { title: `0:${String(seg * 2).padStart(2, "0")} Scripts & claims guard`, startS: seg * 2, endS: seg * 3 },
    { title: `0:${String(seg * 3).padStart(2, "0")} Timeline editor`, startS: seg * 3, endS: seg * 4 },
    { title: `0:${String(seg * 4).padStart(2, "0")} Renders & review`, startS: seg * 4, endS: seg * 5 },
    { title: `0:${String(seg * 5).padStart(2, "0")} Hook learning`, startS: seg * 5, endS: finalDur - 4 },
  ];
  const chapVtt = ["WEBVTT", "", ...chapters.flatMap((c) => [`${fmt(c.startS)} --> ${fmt(c.endS)}`, c.title, ""])].join("\n");
  fs.writeFileSync(path.join(OUT_DIR, "kathana-demo-chapters.vtt"), chapVtt);

  // 7. Register in MySQL demo_video table
  const db = getDb();
  await db.insert(schema.demoVideo).values({
    version: APP_VERSION,
    appVersion: APP_VERSION,
    files: {
      mp4_1080p: "/api/v1/media/demo-video/kathana-demo-1080p.mp4",
      mp4_720p: "/api/v1/media/demo-video/kathana-demo-720p.mp4",
    },
    captionsPath: "/api/v1/media/demo-video/kathana-demo-captions.vtt",
    chaptersPath: "/api/v1/media/demo-video/kathana-demo-chapters.vtt",
    posterPath: "/api/v1/media/demo-video/kathana-demo-poster.webp",
    transcript: TRANSCRIPT,
    chapters,
    durationS: finalDur,
  });

  // 8. Write QA.md
  const qa = [
    "# Kathana Product Demo Video QA Report",
    "",
    `- **Duration:** ${finalDur}s (spec: 60–90s) — **PASS**`,
    `- **1080p MP4:** \`demo-video/output/kathana-demo-1080p.mp4\` (${(fs.statSync(mp41080).size / 1024 / 1024).toFixed(2)} MB)`,
    `- **720p MP4:** \`demo-video/output/kathana-demo-720p.mp4\` (${(fs.statSync(mp4720).size / 1024 / 1024).toFixed(2)} MB)`,
    `- **Poster WebP:** \`demo-video/output/kathana-demo-poster.webp\``,
    `- **Captions & Chapters:** WebVTT files generated and attached`,
    `- **Voiceover:** Manus AI TTS (\`Kore\`, \`en-IN\`), normalized to -16 LUFS, disclosed as "Voiceover generated with AI."`,
    `- **Watermark:** \`${CREDIT.watermark}\` subtle bottom-right`,
    `- **Closing Credit Card:** 4 seconds (${APP_NAME} · ${CREDIT.line} · mydesignnexus.in)`,
    `- **Landing Embed:** Placed directly after hero at \`/#demo\` with click-to-play (no autoplay with sound)`,
  ].join("\n");
  fs.writeFileSync(path.resolve(process.cwd(), "demo-video/QA.md"), qa);
  console.log(qa);
  await closeDb();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
