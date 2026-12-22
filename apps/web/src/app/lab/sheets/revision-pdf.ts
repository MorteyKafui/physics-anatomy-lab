import { t } from "@pa/i18n";
import { PDFString, type PDFFont, type PDFImage } from "pdf-lib";

import { INK, MUTED } from "../report/pdf";
import type { SheetContent } from "./content";
import { picture, rule, RULE, type Ctx, type Picture } from "./pdf-draw";
import type { RevisionRowContent } from "./revision";

/**
 * The revision sheet as one printed page (design/mockups/RevisionSheet.dc.html), in black and
 * white (D31): high and low are told by an arrow and a word, never by colour. Each "See it" is a
 * link to the lab at that step.
 */

/** The sheet's margin: a little narrower than the other sheets', to keep it to one page. */
const M = 36;
const BODY = 7.6;

/**
 * Characters Noto Sans lacks, drawn as strokes: width and path in ems, from the baseline (y down).
 */
const DRAWN: Record<string, { w: number; path: string; fill?: boolean }> = {
  "√": { w: 0.6, path: "M0.02 -0.34 L0.14 -0.4 L0.3 0 L0.58 -0.84" },
  "↑": { w: 0.56, path: "M0.28 0 L0.28 -0.72 M0.06 -0.48 L0.28 -0.72 L0.5 -0.48" },
  "↓": { w: 0.56, path: "M0.28 -0.72 L0.28 0 M0.06 -0.24 L0.28 0 L0.5 -0.24" },
  "→": { w: 0.96, path: "M0.06 -0.3 L0.88 -0.3 M0.66 -0.52 L0.88 -0.3 L0.66 -0.08" },
  "▶": { w: 0.7, path: "M0.06 -0.68 L0.64 -0.34 L0.06 0 Z", fill: true },
};
/** Every character the sheet draws by hand; the font must have all the others. */
export const DRAWN_CHARACTERS = Object.keys(DRAWN);

const runs = (s: string) => s.split(/([√↑↓→▶])/).filter(Boolean);
const measure = (s: string, font: PDFFont, size: number) =>
  runs(s).reduce((w, r) => w + (DRAWN[r] ? DRAWN[r].w * size : font.widthOfTextAtSize(r, size)), 0);

function lines(s: string, font: PDFFont, size: number, width: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of s.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next, font, size) > width) {
      out.push(line);
      line = word;
    } else line = next;
  }
  return [...out, line];
}

interface Style {
  size?: number;
  bold?: boolean;
  muted?: boolean;
  width?: number;
  right?: boolean;
}

/** Text from the top, as pdf-draw's, with the drawn characters. Returns where the next line goes. */
function write(c: Ctx, s: string, x: number, y: number, o: Style = {}) {
  const size = o.size ?? BODY;
  const font = o.bold ? c.bold : c.regular;
  const color = o.muted ? MUTED : INK;
  const lead = size * 1.3;
  const all = o.width ? lines(s, font, size, o.width) : [s];
  all.forEach((line, i) => {
    let at = o.right ? x - measure(line, font, size) : x;
    const base = c.H - y - size - i * lead;
    for (const r of runs(line)) {
      const d = DRAWN[r];
      if (d) {
        c.page.drawSvgPath(d.path, {
          x: at,
          y: base,
          scale: size,
          ...(d.fill ? { color } : { borderColor: color, borderWidth: o.bold ? 0.1 : 0.065 }),
        });
        at += d.w * size;
      } else {
        c.page.drawText(r, { x: at, y: base, size, font, color });
        at += font.widthOfTextAtSize(r, size);
      }
    }
  });
  return y + all.length * lead;
}

/** Make a box on the page a link. */
function link(c: Ctx, url: string, x: number, y: number, w: number, h: number) {
  const { context } = c.page.doc;
  c.page.node.addAnnot(
    context.register(
      context.obj({
        Type: "Annot",
        Subtype: "Link",
        Rect: [x, c.H - y - h, x + w, c.H - y],
        Border: [0, 0, 0],
        A: { Type: "Action", S: "URI", URI: PDFString.of(url) },
      }),
    ),
  );
}

