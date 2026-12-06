// What happened below lately, and who has walked furthest: both read from the
// world realm (RecentJSON, LedgerJSON). Handles and room names are chosen by
// players, so every piece is rendered as plain text in the field-notes voice.
import type { Happening, Ledger, Room } from "../world.ts";
import { readHappening } from "../world.ts";
import { agoText, type Clock } from "../story.ts";
export type { Clock };

export function FieldLog({ events, rooms, clock, onRoom, limit = 7, title = "Below, lately" }: {
  events: Happening[] | null; rooms: Room[]; clock: Clock | null; onRoom(r: Room): void; limit?: number; title?: string;
}) {
  return (
    <section class="leaf lately" aria-labelledby="lately-title">
      <h2 id="lately-title">{title}</h2>
      {events == null ? (
        <ol class="happenings skeleton-lines" aria-hidden="true">{Array.from({ length: 4 }, (_, i) => <li key={i} />)}</ol>
      ) : events.length === 0 ? (
        <p class="empty">Nobody has been down here yet. The first step is yours.</p>
      ) : (
        <ol class="happenings">
          {events.slice(0, limit).map((e, i) => (
            <li key={e.height + ":" + i}>
              <span class="what">
                {readHappening(e.text, rooms).map((b, j) =>
                  b.room ? <button key={j} type="button" class="room-link" onClick={() => onRoom(b.room!)}>{b.text}</button>
                    : b.named ? <strong key={j}>{b.text}</strong> : <span key={j}>{b.text}</span>)}
              </span>
              <span class="when">block {e.height.toLocaleString("en")}{clock ? ` · ${agoText(e.height, clock)}` : ""}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function Explorers({ ledger, me }: { ledger: Ledger | null; me?: string | null }) {
  if (!ledger || ledger.explorers.length === 0) return null;
  return (
    <section class="leaf" aria-labelledby="ledger-title">
      <h2 id="ledger-title">Furthest walked</h2>
      <ol class="ledger">
        {ledger.explorers.slice(0, 5).map((x) => (
          <li key={x.address} class={x.address === me ? "me" : undefined}>
            <span class="who-name">{x.handle}{x.address === me ? " (you)" : ""}</span>
            <span class="tally">{x.explored} {x.explored === 1 ? "room" : "rooms"} · {x.steps} {x.steps === 1 ? "step" : "steps"}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
