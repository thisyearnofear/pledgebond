// Deterministic frame renderer for the Editframe-style composition.
// Loads the page, seeks every CSS animation to composition time per frame
// (same trick Editframe's render clock uses), screenshots, then ffmpeg muxes.
//
// Run from a dir where `playwright` resolves, e.g.:
//   cd /Users/udingethe/Dev/grunds && node /path/to/video/render.mjs
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";

const EXE = path.join(
  os.homedir(),
  "Library/Caches/ms-playwright/chromium-1248/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"
);
const URL = process.env.COMP_URL || "http://localhost:5199/";
const OUT_DIR = process.env.FRAMES_DIR || "/tmp/pb-frames";
const OUT_MP4 = process.env.OUT_MP4 || path.join(os.homedir(), "Downloads/pledgebond-agent-payments.mp4");
const FPS = 24;
const DURATIONS = [10, 9, 12, 18, 32, 15, 30]; // seconds, hard cuts
const TOTAL = DURATIONS.reduce((a, b) => a + b, 0);
const FRAMES = Math.round(TOTAL * FPS);

mkdirSync(OUT_DIR, { recursive: true });

const browser = await chromium.launch({
  executablePath: EXE,
  args: ["--force-device-scale-factor=1", "--hide-scrollbars", "--font-render-hinting=none"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto(URL, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts?.ready);
await page.waitForTimeout(1500);

const seekFn = `(t) => {
  const durs = ${JSON.stringify(DURATIONS)};
  const scenes = [...document.querySelectorAll("ef-timegroup.scene")];
  let acc = 0, active = scenes.length - 1, local = 0;
  for (let i = 0; i < durs.length; i++) {
    if (t < acc + durs[i]) { active = i; local = t - acc; break; }
    acc += durs[i];
  }
  scenes.forEach((s, i) => { s.style.display = i === active ? "" : "none"; });
  const scene = scenes[active];
  if (!scene) return { active, local };
  for (const a of scene.getAnimations({ subtree: true })) {
    a.pause();
    try { a.currentTime = Math.max(0, local) * 1000; } catch {}
  }
  return { active, local };
}`;

const t0 = Date.now();
for (let f = 0; f < FRAMES; f++) {
  const t = f / FPS;
  await page.evaluate(`(${seekFn})(${t})`);
  const file = path.join(OUT_DIR, `f${String(f).padStart(5, "0")}.png`);
  await page.screenshot({ path: file, type: "png" });
  if (f % 120 === 0) {
    const el = ((Date.now() - t0) / 1000).toFixed(0);
    console.log(`frame ${f}/${FRAMES}  t=${t.toFixed(1)}s  elapsed ${el}s`);
  }
}
await browser.close();

console.log("encoding…");
execFileSync("ffmpeg", [
  "-y", "-framerate", String(FPS),
  "-i", path.join(OUT_DIR, "f%05d.png"),
  "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-movflags", "+faststart",
  OUT_MP4,
], { stdio: "inherit" });
console.log("DONE →", OUT_MP4);