const heading = (c: Ctx, s: string, x: number, y: number) =>
  write(c, s, x, y, { size: 10.5, bold: true }) + 3;

/** Terms and what they mean, in two columns. */
function terms(
  c: Ctx,
  list: readonly { k: string; v: string }[],
  x: number,
  y: number,
  w: number,
  bold: boolean,
) {
  const indent = Math.max(...list.map((l) => measure(l.k, bold ? c.bold : c.regular, BODY))) + 9;
  let at = y;
  for (const l of list) {
    write(c, l.k, x, at, { bold });
    at = write(c, l.v, x + indent, at, { width: w - indent }) + 1.5;
  }
  return at;
}

const ARROW = { up: "↑ ", down: "↓ ", same: "" } as const;

function tableRow(
  c: Ctx,
  r: RevisionRowContent,
  y: number,
  cols: readonly number[],
  origin: string,
) {
  const end = c.W - M;
  const gap = 10;
  const wide = (i: number) => (cols[i + 1] ?? end) - cols[i]! - gap;
  const top = y + 3;
  let see = top;
  for (const e of r.effects)
    see = write(c, `${ARROW[e.dir]}${e.text}`, cols[0]!, see, {
      bold: e.dir !== "same",
      width: wide(0),
    });
  see = write(c, r.detail, cols[0]!, see, { size: 6.8, muted: true, width: wide(0) });
  const cause = write(c, r.cause, cols[1]!, top, { width: wide(1) });
  const fix = write(c, r.fix, cols[2]!, top, { width: wide(2) });
  const label = t("revision.seeIt", { n: r.n, step: r.stepName });
  const w = measure(label, c.regular, BODY);
  write(c, label, end, top, { right: true });
  rule(c, top + BODY + 2, end - w, end, 0.4);
  link(c, `${origin}${r.href}`, end - w, top - 2, w, BODY + 6);
  const bottom = Math.max(see, cause, fix, top + BODY + 4) + 2;
  rule(c, bottom, M, end, 0.5, RULE);
  return bottom;
}

