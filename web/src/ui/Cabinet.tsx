// The game layer over the realm's own records: what the rooms can make, the
// seed rooms' quest, and (signed in) how far you have got. Nothing here is
// typed by hand: items, counts and checks come from RoomJSON and PlayerJSON.
import type { Room } from "../world.ts";
import type { QuestStep, Treasure } from "../treasure.ts";
import { ItemMark } from "./ItemMark.tsx";
import { SectionArt } from "./SectionArt.tsx";
import { TREASURE_SIZES } from "../art.ts";

const n0 = (n: number) => n.toLocaleString("en");

export function Cabinet({ items, quest, mine, onRoom }: {
  items: Treasure[] | null;
  quest: QuestStep[] | null;
  mine: { explored: number; rooms: number; kinds: number; treasures: number } | null;
  onRoom(r: Room): void;
}) {
  return (
    <section class="leaf cabinet" aria-labelledby="cabinet-title">
      <h2 id="cabinet-title">Treasures below</h2>
      <SectionArt slot="treasures" sizes={TREASURE_SIZES} />
      {items === null ? (
        <ul class="slots" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((i) => <li key={i} class="slot skeleton" />)}
        </ul>
      ) : (
        <>
          <p class="lead">
            {items.length} things the rooms can make. Only a room's own code can mint its treasure, so none can be forged,
            and each count is every copy ever made.
          </p>
          <ul class="slots">
            {items.map((t) => (
              <li key={t.id} class={"slot" + (t.carried ? " held" : mine ? " missing" : "")}>
                <span class="gem" aria-hidden="true"><span><ItemMark id={t.id} glyph={t.glyph} /></span></span>
                <span class="what">
                  <strong>{t.name}</strong>
                  <span class="made">{t.made === 1 ? "1 made so far" : `${n0(t.made)} made so far`}</span>
                  <span class="where">
                    in <button type="button" class="room-link" onClick={() => onRoom(t.room)}>{t.room.name}</button>
                  </span>
                </span>
                {t.carried > 0 && <span class="stamp">In your pack{t.carried > 1 ? ` ×${t.carried}` : ""}</span>}
              </li>
            ))}
          </ul>
        </>
      )}

      {mine && (
        <div class="mine">
          <h3>Your descent</h3>
          <p class="tally">
            <span class="cells" aria-hidden="true">
              {Array.from({ length: mine.rooms }, (_, i) => <i key={i} class={i < mine.explored ? "on" : ""} />)}
            </span>
            <span>{mine.explored} of {mine.rooms} rooms explored</span>
          </p>
          <p class="tally">
            <span class="cells" aria-hidden="true">
              {Array.from({ length: mine.treasures }, (_, i) => <i key={i} class={i < mine.kinds ? "on gem-on" : "gem-off"} />)}
            </span>
            <span>{mine.kinds} of {mine.treasures} treasures held</span>
          </p>
        </div>
      )}

      {quest && (
        <div class="quest-wrap">
          <h3>The way to the Vault</h3>
          <p>The oldest puzzle down here, built from three rooms by the same hand: the Vault's door checks what you carry.</p>
          <ol class="quest">
            {quest.map((s, i) => (
              <li key={i} class={s.done ? "done" : ""}>
                <span class="seal" aria-hidden="true">{s.done ? "✓" : i + 1}</span>
                <span>
                  <strong>{s.title}</strong>
                  <span class="sr-only">{s.done ? " (done)" : ""}</span>
                  {" "}{s.how}
                  {s.room && <> <button type="button" class="room-link" onClick={() => onRoom(s.room!)}>Show {s.room.name}</button></>}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
