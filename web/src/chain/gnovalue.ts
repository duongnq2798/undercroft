// Decoding of values as gno.land returns them from vm/qeval and from a
// transaction's result data: `("text" string)`, `(42 int)`, `(true bool)`.

/** Unquote a Go-quoted string literal body (without the surrounding quotes). */
export function unquoteGo(body: string): string {
  let out = "";
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c !== "\\") {
      out += c;
      continue;
    }
    const n = body[++i];
    switch (n) {
      case "n": out += "\n"; break;
      case "t": out += "\t"; break;
      case "r": out += "\r"; break;
      case "a": out += "\x07"; break;
      case "b": out += "\b"; break;
      case "f": out += "\f"; break;
      case "v": out += "\v"; break;
      case "\\": out += "\\"; break;
      case "'": out += "'"; break;
      case '"': out += '"'; break;
      case "x": {
        // \xNN is a raw byte; collect consecutive bytes and decode as UTF-8
        const bytes: number[] = [];
        i -= 2; // back to just before the backslash
        while (body[i + 1] === "\\" && body[i + 2] === "x") {
          bytes.push(parseInt(body.slice(i + 3, i + 5), 16));
          i += 4;
        }
        out += new TextDecoder().decode(new Uint8Array(bytes));
        break;
      }
      case "u":
        out += String.fromCodePoint(parseInt(body.slice(i + 1, i + 5), 16));
        i += 4;
        break;
      case "U":
        out += String.fromCodePoint(parseInt(body.slice(i + 1, i + 9), 16));
        i += 8;
        break;
      default:
        throw new Error("bad escape \\" + n);
    }
  }
  return out;
}

/**
 * Parse the first value of a gno result like `("hi" string)`.
 * Returns the JS value: string, number or boolean.
 */
export function parseGnoValue(raw: string): string | number | boolean {
  const s = raw.trim();
  const m = /^\(([\s\S]*) ([a-zA-Z0-9_.*\[\]]+)\)$/.exec(s.split("\n")[0].length === s.length ? s : firstValue(s));
  if (!m) throw new Error("unexpected result: " + s.slice(0, 80));
  const [, lit, type] = m;
  if (type === "string") {
    if (!lit.startsWith('"') || !lit.endsWith('"')) throw new Error("bad string literal");
    return unquoteGo(lit.slice(1, -1));
  }
  if (type === "bool") return lit === "true";
  if (/^u?int(8|16|32|64)?$/.test(type) || type === "float64") return Number(lit);
  return lit;
}

// A multi-value result is one value per line; strings never contain a raw
// newline (they are quoted), so the first line is the first value.
function firstValue(s: string): string {
  return s.split("\n")[0];
}

/** Parse a string result that holds JSON (MapJSON, PlayerJSON...). */
export function parseGnoJSON<T>(raw: string): T {
  const v = parseGnoValue(raw);
  if (typeof v !== "string") throw new Error("expected a string result");
  return JSON.parse(v) as T;
}
