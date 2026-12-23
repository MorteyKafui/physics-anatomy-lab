/**
 * The shadows of the parts on a bench are drawn on the bench itself (figures/bench.mjs), each marked
 * with its part. This keeps the shadows of the parts that are there and takes away the rest, so a
 * bench being built never shows the shadow of something that is still on the shelf. A part lifted off
 * the bench (`lifted`) keeps the soft shadow it throws and loses the dark line where it touched.
 */
export function shadowsOf(svg: string, has: (part: string) => boolean, lifted = false): string {
  return svg.replace(
    /<g class="pa-shadow" data-shadow="([\w-]+)">(.*?)<\/g>/g,
    (group, part: string) =>
      !has(part) ? "" : lifted ? group.replace(/<path class="pa-touch"[^>]*\/>/g, "") : group,
  );
}
