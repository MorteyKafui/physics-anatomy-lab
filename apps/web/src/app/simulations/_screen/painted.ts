/**
 * A copy of a drawing that looks the same with no stylesheet: each shape carries the paint it has on
 * the screen. A picture made from it therefore shows what the visitor sees, whatever rules made it so:
 * the real materials (packages/ui materials.css), the page's theme, the line drawing or Lite mode.
 */

/** What a shape takes from the one round it, so it is written only where it changes. */
const INHERITED = [
  "color",
  "fill",
  "fill-opacity",
  "fill-rule",
  "stroke",
  "stroke-width",
  "stroke-opacity",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-dasharray",
  "stroke-dashoffset",
  "paint-order",
  "visibility",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "letter-spacing",
  "text-anchor",
] as const;

/** What a shape has of its own, and the value that is the same as saying nothing. */
const OWN = {
  opacity: "1",
  filter: "none",
  "mix-blend-mode": "normal",
  "clip-path": "none",
  "dominant-baseline": "auto",
  "vector-effect": "none",
  "stop-color": "rgb(0, 0, 0)",
  "stop-opacity": "1",
  translate: "none",
  rotate: "none",
  scale: "none",
} as const;

type Paint = readonly string[];
const inheritedOf = (style: CSSStyleDeclaration): Paint =>
  INHERITED.map((name) => style.getPropertyValue(name));

/** Not drawn themselves, so the browser gives them no display; what is in them is still used. */
const HOLDERS = /^(defs|clipPath|mask|marker|pattern|symbol|linearGradient|radialGradient|filter)$/;

function paint(from: Element, to: Element, around: Paint | undefined) {
  const style = getComputedStyle(from);
  const on = (to as SVGElement).style;
  if (style.display === "none" && !HOLDERS.test(from.localName)) {
    on.setProperty("display", "none");
    return;
  }
  const own = inheritedOf(style);
  INHERITED.forEach((name, i) => {
    if (own[i] !== around?.[i] || from.hasAttribute(name)) on.setProperty(name, own[i]!);
  });
  for (const [name, nothing] of Object.entries(OWN)) {
    const value = style.getPropertyValue(name);
    if (value && (value !== nothing || from.hasAttribute(name))) on.setProperty(name, value);
  }
  const { transform } = style;
  // The page places the outermost drawing on the screen; a picture has its own place for it.
  if (around && transform && transform !== "none") {
    on.setProperty("transform", transform);
    on.setProperty("transform-origin", style.transformOrigin);
    on.setProperty("transform-box", style.getPropertyValue("transform-box"));
  }
  to.removeAttribute("class");
  for (let i = 0; i < from.children.length; i++) paint(from.children[i]!, to.children[i]!, own);
}

/** The copy. The drawing must be on the page, or it has no paint to read. */
export function painted(svg: SVGSVGElement): SVGSVGElement {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  paint(svg, copy, undefined);
  return copy;
}
