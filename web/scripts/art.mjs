// Encodes the painted originals (art-src/*.png, from Higgsfield; see docs/design/assets.md) into
// responsive AVIF + WebP under public/art/ and writes src/data/art.json for src/art.ts.
// Uses the ffmpeg on PATH (libaom-av1, libwebp); no npm dependency.
//   node scripts/art.mjs [srcDir] [outDir] [manifest]
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOM_WIDTHS = [400, 800, 1200];
const WIDE_WIDTHS = [480, 960, 1600, 2400];

/** Widths to encode for one image: rooms three, the rest four, none wider than the source. */
export function planWidths(name, srcWidth) {
  const all = name.startsWith("room-") ? ROOM_WIDTHS : WIDE_WIDTHS;
  const fit = all.filter((w) => w <= srcWidth);
  return fit.length ? fit : [srcWidth];
}

function size(file) {
  const out = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0",
    "-show_entries", "stream=width,height", "-of", "csv=p=0", file], { encoding: "utf8" });
  const [w, h] = out.trim().split(",").map(Number);
  return { w, h };
}

function encode(src, w, out, codec) {
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", src, "-vf", `scale=${w}:-2:flags=lanczos`,
    ...codec, out]);
}

const AVIF = ["-c:v", "libaom-av1", "-still-picture", "1", "-crf", "32", "-cpu-used", "4", "-pix_fmt", "yuv420p"];
const WEBP = ["-c:v", "libwebp", "-quality", "72", "-frames:v", "1"];

function main([srcDir = "art-src", outDir = "public/art", manifestPath = "src/data/art.json"]) {
  mkdirSync(outDir, { recursive: true });
  const manifest = {};
  for (const file of readdirSync(srcDir).filter((f) => f.endsWith(".png")).sort()) {
    const name = basename(file, ".png");
    const src = join(srcDir, file);
    const { w, h } = size(src);
    const widths = planWidths(name, w);
    for (const width of widths) {
      encode(src, width, join(outDir, `${name}-${width}.avif`), AVIF);
      encode(src, width, join(outDir, `${name}-${width}.webp`), WEBP);
    }
    manifest[name] = { w, h, widths };
    console.log(`${name}: ${w}x${h} -> ${widths.join(", ")}`);
  }
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main(process.argv.slice(2));
