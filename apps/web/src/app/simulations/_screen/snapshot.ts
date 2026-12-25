/**
 * A snapshot of the simulation: the apparatus as it is now, with its readings under it, saved as
 * a PNG. Made in the browser from the live drawing, so it works offline.
 */

/** The style rules the drawing needs, copied from the page's own stylesheets. */
function figureStyles(): string {
  const out: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    for (const rule of Array.from(rules)) {
      const text = rule.cssText;
      if (
<<<<<<< HEAD
        /\.(iso|sn-|rt-|hz-|ls-|ms-|pl-|or-|le-|lp-|gs-|gp-|tr-|co-|ru-|dp-|rk-|cb-|ef-|cp-|fw-|mc-|ac-|fl-|is-|pe-|pa-figure)/.test(
=======
        /\.(iso|sn-|rt-|hz-|ls-|ms-|pl-|or-|le-|lp-|gs-|gp-|tr-|co-|ru-|dp-|rk-|cb-|ef-|cp-|fw-|mc-|ac-|fl-|is-|pa-figure)/.test(
>>>>>>> origin/main
          text,
        )
      )
        out.push(text);
    }
  }
  return out.join("\n");
}

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Draw the figure and the lines of text under it on a canvas and return a PNG blob. `theme` is
 * the kit's theme ("dark" or "light"), `background` and `ink` are CSS colours read from the page.
 */
export async function snapshotPng({
  svg,
  layers = [],
  pictures = [],
  title,
  lines,
  background,
  ink,
}: {
  svg: SVGSVGElement;
  /** Drawings laid over `svg` with the same viewBox (a figure's moving parts). */
  layers?: readonly SVGSVGElement[];
  /** Pictures painted behind `svg`, each of which has an empty image in it by the same name. */
  pictures?: readonly HTMLCanvasElement[];
  title: string;
  lines: readonly string[];
  background: string;
  ink: string;
}): Promise<Blob | null> {
  const box = svg.viewBox.baseVal;
  const scale = 2;
  const width = Math.round(box.width);
  const height = Math.round(box.height);
  const clone = svg.cloneNode(true) as SVGSVGElement;
  // A figure may draw its moving parts in a second drawing laid over the first: add them on top.
  for (const layer of layers)
    for (const child of layer.children) clone.appendChild(child.cloneNode(true));
  for (const picture of pictures)
    clone
      .querySelector(`[data-picture="${picture.dataset.pictureOf}"]`)
      ?.setAttribute("href", picture.toDataURL());
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  clone.setAttribute("class", `${clone.getAttribute("class") ?? ""} iso`);
  const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
  style.textContent = figureStyles();
  clone.insertBefore(style, clone.firstChild);
  const xml = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.decoding = "async";
    image.src = url;
    await image.decode();
    const lineHeight = 18;
    const textHeight = 40 + lines.length * lineHeight + 16;
    const canvas = document.createElement("canvas");
    canvas.width = width * scale;
    canvas.height = (height + textHeight) * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.scale(scale, scale);
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height + textHeight);
    ctx.drawImage(image, 0, 0, width, height);
    ctx.fillStyle = ink;
    ctx.font = "600 15px sans-serif";
    ctx.fillText(escape(title).replace(/&amp;/g, "&"), 16, height + 26);
    ctx.font = "12px monospace";
    lines.forEach((line, i) => ctx.fillText(line, 16, height + 48 + i * lineHeight));
    return await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Offer a blob as a download. */
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
