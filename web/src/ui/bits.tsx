// Small pieces shared by the field book.
import type { ComponentChildren } from "preact";
import { parseBlocks, type Inline } from "../md.ts";

/**
 * Text written by someone else (a room's author, another player). The only
 * way such text reaches the page: parsed by md.ts into a few safe nodes,
 * rendered as text nodes in the field-notes face. Never HTML, never a link.
 */
export function Untrusted({ text }: { text: string }) {
  const blocks = parseBlocks(text);
  const out: ComponentChildren[] = [];
  let list: ComponentChildren[] = [];
  let numbered = false;
  const flush = () => {
    if (list.length) out.push(numbered ? <ol key={"o" + out.length}>{list}</ol> : <ul key={"u" + out.length}>{list}</ul>);
    list = [];
  };
  blocks.forEach((b, i) => {
    if (b.t === "li") {
      if (list.length && numbered !== (b.n !== undefined)) flush();
      numbered = b.n !== undefined;
      list.push(<li key={i} value={b.n}><Inl nodes={b.c} /></li>);
      return;
    }
    flush();
    if (b.t === "quote") out.push(<blockquote key={i} dir="auto"><Inl nodes={b.c} /></blockquote>);
    else if (b.t === "h") out.push(<p key={i} class="h" dir="auto"><Inl nodes={b.c} /></p>);
    else out.push(<p key={i} dir="auto"><Inl nodes={b.c} /></p>);
  });
  flush();
  return <div class="notes">{out}</div>;
}

function Inl({ nodes }: { nodes: Inline[] }) {
  return (
    <>
      {nodes.map((n, i) =>
        n.t === "text" ? n.v
        : n.t === "code" ? <code key={i}>{n.v}</code>
        : n.t === "b" ? <strong key={i}><Inl nodes={n.c} /></strong>
        : <em key={i}><Inl nodes={n.c} /></em>,
      )}
    </>
  );
}

/** An address or hash, in full, in groups of four, with one plain copy for screen readers. */
export function Id({ value }: { value: string }) {
  const groups = value.match(/.{1,4}/g) ?? [];
  return (
    <span class="id">
      <span aria-hidden="true">{groups.join(" ")}</span>
      <span class="sr">{value}</span>
    </span>
  );
}

export function Problem({ title, children, raw }: { title: string; children?: ComponentChildren; raw?: string }) {
  return (
    <div class="problem" role="alert">
      <h2>{title}</h2>
      {children}
      {raw && (
        <details>
          <summary>What the chain said</summary>
          <p class="raw">{raw.slice(0, 1200)}</p>
        </details>
      )}
    </div>
  );
}
