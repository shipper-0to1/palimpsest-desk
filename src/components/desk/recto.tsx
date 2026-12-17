import { useRef } from "react";
import { canSeal, wordCount, type Folio } from "@/lib/strata";
import { useDesk } from "@/lib/desk-store";
import { playSeal } from "@/components/desk/audio";
import { penRef } from "@/components/desk/pen";

export function Recto({ folio }: { folio: Folio }) {
  const setSurface = useDesk((state) => state.setSurface);
  const setTitle = useDesk((state) => state.setTitle);
  const seal = useDesk((state) => state.seal);
  const mute = useDesk((state) => state.mute);
  const area = useRef<HTMLTextAreaElement>(null);
  const ok = canSeal(folio);

  return (
    <div className="flex flex-col gap-6">
      <label className="block">
        <span className="font-mono text-caption tracking-widest text-iron">TITLE</span>
        <input
          value={folio.title}
          onChange={(event) => setTitle(event.target.value)}
          aria-label="Leaf title"
          className="mt-1 w-full min-w-0 border-0 border-b border-rule bg-transparent pb-2 font-serif text-2xl text-ink outline-none"
        />
      </label>
      <label className="block">
        <span className="sr-only">Living leaf</span>
        <textarea
          ref={(node) => {
            area.current = node;
            penRef.current = node;
          }}
          value={folio.surface}
          onChange={(event) => setSurface(event.target.value)}
          spellCheck
          placeholder="Begin in iron-gall. The leaf remembers nothing until you seal it."
          className="manuscript"
          aria-label="Living leaf"
        />
      </label>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="max-w-sm font-serif text-base text-iron">
          {ok
            ? "The sentence has changed its mind. Seal it, and this draft becomes a stratum you can read by lamplight."
            : folio.strata.length
              ? "The living leaf matches the last seal. Revise, then seal again."
              : "Nothing is sealed beneath this leaf yet."}
        </p>
        <button
          type="button"
          className="seal"
          disabled={!ok}
          onClick={() => {
            const did = seal();
            if (did && !mute) playSeal();
          }}
        >
          <span className="font-serif text-caption tracking-widest">SEAL</span>
          <span className="font-mono text-caption tabular-nums">{wordCount(folio.surface)}</span>
        </button>
      </div>
    </div>
  );
}
