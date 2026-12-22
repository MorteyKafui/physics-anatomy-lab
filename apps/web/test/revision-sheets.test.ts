import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

import fontkit from "@pdf-lib/fontkit";
import { PDFDocument } from "pdf-lib";

import { lensSheetContent } from "../src/app/lab/converging-lens/sheets/content";
import { pinsSheetContent } from "../src/app/lab/converging-lens-pins/sheets/content";
import { stepFromLink } from "../src/app/lab/lab-steps";
import { mixturesSheetContent } from "../src/app/lab/method-of-mixtures/sheets/content";
import { solidSheetContent } from "../src/app/lab/method-of-mixtures-solid/sheets/content";
import { ohmsLawSheetContent } from "../src/app/lab/ohms-law/sheets/content";
import { PAPER } from "../src/app/lab/report/pdf";
import { sheetContent } from "../src/app/lab/sheets/content";
import { DRAWN_CHARACTERS, revisionSheet } from "../src/app/lab/sheets/revision-pdf";

const bytes = (name: string) =>
  readFileSync(new URL(`../public/fonts/noto-sans/${name}`, import.meta.url));
const SHEETS = [
  sheetContent(),
  ohmsLawSheetContent(),
  lensSheetContent(),
  pinsSheetContent(),
  mixturesSheetContent(),
  solidSheetContent(),
];
/** Every string a value holds. */
const strings = (v: unknown): string[] =>
  typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : [];

const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

describe("every practical's revision sheet", () => {
  for (const s of SHEETS)
    describe(s.name, () => {
      const all = strings(s.revision);

      test("has a message for every key, and every number in it", () => {
        const bad = all.filter((x) =>
          /\{\w+\}|^(revision|fix|report|experiments)\.|NaN|undefined/.test(x),
        );
        expect(bad).toEqual([]);
        for (const r of s.revision.rows)
          expect(r.href).toBe(`/lab/${s.revision.experiment}?step=${r.step}`);
      });

      test("has only characters the PDF can print", () => {
        const font = fontkit.create(bytes("NotoSans-Regular.ttf")) as unknown as {
          hasGlyphForCodePoint(c: number): boolean;
        };
        const missing = [...new Set(all.join(""))].filter(
          (c) => !DRAWN_CHARACTERS.includes(c) && !font.hasGlyphForCodePoint(c.codePointAt(0)!),
        );
        expect(missing).toEqual([]);
      });

      for (const paper of ["a4", "letter"] as const)
        test(`fits one ${paper} page, bench upright or wide`, async () => {
          const doc = await PDFDocument.create();
          doc.registerFontkit(fontkit);
          const regular = await doc.embedFont(bytes("NotoSans-Regular.ttf"));
          const bold = await doc.embedFont(bytes("NotoSans-Bold.ttf"));
          const png = await doc.embedPng(PIXEL);
          const { width: W, height: H } = PAPER[paper];
          for (const bench of [
            { png: PIXEL, width: 520, height: 1020 },
            { png: PIXEL, width: 640, height: 366 },
          ]) {
            const page = doc.addPage([W, H]);
            const c = { page, W, H, regular, bold };
            const y = revisionSheet(
              c,
              s,
              png,
              bench,
              png,
              { png: PIXEL, width: 468, height: 552 },
              "https://example.test",
            );
            expect(y).toBeLessThan(H - 36);
            expect(page.node.Annots()?.size()).toBe(s.revision.rows.length);
          }
        });
    });
});

describe("a link to a step", () => {
  test("names a step of the lab, or nothing", () => {
    expect(stepFromLink("simple-pendulum", "?step=measure")).toBe("measure");
    expect(stepFromLink("simple-pendulum", "?step=review")).toBeUndefined();
    expect(stepFromLink("simple-pendulum", "")).toBeUndefined();
  });
});
