import { useState } from "react";
import {
  driftOf,
  fossilsOf,
  revealedIndex,
  roman,
  stamp,
  wordAtRatio,
  wordCount,
  type Folio,
} from "@/lib/strata";
import { useDesk } from "@/lib/desk-store";
import { penRef } from "@/components/desk/pen";

export function Instruments({ folio }: { folio: Folio }) {
  const leaf = useDesk((state) => state.leaf);
  const lamp = useDesk((state) => state.lamp);
  const pinnedId = useDesk((state) => state.pinnedId);
  const bore = useDesk((state) => state.bore);
  const setBore = useDesk((state) => state.setBore);
  const insertWord = useDesk((state) => state.insertWord);
  const restoreStratum = useDesk((state) => state.restoreStratum);
  const setLeaf = useDesk((state) => state.setLeaf);
  const [copied, setCopied] = useState(false);

  const drift = driftOf(folio);
  const fossils = fossilsOf(folio).slice(0, 12);
  const pin = pinnedId ? folio.strata.findIndex((item) => item.id === pinnedId) : -1;
  const focus = revealedIndex(lamp, folio.strata.length, pin >= 0 ? pin : null);
  const focused = focus >= 0 ? folio.strata[focus] : null;
  const ratio = bore?.ratio ?? null;

  const layers = [
    { label: "Surface", text: folio.surface, id: "surface" },
    ...[...folio.strata]
      .map((stratum, index) => ({
        label: roman(index + 1),
        text: stratum.text,
        id: stratum.id,
      }))
      .reverse(),
  ];

  return (
    <aside className="flex min-w-0 flex-col gap-6 lg:sticky lg:top-6 lg:self-start">
      <section className="border border-bone/20 p-4">
        <p className="font-mono text-caption tracking-widest text-bone/70">SINCE LAST SEAL</p>
        <p className="mt-3 font-serif text-2xl tabular-nums text-bone">
          +{drift.added}
          <span className="text-bone/50"> / </span>−{drift.lost}
        </p>
        <p className="mt-2 font-serif text-base text-bone/80">
          {folio.strata.length
            ? `${folio.strata.length} sealed ${folio.strata.length === 1 ? "stratum" : "strata"} · ${wordCount(folio.surface)} living words`
            : "No seal yet. The spine is empty."}
        </p>
        {folio.strata.length ? (
          <p className="mt-3 font-mono text-caption text-bone/60">
            Last seal {stamp(folio.strata[folio.strata.length - 1]?.sealedAt ?? Date.now())} UTC
          </p>
        ) : null}
      </section>

      {leaf === "verso" && focused ? (
        <section className="bg-vellum p-4 text-ink">
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-mono text-caption tracking-widest text-iron">CORE</p>
            {ratio != null ? (
              <button
                type="button"
                className="font-mono text-caption text-iron underline decoration-rule underline-offset-4"
                onClick={() => setBore(null)}
              >
                Clear bore
              </button>
            ) : null}
          </div>
          {ratio == null ? (
            <p className="mt-3 font-serif text-base text-iron">
              Touch a word. A core is drawn through every stratum at that depth in the leaf.
            </p>
          ) : (
            <ol className="mt-3 flex flex-col gap-1">
              {layers.map((layer) => {
                const word = wordAtRatio(layer.text, ratio);
                return (
                  <li
                    key={layer.id}
                    className="flex items-baseline justify-between gap-3 border border-rule px-2 py-2"
                  >
                    <span className="font-mono text-caption text-iron">{layer.label}</span>
                    <span className="text-right font-serif text-base text-ink">{word ?? "void"}</span>
                  </li>
                );
              })}
            </ol>
          )}
          <button
            type="button"
            className="mt-4 h-11 w-full border border-ink font-serif text-base text-ink"
            onClick={() => restoreStratum(focused.id)}
          >
            Return stratum {roman(focus + 1)} to the leaf
          </button>
        </section>
      ) : null}

      <section>
        <p className="font-mono text-caption tracking-widest text-bone/70">EXTINCT WORDS</p>
        {fossils.length ? (
          <ul className="mt-3 flex flex-wrap gap-2">
            {fossils.map((fossil) => (
              <li key={fossil.word}>
                <button
                  type="button"
                  className="h-11 border border-bone/25 px-3 font-serif text-base text-bone"
                  onClick={() => {
                    const pen = penRef.current;
                    const at = pen ? { start: pen.selectionStart, end: pen.selectionEnd } : null;
                    insertWord(fossil.word, at);
                    setLeaf("recto");
                  }}
                >
                  {fossil.word}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 font-serif text-base text-bone/70">Nothing on this leaf has gone extinct.</p>
        )}
        <p className="mt-3 font-serif text-base text-bone/60">
          A word that lived in a sealed draft and is gone from the surface. Press one to return it.
        </p>
      </section>

      <button
        type="button"
        className="h-11 border border-bone/25 font-mono text-caption tracking-wide text-bone"
        onClick={() => {
          void navigator.clipboard.writeText(folio.surface).then(
            () => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1600);
            },
            () => setCopied(false),
          );
        }}
      >
        {copied ? "Copied the living leaf" : "Copy the living leaf"}
      </button>
    </aside>
  );
}
