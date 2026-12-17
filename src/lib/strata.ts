export type Stratum = {
  id: string;
  sealedAt: number;
  text: string;
};

export type Folio = {
  id: string;
  accession: string;
  title: string;
  surface: string;
  strata: Stratum[];
  createdAt: number;
  updatedAt: number;
};

export type DiffOp =
  | { kind: "same"; text: string }
  | { kind: "del"; text: string }
  | { kind: "ins"; text: string };

const STOP = new Set(
  "the a an and or of to in on for with from by at as is was were be been being it its this that these those not but if then so than into over under about after before between through during without within they them their his her she he you your our was has have had will would can could just only ever what who when where how".split(
    " ",
  ),
);

export function uid(): string {
  return crypto.randomUUID();
}

export function roman(n: number): string {
  if (n <= 0 || n > 39) return String(n);
  const parts: Array<[number, string]> = [
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let rest = n;
  let out = "";
  for (const [value, glyph] of parts) {
    while (rest >= value) {
      out += glyph;
      rest -= value;
    }
  }
  return out;
}

/** Whitespace tokens, with a newline kept as its own token so paragraphs align. */
export function tokenize(text: string): string[] {
  const tokens: string[] = [];
  for (const part of text.split(/(\n+)/)) {
    if (!part) continue;
    if (part.startsWith("\n")) {
      tokens.push("\n");
      continue;
    }
    for (const word of part.split(/\s+/)) {
      if (word) tokens.push(word);
    }
  }
  return tokens;
}

export function contentWords(text: string): string[] {
  return tokenize(text).filter((token) => /\p{L}|\p{N}/u.test(token));
}

export function wordCount(text: string): number {
  return contentWords(text).length;
}

export function normalizeWord(word: string): string {
  return word.toLowerCase().replace(/[^\p{L}\p{N}']/gu, "");
}

export function diffTokens(older: string[], newer: string[]): DiffOp[] {
  const n = older.length;
  const m = newer.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    const row = dp[i];
    const next = dp[i + 1];
    if (!row || !next) continue;
    for (let j = m - 1; j >= 0; j--) {
      row[j] =
        older[i] === newer[j]
          ? (next[j + 1] ?? 0) + 1
          : Math.max(next[j] ?? 0, row[j + 1] ?? 0);
    }
  }
  const ops: DiffOp[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (older[i] === newer[j]) {
      ops.push({ kind: "same", text: newer[j] ?? "" });
      i += 1;
      j += 1;
    } else if ((dp[i + 1]?.[j] ?? 0) >= (dp[i]?.[j + 1] ?? 0)) {
      ops.push({ kind: "del", text: older[i] ?? "" });
      i += 1;
    } else {
      ops.push({ kind: "ins", text: newer[j] ?? "" });
      j += 1;
    }
  }
  while (i < n) {
    ops.push({ kind: "del", text: older[i] ?? "" });
    i += 1;
  }
  while (j < m) {
    ops.push({ kind: "ins", text: newer[j] ?? "" });
    j += 1;
  }
  return ops;
}

export function driftOf(folio: Folio): { added: number; lost: number } {
  const last = folio.strata[folio.strata.length - 1];
  if (!last) {
    return { added: contentWords(folio.surface).length, lost: 0 };
  }
  const ops = diffTokens(tokenize(last.text), tokenize(folio.surface));
  let added = 0;
  let lost = 0;
  for (const op of ops) {
    if (op.text === "\n") continue;
    if (op.kind === "ins") added += 1;
    if (op.kind === "del") lost += 1;
  }
  return { added, lost };
}

export function canSeal(folio: Folio): boolean {
  if (!folio.surface.trim()) return false;
  const last = folio.strata[folio.strata.length - 1];
  return !last || last.text !== folio.surface;
}

export function peaks(count: number): number[] {
  if (count <= 0) return [];
  if (count === 1) return [50];
  return Array.from({ length: count }, (_, index) =>
    Math.round(8 + (index / (count - 1)) * 84),
  );
}

export function revealedIndex(lamp: number, count: number, pin: number | null): number {
  if (count <= 0) return -1;
  if (pin != null && pin >= 0 && pin < count) return pin;
  const marks = peaks(count);
  let best = 0;
  let bestDistance = Infinity;
  marks.forEach((mark, index) => {
    const distance = Math.abs(mark - lamp);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  });
  return best;
}

export function wordAtRatio(text: string, ratio: number): string | null {
  const words = contentWords(text);
  if (!words.length) return null;
  const index = Math.min(words.length - 1, Math.max(0, Math.round(ratio * (words.length - 1))));
  return words[index] ?? null;
}

export function epithet(stratumText: string, surface: string): string {
  const ops = diffTokens(tokenize(stratumText), tokenize(surface));
  const lost: string[] = [];
  for (const op of ops) {
    if (op.kind !== "del" || op.text === "\n") continue;
    const key = normalizeWord(op.text);
    if (key.length < 4 || STOP.has(key)) continue;
    if (!lost.includes(op.text)) lost.push(op.text);
    if (lost.length === 3) break;
  }
  if (!lost.length) return "nothing distinctive was scraped";
  return `scraped ${lost.join(" · ")}`;
}

export type Fossil = { word: string; stratum: number };

export function fossilsOf(folio: Folio): Fossil[] {
  const living = new Set(
    tokenize(folio.surface)
      .map(normalizeWord)
      .filter((word) => word.length > 0),
  );
  const found = new Map<string, Fossil>();
  folio.strata.forEach((stratum, index) => {
    for (const token of tokenize(stratum.text)) {
      const key = normalizeWord(token);
      if (key.length < 4 || STOP.has(key) || living.has(key)) continue;
      const display = token.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, "");
      if (!display) continue;
      found.set(key, { word: display, stratum: index });
    }
  });
  return [...found.values()].sort((a, b) => b.stratum - a.stratum || a.word.localeCompare(b.word));
}

function stratum(text: string, sealedAt: number, id: string): Stratum {
  return { id, sealedAt, text };
}

const SAMPLE_TITLE = "Reading by a Raking Lamp";

const SAMPLE_LAYERS = [
  `A monk scraped the prayer until the calfskin shone. He needed the page for a ledger of grain. The letters did not leave. They sank.

What the knife lifted stayed in the nap, pale as a bruise, waiting.`,
  `A monk scraped the evening prayer until the calfskin almost shone. He needed the page for a ledger of winter grain. The letters did not entirely leave. They sank into the nap of the skin and waited.

What the knife lifted stayed pale as a bruise. A later reader would have to hold the lamp almost flat.`,
  `In the scriptorium a monk scraped an evening prayer until the vellum nearly shone. The page was wanted for a ledger of winter grain. Ink does not agree to vanish. It sinks into the nap and waits for a sideways light.

What the knife thought it had lifted remained as a bruise under the surface. Someone, centuries on, would have to hold a lamp almost flat to the leaf.`,
  `In a cold scriptorium someone scraped an evening prayer until the vellum nearly shone. The leaf was requisitioned for a ledger of winter grain and salt. Ink does not agree to vanish. It settles into the nap of the skin and waits for a lamp held almost flat.

The knife only ever removes the boast of the letter. A bruise of iron remains, and it answers only to light that skims.`,
];

const SAMPLE_SURFACE = `In a cold scriptorium someone scraped the evening prayer until the vellum nearly shone. The leaf had been requisitioned for a ledger of winter grain, salt, and nails. Ink does not agree to disappear. It settles into the nap and waits — sometimes for centuries — for a lamp held almost level with the page.

The knife only ever removes the boast of a letter. What remains is a bruise of iron-gall, and it answers only to light that skims the skin instead of striking it.`;

export function stamp(ms: number): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    hourCycle: "h23",
  }).format(ms);
}

export function makeSample(serial: number, now = Date.now(), stable = false): Folio {
  const createdAt = now - 1000 * 60 * 60 * 5;
  const id = stable ? `folio-${serial}` : uid();
  return {
    id,
    accession: `PLP-${String(serial).padStart(3, "0")}`,
    title: SAMPLE_TITLE,
    surface: SAMPLE_SURFACE,
    strata: SAMPLE_LAYERS.map((text, index) =>
      stratum(
        text,
        createdAt + (index + 1) * 1000 * 60 * 47,
        stable ? `${id}-s${index}` : uid(),
      ),
    ),
    createdAt,
    updatedAt: now - 1000 * 60 * 12,
  };
}

export function makeBlank(serial: number, now = Date.now()): Folio {
  return {
    id: uid(),
    accession: `PLP-${String(serial).padStart(3, "0")}`,
    title: "Untitled leaf",
    surface: "",
    strata: [],
    createdAt: now,
    updatedAt: now,
  };
}

export const SAMPLE_TITLE_MARK = SAMPLE_TITLE;
