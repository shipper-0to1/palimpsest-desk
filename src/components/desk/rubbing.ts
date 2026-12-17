const BONE = "#e7decc";
const INK = "#1c1612";
const UMBER = "#6a5344";
const FADED = "#8d7d6b";
const WAX = "#8e3222";

function wrap(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  floor: number,
): number {
  const paragraphs = text.split("\n");
  let cursor = y;
  for (const paragraph of paragraphs) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    let line = "";
    for (const word of words) {
      const trial = line ? `${line} ${word}` : word;
      if (ctx.measureText(trial).width > maxWidth && line) {
        ctx.fillText(line, x, cursor);
        cursor += lineHeight;
        line = word;
        if (cursor > floor) return cursor;
      } else {
        line = trial;
      }
    }
    if (line) {
      ctx.fillText(line, x, cursor);
      cursor += lineHeight;
    }
    cursor += lineHeight * 0.35;
    if (cursor > floor) return cursor;
  }
  return cursor;
}

export function downloadRubbing(opts: {
  title: string;
  accession: string;
  underLabel: string;
  under: string;
  surface: string;
}): void {
  const width = 1200;
  const height = 1600;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = BONE;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = WAX;
  ctx.fillRect(100, 96, 3, height - 190);
  ctx.fillStyle = UMBER;
  ctx.font = "500 20px 'IBM Plex Mono', ui-monospace, monospace";
  ctx.fillText(`${opts.accession}   ·   ${opts.underLabel}`, 140, 140);
  ctx.font = "italic 600 28px Fraunces, Palatino, serif";
  ctx.fillText(opts.title, 140, 188);
  ctx.font = "italic 400 32px Fraunces, Palatino, serif";
  ctx.fillStyle = UMBER;
  let y = wrap(ctx, opts.under || "No undertext yet.", 140, 260, 940, 46, 860);
  y += 28;
  ctx.fillStyle = FADED;
  ctx.font = "500 18px 'IBM Plex Mono', ui-monospace, monospace";
  ctx.fillText("LIVING LEAF", 140, y);
  y += 42;
  ctx.fillStyle = INK;
  ctx.font = "500 34px Fraunces, Palatino, serif";
  wrap(ctx, opts.surface || "The living leaf is blank.", 140, y, 940, 48, height - 120);
  ctx.fillStyle = FADED;
  ctx.font = "400 16px 'IBM Plex Mono', ui-monospace, monospace";
  ctx.fillText("Palimpsest  ·  rubbing of a scraped leaf", 140, height - 64);
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = `${opts.accession.toLowerCase()}-rubbing.png`;
  link.click();
}
