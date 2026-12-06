// A deliberately tiny markdown reader for text written by other people (room
// authors, players). It knows paragraphs, quotes, list items, headings shown
// as plain strong lines, **bold**, _italic_ / *italic* and `code`. It never
// produces links, images or HTML: anything else is shown as the literal text.

export type Inline =
  | { t: "text"; v: string }
  | { t: "b"; c: Inline[] }
  | { t: "i"; c: Inline[] }
  | { t: "code"; v: string };

export type Block =
  | { t: "p"; c: Inline[] }
  | { t: "quote"; c: Inline[] }
  | { t: "li"; c: Inline[]; n?: number }
  | { t: "h"; c: Inline[] };

const MAX = 6000; // characters; longer text is cut, never parsed in full

// sanitize.InlineText in the realm escapes markdown punctuation with "\".
const ESCAPABLE = "\\`*_{}[]()#+-.!|<>~\"'";

export function parseBlocks(src: string): Block[] {
  const text = src.length > MAX ? src.slice(0, MAX) + "…" : src;
  const out: Block[] = [];
  for (const chunk of text.replace(/\r\n?/g, "\n").split(/\n{2,}/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    if (lines.every((l) => l.startsWith(">"))) {
      out.push({ t: "quote", c: parseInline(lines.map((l) => l.replace(/^>\s?/, "")).join(" ")) });
    } else if (lines.every((l) => /^[-*] /.test(l))) {
      for (const l of lines) out.push({ t: "li", c: parseInline(l.slice(2)) });
    } else if (lines.every((l) => /^\d{1,4}\. /.test(l))) {
      // numbered lines keep the author's numbers (the Vault counts down)
      for (const l of lines) {
        const m = /^(\d+)\. (.*)$/.exec(l)!;
        out.push({ t: "li", n: Number(m[1]), c: parseInline(m[2]) });
      }
    } else if (lines.length === 1 && /^#{1,6} /.test(lines[0])) {
      out.push({ t: "h", c: parseInline(lines[0].replace(/^#+ /, "")) });
    } else {
      out.push({ t: "p", c: parseInline(lines.join(" ")) });
    }
  }
  return out;
}

export function parseInline(s: string): Inline[] {
  const out: Inline[] = [];
  let buf = "";
  const flush = () => {
    if (buf) out.push({ t: "text", v: buf });
    buf = "";
  };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "\\" && i + 1 < s.length && ESCAPABLE.includes(s[i + 1])) {
      buf += s[++i];
      continue;
    }
    if (c === "`") {
      const end = s.indexOf("`", i + 1);
      if (end > i + 1) {
        flush();
        out.push({ t: "code", v: s.slice(i + 1, end) });
        i = end;
        continue;
      }
    }
    if (s.startsWith("**", i)) {
      const end = findClose(s, "**", i + 2);
      if (end > i + 2) {
        flush();
        out.push({ t: "b", c: parseInline(s.slice(i + 2, end)) });
        i = end + 1;
        continue;
      }
    }
    if (c === "_" || c === "*") {
      const end = findClose(s, c, i + 1);
      if (end > i + 1 && s[i + 1] !== " ") {
        flush();
        out.push({ t: "i", c: parseInline(s.slice(i + 1, end)) });
        i = end;
        continue;
      }
    }
    buf += c;
  }
  flush();
  return out;
}

// findClose finds an unescaped closing marker.
function findClose(s: string, mark: string, from: number): number {
  for (let i = from; i < s.length; i++) {
    if (s[i] === "\\") {
      i++;
      continue;
    }
    if (s.startsWith(mark, i) && !(mark.length === 1 && s.startsWith(mark + mark, i))) return i;
  }
  return -1;
}

/** Plain text of inline nodes (for labels and aria). */
export function plain(nodes: Inline[]): string {
  return nodes.map((n) => (n.t === "text" || n.t === "code" ? n.v : plain(n.c))).join("");
}

/**
 * Split a scene from the realm ("## Name\n\nbody\n\n_Exits: ..._") into its
 * parts. The heading is the room name, written by its author. A walk puts a
 * "_Passed through ..._" line before the heading; it stays at the top of the body.
 */
export function splitScene(scene: string): { title: string; body: string; exits: string } {
  let rest = scene.trim();
  let title = "";
  let exits = "";
  const h = /^## (.*)$/m.exec(rest);
  if (h) {
    title = plain(parseInline(h[1]));
    rest = (rest.slice(0, h.index) + "\n\n" + rest.slice(h.index + h[0].length)).trim();
  }
  rest = rest.replace(/^_Exits: (.*)_$/gm, (_m, e: string) => ((exits = e), ""));
  rest = rest.replace(/\n{3,}/g, "\n\n").trim();
  return { title, body: rest, exits };
}
