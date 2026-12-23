import { expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// The site's fonts are cut to what it draws (src/app/fonts.css). These hold the cut to the site's
// own words: a new message with a character outside the core would make every visitor to that page
// download a second file.
const APP = join(import.meta.dir, "..");
const CSS = readFileSync(join(APP, "src/app/fonts.css"), "utf8");

const faces = [...CSS.matchAll(/@font-face\s*{([^}]*)}/g)]
  .map(([, body]) => body!)
  .filter((body) => body.includes("url("))
  .map((body) => ({
    family: /font-family: "([^"]+)"/.exec(body)![1]!,
    file: /url\("([^"]+)"\)/.exec(body)![1]!,
    has: [...body.matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/g)].map(
      ([, from, to]) => [parseInt(from!, 16), parseInt(to ?? from!, 16)] as const,
    ),
  }));
const covers = (face: (typeof faces)[number], code: number) =>
  face.has.some(([from, to]) => code >= from && code <= to);
const core = faces.filter((f) => f.file.includes("-core"));
const later = faces.filter((f) => !f.file.includes("-core"));

/** Every character in the site's messages, with one file it is in. */
const words = new Map<number, string>();
const MESSAGES = join(APP, "../../packages/i18n/src");
for (const file of readdirSync(MESSAGES).filter((f) => f.startsWith("en-GB") && f.endsWith(".ts")))
  for (const c of readFileSync(join(MESSAGES, file), "utf8")) words.set(c.codePointAt(0)!, file);

test("each family has a core and two files for later", () => {
  expect(core).toHaveLength(3);
  expect(later).toHaveLength(6);
});

test("everything the site says is in the files it preloads", () => {
  const late = [...words].flatMap(([code, file]) =>
    later
      .filter((f) => covers(f, code))
      .map((f) => `${String.fromCodePoint(code)} (${file}) is in ${f.file}`),
  );
  expect(late).toEqual([]);
});

test("no character is in two files of one family, so a page never downloads it twice", () => {
  for (const a of faces)
    for (const b of faces)
      if (a !== b && a.family === b.family)
        for (const [from, to] of a.has)
          for (let c = from; c <= to; c++) expect(covers(b, c)).toBe(false);
});

test("the three preloaded files stay under 55 KB", () => {
  const bytes = core.reduce((n, f) => n + statSync(join(APP, "src/app", f.file)).size, 0);
  expect(bytes).toBeLessThan(55_000);
});
