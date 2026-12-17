import { epithet, peaks, revealedIndex, roman, type Folio } from "@/lib/strata";
import { useDesk } from "@/lib/desk-store";
import { WordStream } from "@/components/desk/word-stream";

export function Verso({ folio }: { folio: Folio }) {
  const lamp = useDesk((state) => state.lamp);
  const pinnedId = useDesk((state) => state.pinnedId);
  const setLamp = useDesk((state) => state.setLamp);
  const pinStratum = useDesk((state) => state.pinStratum);
  const bore = useDesk((state) => state.bore);
  const setBore = useDesk((state) => state.setBore);
  const seenHint = useDesk((state) => state.seenHint);
  const count = folio.strata.length;
  const pin = pinnedId ? folio.strata.findIndex((item) => item.id === pinnedId) : -1;
  const pinIndex = pin >= 0 ? pin : null;
  const focus = revealedIndex(lamp, count, pinIndex);
  const focused = focus >= 0 ? folio.strata[focus] : null;
  const marks = peaks(count);

  function choose(ratio: number) {
    setBore({ ratio });
  }

  if (!count) {
    return (
      <div className="flex min-h-80 flex-col justify-end gap-3">
        <p className="font-serif text-2xl text-balance text-ink">Nothing has been scraped yet.</p>
        <p className="max-w-md font-serif text-base text-iron">
          Write on the recto. When a sentence changes its mind, seal it. The lamp only reads what
          you were willing to let go.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <div className="mb-3 flex items-end justify-between gap-3">
          <p className="font-mono text-caption tracking-widest text-iron">RAKING LAMP</p>
          <p className="font-mono text-caption text-iron">older → newer</p>
        </div>
        <input
          className="lamp"
          type="range"
          min={0}
          max={100}
          value={lamp}
          aria-label="Raking lamp"
          aria-valuetext={
            focused ? `Lamp at ${lamp}. Reading stratum ${roman(focus + 1)}` : `Lamp at ${lamp}`
          }
          onChange={(event) => setLamp(Number(event.target.value))}
        />
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {folio.strata.map((stratum, index) => {
            const on = index === focus;
            return (
              <button
                key={stratum.id}
                type="button"
                aria-pressed={on}
                onClick={() => pinStratum(stratum.id, marks[index] ?? lamp)}
                className={
                  on
                    ? "h-11 shrink-0 border border-wax bg-wax px-3 font-mono text-caption tracking-wide text-bone"
                    : "h-11 shrink-0 border border-rule bg-transparent px-3 font-mono text-caption tracking-wide text-iron"
                }
              >
                {roman(index + 1)}
              </button>
            );
          })}
        </div>
        {!seenHint ? (
          <p className="mt-3 max-w-md font-serif text-base text-iron">
            Drag the lamp. Each tick is a sealed draft; the light makes one of them legible.
          </p>
        ) : null}
      </div>

      {focused ? (
        <p className="font-mono text-caption text-iron" aria-live="polite">
          Stratum {roman(focus + 1)} · {epithet(focused.text, folio.surface)}
          <span className="mt-1 block font-serif text-base text-iron">
            Touch a word to bore a core through the stack.
          </span>
        </p>
      ) : null}

      <div>
        <p className="mb-3 font-mono text-caption tracking-widest text-iron">UNDERTEXT</p>
        <div className="grid">
          {folio.strata.map((stratum, index) => {
            const readable = index === focus;
            return (
              <div
                key={stratum.id}
                className={
                  readable
                    ? "col-start-1 row-start-1 transition-opacity duration-200 ease-out motion-reduce:transition-none"
                    : "pointer-events-none col-start-1 row-start-1 transition-opacity duration-200 ease-out motion-reduce:transition-none"
                }
                style={{ opacity: readable ? 1 : 0 }}
                aria-hidden={!readable}
                inert={!readable}
              >
                <div className={readable ? "" : "pointer-events-none"}>
                  <WordStream
                    text={stratum.text}
                    tone="umber"
                    hotRatio={bore?.ratio ?? null}
                    empty="This stratum is blank."
                    onBore={choose}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="border-t border-rule pt-6">
        <p className="mb-3 font-mono text-caption tracking-widest text-iron">LIVING LEAF</p>
        <WordStream
          text={folio.surface}
          tone="ink"
          hotRatio={bore?.ratio ?? null}
          empty="The living leaf is blank."
          onBore={choose}
        />
      </div>
    </div>
  );
}
