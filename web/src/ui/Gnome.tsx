// The explorer: a gnome in the same ink as the survey, hat dyed from their
// address, lantern in hand. Decorative everywhere it appears (the name and the
// room are said in words beside it).

export function Gnome({ hat = "var(--seal)", lit = true, class: cls }: { hat?: string; lit?: boolean; class?: string }) {
  return (
    <svg class={"gnome-sprite" + (cls ? " " + cls : "")} viewBox="0 0 44 56" aria-hidden="true" focusable="false">
      {lit && <circle cx="34" cy="34" r="12" fill="var(--lantern-glow)" opacity="0.35" />}
      <g stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
        <path d="M9 54 C9 49 15 49 17 54 Z M21 54 C21 49 27 49 29 54 Z" fill="var(--ink)" />
        <path d="M7 53 L12 30 C15 26 23 26 26 30 L31 53 Z" fill="var(--moss)" />
        <path d="M7.6 45 H30.4" stroke="#5b4220" stroke-width="2.4" />
        <path d="M26 34 L33 30" fill="none" />
        <path d="M34 26 V29" />
        <path d="M30 29 H38 L36.5 40 H31.5 Z" fill={lit ? "var(--lantern-glow)" : "var(--sheet)"} />
        <circle cx="19" cy="21" r="7" fill="var(--cheek)" />
        <path d="M11.5 22 C11 36 27 36 26.5 22 C23 26 15 26 11.5 22 Z" fill="var(--sheet)" />
        <path d="M9.5 17 C11 7 15 -1 27 -3 C22 6 27 9 28.5 17 Z" fill={hat} transform="translate(0 3)" />
      </g>
      <circle cx="22" cy="20" r="1.2" fill="var(--ink)" />
    </svg>
  );
}