/** Draws the sheet, and returns where its words end, from the top: the footer's rule is below. */
export function revisionSheet(
  c: Ctx,
  s: SheetContent,
  bench: PDFImage,
  benchPic: Picture,
  graph: PDFImage,
  graphPic: Picture,
  origin: string,
): number {
  const r = s.revision;
  const end = c.W - M;
  const full = end - M;
  // Letter is shorter than A4: its pictures are a little smaller.
  const short = c.H < 800;

  // The name.
  write(c, `${s.number} · ${t("revision.kicker")}`, M, M - 10, { size: 7, muted: true });
  write(c, t("revision.motto"), end, M - 10, { size: 7, muted: true, right: true });
  let y = write(c, s.name, M, M, { size: 19, bold: true });
  y = write(c, r.subtitle, M, y, { size: 8, muted: true, width: full }) + 4;
  rule(c, y, M, end, 1.2);
  y += 7;

  // The formula, with the bench beside it.
  const gap = 18;
  const left = full * 0.56;
  const rx = M + left + gap;
  const rw = end - rx;
  let ly = heading(c, t("revision.formula"), M, y);
  let size = 13;
  while (size > 8 && measure(r.formula, c.regular, size) > left - 16) size -= 0.5;
  let size2 = 9.5;
  while (size2 > 7 && measure(r.formula2, c.regular, size2) > left - 16) size2 -= 0.25;
  const box = ly;
  ly = write(c, r.formula, M + 8, ly + 6, { size });
  ly = write(c, r.formula2, M + 8, ly + 2, { size: size2 }) + 6;
  c.page.drawRectangle({
    x: M,
    y: c.H - ly,
    width: left,
    height: ly - box,
    borderColor: INK,
    borderWidth: 0.8,
  });
  ly = terms(c, r.symbols, M, ly + 5, left, false);

  let ry = heading(c, t("revision.bench"), rx, y);
  const tall = benchPic.height > benchPic.width;
  if (tall) {
    const h = short ? 98 : 112;
    const w = (benchPic.width / benchPic.height) * h;
    picture(c, bench, benchPic, rx, ry, w, h);
    write(c, r.bench, rx + w + 10, ry + 4, { size: 7, muted: true, width: rw - w - 10 });
    ry += h;
  } else {
    const h = Math.min(short ? 84 : 104, (benchPic.height / benchPic.width) * rw);
    picture(c, bench, benchPic, rx, ry, rw, h);
    ry = write(c, r.bench, rx, ry + h + 2, { size: 7, muted: true, width: rw });
  }
  y = Math.max(ly, ry) + 6;

  // What to plot.
  y = heading(c, t("revision.plot"), M, y);
  const gh = short ? 92 : 112;
  const gw = (graphPic.width / graphPic.height) * gh;
  picture(c, graph, graphPic, M, y, gw, gh);
  y = Math.max(y + gh, terms(c, r.plot, M + gw + 14, y + 4, full - gw - 14, true)) + 6;

  // Numbers to remember, three to a row.
  y = heading(c, t("revision.numbers"), M, y);
  const ng = 6;
  const nw = (full - 2 * ng) / 3;
  for (let i = 0; i < r.numbers.length; i += 3) {
    const row = r.numbers.slice(i, i + 3).map((n, j) => {
      const x = M + j * (nw + ng) + 6;
      const width = nw - 12;
      let at = write(c, n.value, x, y + 4, { size: 11, bold: true, width });
      at = write(c, n.label, x, at, { size: 7, width });
      return write(c, n.note, x, at, { size: 6.6, muted: true, width }) + 3;
    });
    const h = Math.max(...row) - y;
    row.forEach((_, j) =>
      c.page.drawRectangle({
        x: M + j * (nw + ng),
        y: c.H - y - h,
        width: nw,
        height: h,
        borderColor: MUTED,
        borderWidth: 0.5,
      }),
    );
    y += h + ng;
  }
  y += 1;

  // If you see this → likely cause → fix.
  y = heading(c, t("revision.table"), M, y);
  const cols = [M, M + full * 0.31, M + full * 0.55, M + full * 0.8] as const;
  write(c, t("revision.col.see"), cols[0], y, { size: 7, bold: true });
  write(c, t("revision.col.cause"), cols[1], y, { size: 7, bold: true });
  write(c, t("revision.col.fix"), cols[2], y, { size: 7, bold: true });
  y = write(c, t("revision.col.practise"), end, y, { size: 7, bold: true, right: true }) + 2;
  rule(c, y, M, end, 0.9);
  for (const row of r.rows.filter((x) => x.changes)) y = tableRow(c, row, y, cols, origin);
  const still = r.rows.filter((x) => !x.changes);
  if (still.length) y = write(c, t("revision.nil"), M, y + 5, { size: 7, bold: true });
  for (const row of still) y = tableRow(c, row, y, cols, origin);
  y += 7;

  // Precautions and sources of error.
  const half = (full - gap) / 2;
  const list = (title: string, items: readonly string[], x: number) => {
    let at = heading(c, title, x, y);
    for (const item of items) {
      write(c, "•", x, at);
      at = write(c, item, x + 8, at, { width: half - 8 }) + 1.5;
    }
    return at;
  };
  y = Math.max(
    list(`${t("revision.precautions")} (${t("revision.precautionsNote")})`, r.precautions, M),
    list(t("revision.sources"), r.sources, M + half + gap),
  );

  const fy = c.H - 30;
  rule(c, fy - 4, M, end, 0.5, RULE);
  write(c, r.foot, M, fy, { size: 6.4, muted: true });
  write(c, t("revision.page", { number: s.number }), end, fy, {
    size: 6.4,
    muted: true,
    right: true,
  });
  return y;
}
