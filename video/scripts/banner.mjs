// Renders the README's opening picture (the Banner still) to docs/screenshots/banner.jpg.
//   node video/scripts/banner.mjs
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const browserExecutable = process.env.EDGE ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const serveUrl = await bundle({ entryPoint: join(ROOT, "src/index.ts") });
const composition = await selectComposition({ serveUrl, id: "Banner", browserExecutable });
const output = join(ROOT, "..", "docs", "screenshots", "banner.jpg");
await renderStill({ serveUrl, composition, output, browserExecutable, imageFormat: "jpeg", jpegQuality: 88 });
console.log(output);
