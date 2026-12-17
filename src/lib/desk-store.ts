import { create } from "zustand";
import { persist } from "zustand/middleware";
import { canSeal, makeBlank, makeSample, uid, type Folio } from "@/lib/strata";

export type Bore = { ratio: number } | null;

const FALLBACK: Folio = {
  id: "fallback",
  accession: "PLP-000",
  title: "Untitled leaf",
  surface: "",
  strata: [],
  createdAt: 0,
  updatedAt: 0,
};

type DeskData = {
  folios: Folio[];
  activeId: string;
  nextSerial: number;
  leaf: "recto" | "verso";
  lamp: number;
  pinnedId: string | null;
  bore: Bore;
  mute: boolean;
  seenHint: boolean;
};

type DeskActions = {
  setSurface: (text: string) => void;
  setTitle: (title: string) => void;
  seal: () => boolean;
  setLeaf: (leaf: "recto" | "verso") => void;
  setLamp: (lamp: number) => void;
  pinStratum: (id: string, lamp: number) => void;
  setBore: (bore: Bore) => void;
  openFolio: (id: string) => void;
  newFolio: () => void;
  openSample: () => void;
  deleteActive: () => void;
  restoreStratum: (id: string) => void;
  toggleMute: () => void;
  insertWord: (word: string, at: { start: number; end: number } | null) => void;
};

export type DeskState = DeskData & DeskActions;

function patchActive(state: DeskData, patch: (folio: Folio) => Folio): Folio[] {
  return state.folios.map((folio) => (folio.id === state.activeId ? patch(folio) : folio));
}

const SAMPLE_NOW = Date.parse("2026-12-17T10:00:00.000Z");
const sample = makeSample(1, SAMPLE_NOW, true);
const initial: DeskData = {
  folios: [sample],
  activeId: sample.id,
  nextSerial: 2,
  leaf: "verso",
  lamp: 8,
  pinnedId: null,
  bore: null,
  mute: false,
  seenHint: false,
};

export const useDesk = create<DeskState>()(
  persist(
    (set) => ({
      ...initial,
      setSurface: (text) =>
        set((state) => ({
          folios: patchActive(state, (folio) => ({
            ...folio,
            surface: text,
            updatedAt: Date.now(),
          })),
        })),
      setTitle: (title) =>
        set((state) => ({
          folios: patchActive(state, (folio) => ({
            ...folio,
            title: title.slice(0, 80),
            updatedAt: Date.now(),
          })),
        })),
      seal: () => {
        let sealed = false;
        set((state) => {
          const folio = state.folios.find((item) => item.id === state.activeId);
          if (!folio || !canSeal(folio)) return state;
          sealed = true;
          const next: Folio = {
            ...folio,
            updatedAt: Date.now(),
            strata: [...folio.strata, { id: uid(), sealedAt: Date.now(), text: folio.surface }],
          };
          return {
            pinnedId: null,
            folios: state.folios.map((item) => (item.id === folio.id ? next : item)),
          };
        });
        return sealed;
      },
      setLeaf: (leaf) => set({ leaf }),
      setLamp: (lamp) =>
        set({
          lamp: Math.max(0, Math.min(100, lamp)),
          pinnedId: null,
          seenHint: true,
        }),
      pinStratum: (id, lamp) =>
        set((state) => ({
          pinnedId: state.pinnedId === id ? null : id,
          lamp,
          seenHint: true,
        })),
      setBore: (bore) => set({ bore }),
      openFolio: (id) => set({ activeId: id, pinnedId: null, bore: null }),
      newFolio: () =>
        set((state) => {
          const folio = makeBlank(state.nextSerial);
          return {
            folios: [folio, ...state.folios],
            activeId: folio.id,
            nextSerial: state.nextSerial + 1,
            leaf: "recto",
            pinnedId: null,
            bore: null,
          };
        }),
      openSample: () =>
        set((state) => {
          const existing = state.folios.find((folio) => folio.title === "Reading by a Raking Lamp");
          if (existing) return { activeId: existing.id, leaf: "verso", pinnedId: null, bore: null };
          const folio = makeSample(state.nextSerial);
          return {
            folios: [folio, ...state.folios],
            activeId: folio.id,
            nextSerial: state.nextSerial + 1,
            leaf: "verso",
            lamp: 8,
            pinnedId: null,
            bore: null,
          };
        }),
      deleteActive: () =>
        set((state) => {
          const remaining = state.folios.filter((folio) => folio.id !== state.activeId);
          if (!remaining.length) {
            const folio = makeBlank(state.nextSerial);
            return {
              folios: [folio],
              activeId: folio.id,
              nextSerial: state.nextSerial + 1,
              leaf: "recto",
              pinnedId: null,
              bore: null,
            };
          }
          return {
            folios: remaining,
            activeId: remaining[0]?.id ?? state.activeId,
            pinnedId: null,
            bore: null,
          };
        }),
      restoreStratum: (id) =>
        set((state) => {
          const folio = state.folios.find((item) => item.id === state.activeId);
          const stratum = folio?.strata.find((item) => item.id === id);
          if (!folio || !stratum) return state;
          let strata = folio.strata;
          const last = strata[strata.length - 1];
          if (folio.surface.trim() && (!last || last.text !== folio.surface)) {
            strata = [...strata, { id: uid(), sealedAt: Date.now(), text: folio.surface }];
          }
          return {
            leaf: "recto",
            bore: null,
            pinnedId: null,
            folios: state.folios.map((item) =>
              item.id === folio.id
                ? { ...item, strata, surface: stratum.text, updatedAt: Date.now() }
                : item,
            ),
          };
        }),
      toggleMute: () => set((state) => ({ mute: !state.mute })),
      insertWord: (word, at) =>
        set((state) => ({
          folios: patchActive(state, (folio) => {
            const surface = folio.surface;
            let next: string;
            if (!at) {
              const gap = surface.length === 0 || /\s$/.test(surface) ? "" : " ";
              next = `${surface}${gap}${word}`;
            } else {
              const start = Math.max(0, Math.min(surface.length, at.start));
              const end = Math.max(start, Math.min(surface.length, at.end));
              const before = surface.slice(0, start);
              const after = surface.slice(end);
              const lead = before.length > 0 && !/\s$/.test(before) ? " " : "";
              const trail = after.length > 0 && !/^\s/.test(after) ? " " : "";
              next = `${before}${lead}${word}${trail}${after}`;
            }
            return { ...folio, surface: next, updatedAt: Date.now() };
          }),
        })),
    }),
    {
      name: "palimpsest-desk-v1",
      skipHydration: true,
      partialize: (state) => ({
        folios: state.folios,
        activeId: state.activeId,
        nextSerial: state.nextSerial,
        leaf: state.leaf,
        lamp: state.lamp,
        pinnedId: state.pinnedId,
        bore: state.bore,
        mute: state.mute,
        seenHint: state.seenHint,
      }),
    },
  ),
);

export function selectActive(state: DeskState): Folio {
  return state.folios.find((folio) => folio.id === state.activeId) ?? state.folios[0] ?? FALLBACK;
}
