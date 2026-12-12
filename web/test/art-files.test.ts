import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, statSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { budget, planWidths } from "../scripts/art.mjs";

const web = join(import.meta.dirname, "..");
const hasFfmpeg = spawnSync("ffmpeg", ["-version"]).status === 0;

test("rooms get three widths, the rest four, never wider than the source", () => {
  assert.deepEqual(planWidths("room-foundry", 2048), [400, 800, 1200]);
  assert.deepEqual(planWidths("hero-desktop", 2752), [480, 960, 1600, 2400]);
  assert.deepEqual(planWidths("dig", 1500), [480, 960]);
  assert.deepEqual(planWidths("room-nook", 300), [300]);
});

test("the script encodes AVIF and WebP at every width and writes the manifest", { skip: !hasFfmpeg }, () => {
  const dir = mkdtempSync(join(tmpdir(), "art-"));
  const src = join(dir, "src"), out = join(dir, "out"), manifest = join(dir, "art.json");
  mkdirSync(src);
  execFileSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "testsrc2=size=1600x1200", "-frames:v", "1", join(src, "room-test.png")]);
  execFileSync("node", [join(web, "scripts/art.mjs"), src, out, manifest]);
  const m = JSON.parse(readFileSync(manifest, "utf8"));
  assert.deepEqual(m, { "room-test": { w: 1600, h: 1200, widths: [400, 800, 1200] } });
  for (const w of [400, 800, 1200]) for (const ext of ["avif", "webp"]) {
    const f = join(out, `room-test-${w}.${ext}`);
    assert.ok(existsSync(f), f);
    assert.ok(statSync(f).size < 120_000, `${f} is ${statSync(f).size} bytes`);
  }
});

test("a detailed picture is kept within budget: quality steps down, and a width that cannot fit is dropped", { skip: !hasFfmpeg }, () => {
  const dir = mkdtempSync(join(tmpdir(), "art-"));
  const src = join(dir, "src"), out = join(dir, "out"), manifest = join(dir, "art.json");
  mkdirSync(src);
  // grain everywhere: the worst case for a still-image encoder
  execFileSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "testsrc2=size=2400x1350", "-vf", "noise=alls=60:allf=u",
    "-frames:v", "1", join(src, "dig.png")]);
  execFileSync("node", [join(web, "scripts/art.mjs"), src, out, manifest]);
  const m = JSON.parse(readFileSync(manifest, "utf8"));
  assert.ok(m.dig.widths.length >= 1, "at least the smallest width ships");
  assert.ok(m.dig.widths.every((w: number) => [480, 960, 1600, 2400].includes(w)));
  for (const w of m.dig.widths) for (const ext of ["avif", "webp"]) {
    const f = join(out, `dig-${w}.${ext}`);
    assert.ok(statSync(f).size < 120_000, `${f} is ${statSync(f).size} bytes`);
  }
});

test("every shipped painting is on disk at every width, within its size budget", () => {
  const m = JSON.parse(readFileSync(join(web, "src/data/art.json"), "utf8")) as Record<string, { w: number; h: number; widths: number[] }>;
  for (const [name, a] of Object.entries(m)) {
    for (const w of a.widths) for (const ext of ["avif", "webp"]) {
      const f = join(web, "public/art", `${name}-${w}.${ext}`);
      assert.ok(existsSync(f), `missing ${f}`);
      assert.ok(statSync(f).size < budget(name), `${f} is ${statSync(f).size} bytes`);
    }
  }
  if (m["hero-phone"]) assert.ok(Math.abs(m["hero-phone"].w / m["hero-phone"].h - 0.8) < 0.008, "hero-phone is 4:5");
});
