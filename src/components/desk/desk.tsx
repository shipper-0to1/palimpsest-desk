import { useEffect, useState } from "react";
import { downloadRubbing } from "@/components/desk/rubbing";
import { playSeal } from "@/components/desk/audio";
import { Recto } from "@/components/desk/recto";
import { Verso } from "@/components/desk/verso";
import { Instruments } from "@/components/desk/instruments";
import { selectActive, useDesk } from "@/lib/desk-store";
import { revealedIndex, roman, stamp, wordCount } from "@/lib/strata";

export function Desk() {
  const [confirmScrap, setConfirmScrap] = useState(false);

  const leaf = useDesk((state) => state.leaf);
  const setLeaf = useDesk((state) => state.setLeaf);
  const mute = useDesk((state) => state.mute);
  const toggleMute = useDesk((state) => state.toggleMute);
  const folios = useDesk((state) => state.folios);
  const activeId = useDesk((state) => state.activeId);
  const openFolio = useDesk((state) => state.openFolio);
  const newFolio = useDesk((state) => state.newFolio);
  const openSample = useDesk((state) => state.openSample);
  const deleteActive = useDesk((state) => state.deleteActive);
  const setLamp = useDesk((state) => state.setLamp);
  const lamp = useDesk((state) => state.lamp);
  const pinnedId = useDesk((state) => state.pinnedId);
  const folio = useDesk(selectActive);

  useEffect(() => {
    void useDesk.persist.rehydrate();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      const typing =
        target instanceof HTMLElement &&
        (target.tagName === "TEXTAREA" ||
          (target.tagName === "INPUT" && (target as HTMLInputElement).type !== "range"));
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        event.preventDefault();
        const state = useDesk.getState();
        const did = state.seal();
        if (did && !state.mute) playSeal();
        return;
      }
      if (typing) return;
      if (event.key === "v" || event.key === "V") setLeaf("verso");
      if (event.key === "r" || event.key === "R") setLeaf("recto");
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        if (target instanceof HTMLInputElement && target.type === "range") return;
        event.preventDefault();
        const delta = event.key === "ArrowLeft" ? -4 : 4;
        setLamp(useDesk.getState().lamp + delta);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setLamp, setLeaf]);

  const pin = pinnedId ? folio.strata.findIndex((item) => item.id === pinnedId) : -1;
  const focus = revealedIndex(lamp, folio.strata.length, pin >= 0 ? pin : null);
  const under = focus >= 0 ? folio.strata[focus] : null;
  const hasSample = folios.some((item) => item.title === "Reading by a Raking Lamp");

  return (
    <main className="min-h-dvh bg-desk text-bone">
      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-end justify-between gap-4 px-4 pt-6 pb-4 lg:px-6">
        <div>
          <p className="font-mono text-caption tracking-widest text-bone/60">CONSERVATION DESK</p>
          <h1 className="font-serif text-4xl leading-none text-balance">Palimpsest</h1>
          <p className="mt-2 max-w-md font-serif text-base text-balance text-bone/70">
            Sentences with a geological record. Seal a draft, then rake a lamp across what you
            scraped away.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="tablist" aria-label="Side of the leaf" className="flex border border-bone/25">
            <button
              type="button"
              role="tab"
              aria-selected={leaf === "recto"}
              className={tabClass(leaf === "recto")}
              onClick={() => setLeaf("recto")}
            >
              Recto
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={leaf === "verso"}
              className={tabClass(leaf === "verso")}
              onClick={() => setLeaf("verso")}
            >
              Verso
            </button>
          </div>
          <button
            type="button"
            className="h-11 border border-bone/25 px-3 font-mono text-caption tracking-wide text-bone"
            aria-pressed={mute}
            onClick={toggleMute}
          >
            {mute ? "Sound off" : "Sound on"}
          </button>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 pb-16 lg:grid-cols-[15rem_minmax(0,1fr)_18rem] lg:px-6">
        <aside className="min-w-0 lg:sticky lg:top-6 lg:self-start">
          <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {folios.map((item) => {
              const on = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setConfirmScrap(false);
                    openFolio(item.id);
                  }}
                  aria-current={on ? "true" : undefined}
                  className={
                    on
                      ? "flex w-56 shrink-0 flex-col items-start gap-1 border border-wax bg-bone px-3 py-3 text-left text-ink lg:w-full"
                      : "flex w-56 shrink-0 flex-col items-start gap-1 border border-bone/20 px-3 py-3 text-left text-bone lg:w-full"
                  }
                >
                  <span className="font-mono text-caption tracking-wide">{item.accession}</span>
                  <span className="font-serif text-base leading-snug">{item.title}</span>
                  <span
                    className={
                      on ? "font-mono text-caption text-umber" : "font-mono text-caption text-bone/50"
                    }
                  >
                    {item.strata.length} sealed
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex flex-col gap-2">
            <button
              type="button"
              className="h-11 border border-bone/25 font-serif text-base text-bone"
              onClick={() => {
                setConfirmScrap(false);
                newFolio();
              }}
            >
              New leaf
            </button>
            {!hasSample ? (
              <button
                type="button"
                className="h-11 border border-bone/25 font-serif text-base text-bone"
                onClick={() => {
                  setConfirmScrap(false);
                  openSample();
                }}
              >
                Open the sample leaf
              </button>
            ) : null}
            {confirmScrap ? (
              <button
                type="button"
                className="h-11 bg-wax font-serif text-base text-bone"
                onClick={() => {
                  deleteActive();
                  setConfirmScrap(false);
                }}
              >
                Scrap {folio.accession} — confirm
              </button>
            ) : (
              <button
                type="button"
                className="h-11 font-serif text-base text-bone/70"
                onClick={() => setConfirmScrap(true)}
              >
                Scrap this leaf
              </button>
            )}
          </div>
        </aside>

        <article className="sheet relative min-w-0">
          <div className="fiber pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="relative flex items-baseline justify-between gap-3 border-b border-rule pb-4">
            <p className="font-mono text-caption tracking-widest text-iron">{folio.accession}</p>
            <p className="font-mono text-caption text-iron">
              {leaf === "recto" ? "RECTO · WRITE" : "VERSO · READ BY LIGHT"}
            </p>
          </div>
          <div className="relative mt-6 border-l-2 border-wax pl-5">
            {leaf === "verso" ? (
              <h2 className="mb-6 font-serif text-2xl text-balance text-ink">{folio.title}</h2>
            ) : null}
            {leaf === "recto" ? <Recto folio={folio} /> : <Verso folio={folio} />}
          </div>
          <footer className="relative mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4">
            <p className="font-mono text-caption text-iron">
              {wordCount(folio.surface)} words
              {folio.strata.length
                ? ` · last seal ${stamp(folio.strata[folio.strata.length - 1]?.sealedAt ?? folio.updatedAt)} UTC`
                : " · unsealed"}
            </p>
            <button
              type="button"
              className="h-11 px-3 font-mono text-caption tracking-wide text-iron"
              onClick={() =>
                downloadRubbing({
                  title: folio.title,
                  accession: folio.accession,
                  underLabel: under ? `STRATUM ${roman(focus + 1)}` : "NO STRATUM",
                  under: under?.text ?? "",
                  surface: folio.surface,
                })
              }
            >
              Take a rubbing
            </button>
          </footer>
          <p className="relative mt-3 hidden font-mono text-caption text-iron sm:block">
            ⌘↵ seals · R recto · V verso · arrows move the lamp
          </p>
        </article>

        <Instruments folio={folio} />
      </div>
    </main>
  );
}

function tabClass(on: boolean): string {
  return on
    ? "h-11 bg-bone px-4 font-serif text-base text-ink"
    : "h-11 px-4 font-serif text-base text-bone";
}
