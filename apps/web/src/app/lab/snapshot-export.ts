"use client";

import { zipSync } from "fflate";

/**
 * Labelled exports of a snapshot's figure: SVG (sharp at any size), PNG (for a document or a
 * chat) and PDF (to print), and all of them in one ZIP. Everything is made in the browser, so it
 * works with no connection (AGENTS.md rule 5).
 */

/** The presentation properties a class may set on a figure's shapes. */
const PAINT = [
  "fill",
  "fill-opacity",
  "stroke",
  "stroke-width",
  "stroke-opacity",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-dasharray",
  "opacity",
  "font-family",
  "font-size",
  "font-weight",
] as const;

const VAR = /var\((--[\w-]+)\s*(?:,\s*((?:[^()]|\([^()]*\))*))?\)/g;

/** Replace var(--x) with the value it has on an element, or its fallback. */
function resolveVars(value: string, style: CSSStyleDeclaration): string {
  let out = value;
  // Fallbacks may hold var() themselves; a few passes resolve them.
  for (let i = 0; i < 3 && out.includes("var("); i++)
    out = out.replace(VAR, (_, name: string, fallback?: string) => {
      const found = style.getPropertyValue(name).trim();
      return found || (fallback ?? "").trim();
    });
  return out;
}

/**
 * The figure as a standalone SVG file: every colour and font that came from a theme variable is
 * written in, since a file opened on its own has no style sheet.
 */
export function svgText(svg: SVGSVGElement): string {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const originals = [svg, ...svg.querySelectorAll("*")];
  const copies = [copy, ...copy.querySelectorAll("*")];
  originals.forEach((el, i) => {
    const target = copies[i]!;
    const style = getComputedStyle(el);
    for (const attr of [...target.attributes]) {
      if (attr.value.includes("var("))
        target.setAttribute(attr.name, resolveVars(attr.value, style));
    }
    // Figures drawn with the Anatomy kit paint through classes (packages/apparatus figure.css):
    // write what each shape is painted with into the file, since the classes go.
    if (target.hasAttribute("class") && !(el instanceof SVGSVGElement))
      for (const prop of PAINT) {
        const value = style.getPropertyValue(prop);
        if (value && !target.hasAttribute(prop)) target.setAttribute(prop, value);
      }
    target.removeAttribute("class");
  });
  copy.removeAttribute("data-theme");
  copy.removeAttribute("aria-hidden");
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(copy)}`;
}

/** The figure drawn at a scale (2× by default, sharp on a phone and in print), as PNG bytes. */
export async function pngBytes(
  svg: string,
  width: number,
  height: number,
  scale = 2,
  /** In greys, for a sheet that prints in black and white (D31). */
  grey = false,
) {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.width = width;
    image.height = height;
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("The figure could not be drawn."));
      image.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("This browser cannot draw images.");
    ctx.scale(scale, scale);
    ctx.drawImage(image, 0, 0, width, height);
    if (grey) {
      // By hand, not ctx.filter, which Safari lacks. Luma weights as in Rec. 709.
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = pixels.data;
      for (let i = 0; i < d.length; i += 4)
        d[i] = d[i + 1] = d[i + 2] = 0.2126 * d[i]! + 0.7152 * d[i + 1]! + 0.0722 * d[i + 2]!;
      ctx.putImageData(pixels, 0, 0);
    }
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("The figure could not be saved as PNG.");
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    URL.revokeObjectURL(url);
  }
}

const text = (s: string) => new TextEncoder().encode(s);

/** Files into one ZIP. Text is stored as UTF-8. */
export function zipBytes(files: Record<string, Uint8Array | string>): Uint8Array {
  return zipSync(
    Object.fromEntries(
      Object.entries(files).map(([name, data]) => [
        name,
        typeof data === "string" ? text(data) : data,
      ]),
    ),
  );
}

/** Hand the viewer a file to save. */
export function save(data: Uint8Array | string, name: string, type: string) {
  const blob = new Blob([typeof data === "string" ? data : new Uint8Array(data)], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** A table as CSV: headings in the first row, quoted where a cell needs it. */
export function csvText(headings: readonly string[], rows: readonly (readonly string[])[]) {
  // A spreadsheet runs a cell that starts like a formula, and a table may be opened by someone other
  // than its writer. An apostrophe makes it words; a number keeps its sign.
  const plain = (v: string) => (/^[=+\-@\t\r]/.test(v) && Number.isNaN(Number(v)) ? `'${v}` : v);
  const cell = (v: string) => {
    const text = plain(v);
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  // The byte order mark lets a spreadsheet read T² and the other symbols as UTF-8.
  return "﻿" + [headings, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

/** A file name from a figure: "fig-3-simple-pendulum-bench". */
export const fileStem = (fig: number, experiment: string, kind: string) =>
  `fig-${fig}-${experiment}-${kind}`;
