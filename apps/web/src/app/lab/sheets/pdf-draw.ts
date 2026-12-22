import { colour } from "@pa/ui";
import type { PDFFont, PDFImage, PDFPage, RGB } from "pdf-lib";

import { hex, INK, MUTED, wrap } from "../report/pdf";

/** What the print sheets are drawn with: text, rules and pictures, measured from the top. */

export interface Picture {
  png: Uint8Array;
  width: number;
  height: number;
}

export const RULE = hex(colour.paperLine);
export const M = 48;

export interface Ctx {
  page: PDFPage;
  W: number;
  H: number;
  regular: PDFFont;
  bold: PDFFont;
}

/** Text from the top: `y` is the distance from the top of the page to the first line's top. */
export function text(
  c: Ctx,
  s: string,
  x: number,
  y: number,
  o: {
    size?: number;
    bold?: boolean;
    color?: RGB;
    width?: number;
    lead?: number;
    align?: "left" | "right" | "center";
  } = {},
) {
  const size = o.size ?? 9;
  const font = o.bold ? c.bold : c.regular;
  const lead = o.lead ?? size * 1.32;
  const lines = o.width ? wrap(s, font, size, o.width) : [s];
  lines.forEach((line, i) => {
    const w = font.widthOfTextAtSize(line, size);
    const dx = o.align === "right" ? -w : o.align === "center" ? -w / 2 : 0;
    c.page.drawText(line, {
      x: x + dx,
      y: c.H - y - size - i * lead,
      size,
      font,
      color: o.color ?? INK,
    });
  });
  return y + lines.length * lead;
}

export const rule = (c: Ctx, y: number, x0 = M, x1 = c.W - M, thick = 0.5, color = INK) =>
  c.page.drawLine({
    start: { x: x0, y: c.H - y },
    end: { x: x1, y: c.H - y },
    thickness: thick,
    color,
  });

/** Draw a picture inside a box, as large as fits, centred. */
export function picture(
  c: Ctx,
  img: PDFImage,
  p: Picture,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const k = Math.min(w / p.width, h / p.height);
  const dw = p.width * k;
  const dh = p.height * k;
  c.page.drawImage(img, { x: x + (w - dw) / 2, y: c.H - y - (h + dh) / 2, width: dw, height: dh });
}

export function footer(c: Ctx, middle: string, right: string) {
  const y = c.H - M + 14;
  text(c, "Physics Anatomy", M, y, { size: 7, color: MUTED });
  text(c, middle, c.W / 2, y, { size: 7, color: MUTED, align: "center" });
  text(c, right, c.W - M, y, { size: 7, color: MUTED, align: "right" });
}
