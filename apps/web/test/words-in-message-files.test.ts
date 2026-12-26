import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import ts from "typescript";

/**
 * Every word a visitor reads or hears comes from packages/i18n, so a translation can reach it. This
 * reads the screens' own code and finds words written into it.
 */
const ROOT = join(import.meta.dir, "../../..");
/** The same in every language: the name, file types, a formula, and the faux product's own frame. */
const SAME = /^(Physics Anatomy( · Fig\. 1)?|PNG · SVG · PDF · CSV · XLSX|t \/ min)$/;
const READ_OUT = new Set(["aria-label", "aria-description", "placeholder", "title", "alt"]);

const files = ["apps/web/src", "packages/ui/src", "packages/apparatus/src"].flatMap((folder) =>
  readdirSync(join(ROOT, folder), { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith(".tsx") && !f.includes("stageshow-kit"))
    .map((f) => join(ROOT, folder, f)),
);

const words = (text: string) => /\p{L}{3,}/u.test(text) && !SAME.test(text.trim());

test("no screen has words of its own", () => {
  expect(files.length).toBeGreaterThan(200);
  const found: string[] = [];
  for (const file of files) {
    const code = ts.createSourceFile(
      file,
      readFileSync(file, "utf8"),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    const check = (node: ts.Node, text: string) => {
      if (!words(text)) return;
      const { line } = code.getLineAndCharacterOfPosition(node.getStart());
      found.push(`${relative(ROOT, file).split(sep).join("/")}:${line + 1} ${text.trim()}`);
    };
    const visit = (node: ts.Node) => {
      if (ts.isJsxText(node)) check(node, node.text);
      if (
        ts.isJsxAttribute(node) &&
        READ_OUT.has(node.name.getText()) &&
        node.initializer &&
        ts.isStringLiteral(node.initializer)
      )
        check(node, node.initializer.text);
      ts.forEachChild(node, visit);
    };
    visit(code);
  }
  expect(found).toEqual([]);
});
