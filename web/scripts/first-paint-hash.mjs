// The sources the first-paint snapshot is made from, and their hash.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const WEB = join(dirname(fileURLToPath(import.meta.url)), "..");
export const FIRST_PAINT = join(WEB, "src", "first-paint.html");

// Everything under src/ that can change the markup: code and data, not styles or fonts.
function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = join(dir, d.name);
    if (d.isDirectory()) return d.name === "fonts" || d.name === "dev" ? [] : files(p);
    return /\.(tsx?|json)$/.test(d.name) ? [p] : [];
  });
}

export function sourceHash() {
  const h = createHash("sha256");
  for (const f of files(join(WEB, "src")).sort()) {
    h.update(relative(WEB, f).replace(/\\/g, "/") + "\0");
    h.update(readFileSync(f, "utf8").replace(/\r\n/g, "\n") + "\0");
  }
  return h.digest("hex").slice(0, 16);
}
