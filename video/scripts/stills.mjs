// Renders single frames of the Demo for review (no video render):
//   node scripts/stills.mjs 120 900 2400 ...
// Uses the installed Microsoft Edge as the browser, so nothing is downloaded.
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const browserExecutable = process.env.EDGE ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const frames = process.argv.slice(2).map(Number);
const out = join(ROOT, "out", "stills");
mkdirSync(out, { recursive: true });

const serveUrl = await bundle({ entryPoint: join(ROOT, "src/index.ts") });
const composition = await selectComposition({ serveUrl, id: "Demo", browserExecutable });
for (const frame of frames) {
  const output = join(out, `f${String(frame).padStart(4, "0")}.png`);
  await renderStill({ serveUrl, composition, frame, output, browserExecutable, scale: Number(process.env.SCALE ?? 0.5) });
  console.log(output);
}
