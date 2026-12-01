// Rendert Kontroll-Standbilder (QA) aus der Komposition: node scripts/preview-frames.mjs out/ 120 600 ...
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
import { mkdirSync } from "node:fs";

const [outDir = "out/preview", ...frames] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const browserExecutable = process.env.REMOTION_BROWSER || null;
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, id: "Deutschland", browserExecutable });
for (const f of frames.map(Number)) {
  const output = path.join(outDir, `frame-${String(f).padStart(5, "0")}.jpg`);
  try { await renderStill({ serveUrl, composition, frame: f, output, imageFormat: "jpeg", jpegQuality: 85, browserExecutable, scale: 0.5 }); } catch (e) { console.log("✗", f, String(e.message).slice(0, 300)); continue; }
  console.log("✓", output);
}
