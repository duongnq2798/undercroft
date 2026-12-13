// Encodes the painted originals (art-src/*.png, from Higgsfield; see docs/design/assets.md) into
// responsive AVIF + WebP under public/art/ and writes src/data/art.json for src/art.ts.
// Uses the ffmpeg on PATH (libaom-av1, libwebp); no npm dependency.
//   node scripts/art.mjs [srcDir] [outDir] [manifest]
//   node scripts/art.mjs --og [srcDir] [ogOut] [coverOut]
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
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

/** Bytes each file may weigh (test/art-files.test.ts holds the page to the same numbers). */
export const budget = (name) => (name.startsWith("hero-") ? 260_000 : 120_000);

// Quality steps, best first. A painting full of brushwork can outgrow its budget at the larger widths,
// so each file walks down these until it fits; a width that fits at no step is not shipped.
const AVIF_CRF = [32, 36, 40, 44];
const WEBP_Q = [72, 62, 52, 42];
const AVIF = (crf) => ["-c:v", "libaom-av1", "-still-picture", "1", "-crf", String(crf), "-cpu-used", "4", "-pix_fmt", "yuv420p"];
const WEBP = (q) => ["-c:v", "libwebp", "-quality", String(q), "-frames:v", "1"];

function fit(src, w, out, steps, codec, limit) {
  for (const q of steps) {
    encode(src, w, out, codec(q));
    if (statSync(out).size < limit) return q;
  }
  rmSync(out, { force: true });
  return null;
}

function main([srcDir = "art-src", outDir = "public/art", manifestPath = "src/data/art.json"]) {
  mkdirSync(outDir, { recursive: true });
  const manifest = {};
  for (const file of readdirSync(srcDir).filter((f) => f.endsWith(".png")).sort()) {
    const name = basename(file, ".png");
    const src = join(srcDir, file);
    const { w, h } = size(src);
    const limit = budget(name);
    const widths = [];
    const notes = [];
    for (const width of planWidths(name, w)) {
      const avif = join(outDir, `${name}-${width}.avif`), webp = join(outDir, `${name}-${width}.webp`);
      const a = fit(src, width, avif, AVIF_CRF, AVIF, limit);
      const b = a === null ? null : fit(src, width, webp, WEBP_Q, WEBP, limit);
      if (a === null || b === null) { rmSync(avif, { force: true }); notes.push(`${width} dropped`); continue; }
      widths.push(width);
      if (a !== AVIF_CRF[0] || b !== WEBP_Q[0]) notes.push(`${width} at crf ${a} / q ${b}`);
    }
    if (!widths.length) throw new Error(`${name}: no width fits ${limit} bytes`);
    manifest[name] = { w, h, widths };
    console.log(`${name}: ${w}x${h} -> ${widths.join(", ")}${notes.length ? ` (${notes.join("; ")})` : ""}`);
  }
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
}

// --og: the link preview (public/og.jpg, 1200x630) and the BUIDL cover (docs/cover, 1920x1080),
// both from art-src/hero-desktop.png with the wordmark set in the site's own fonts.
// ffmpeg's drawtext needs TrueType, so the woff2 files are unpacked with Python fontTools first.
const FONTS = { serif: "young-serif-latin-400-normal", sans: "atkinson-hyperlegible-latin-400-normal", mono: "courier-prime-latin-400-normal" };

function card(hero, w, h, out, tmp) {
  const line = (file, text) => { writeFileSync(join(tmp, file), text); return file; };
  const t = (font, file, size, color, y) =>
    `drawtext=fontfile=${font}.ttf:textfile=${file}:fontsize=${Math.round(h * size)}:fontcolor=${color}:x=${Math.round(w * 0.06)}:y=${Math.round(h * y)}`;
  const shade = "geq=r='r(X,Y)*(0.06+0.94*clip((X-W*0.14)/(W*0.5),0,1))':g='g(X,Y)*(0.06+0.94*clip((X-W*0.14)/(W*0.5),0,1))':b='b(X,Y)*(0.06+0.94*clip((X-W*0.14)/(W*0.5),0,1))'";
  const vf = [
    // the painting is pushed right so the gnome on the ladder clears the wordmark; the strip it uncovers is rock
    `scale=${Math.round(w * 1.2)}:-2:flags=lanczos`, `pad=iw+${Math.round(w * 0.16)}:ih:${Math.round(w * 0.16)}:0:color=0x1f231e`,
    `crop=${w}:${h}:0:(ih-${h})/2`, "format=rgb24", shade,
    t("mono", line("k.txt", "UNDER THE GNOME TAVERN"), 0.04, "0xe3a03a", 0.30),
    t("serif", line("t.txt", "Undercroft"), 0.16, "0xf3f5ef", 0.37),
    t("sans", line("l.txt", "A dungeon dug by strangers."), 0.055, "0xf3f5ef", 0.58),
    t("sans", line("l2.txt", "Every room is someone's code."), 0.055, "0xf3f5ef", 0.655),
    t("mono", line("n.txt", "live on gno.land mainnet"), 0.04, "0xc9cfc2", 0.78),
  ].join(",");
  const q = out.endsWith(".jpg") ? ["-q:v", "3"] : [];
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", hero, "-vf", vf, "-frames:v", "1", ...q, out], { cwd: tmp });
}

function og([srcDir = "art-src", ogOut = "public/og.jpg", coverOut = "../docs/cover/undercroft-cover.png"]) {
  const tmp = mkdtempSync(join(tmpdir(), "og-"));
  for (const [key, file] of Object.entries(FONTS)) {
    execFileSync("python", ["-I", "-c",
      "import sys; from fontTools.ttLib import TTFont; f=TTFont(sys.argv[1]); f.flavor=None; f.save(sys.argv[2])",
      resolve("src/fonts", `${file}.woff2`), join(tmp, `${key}.ttf`)]);
  }
  const hero = resolve(srcDir, "hero-desktop.png");
  card(hero, 1200, 630, resolve(ogOut), tmp);
  card(hero, 1920, 1080, resolve(coverOut), tmp);
  rmSync(tmp, { recursive: true, force: true });
  console.log(`og: ${ogOut} 1200x630, ${coverOut} 1920x1080`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  if (args[0] === "--og") og(args.slice(1)); else main(args);
}
