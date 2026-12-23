import { hasMessage } from "@pa/i18n";
import "@pa/i18n/converging-lens";
import "@pa/i18n/method-of-mixtures";
import "@pa/i18n/method-of-mixtures-later";
import "@pa/i18n/method-of-mixtures-solid";
import "@pa/i18n/method-of-mixtures-solid-later";
import "@pa/i18n/ohms-law";
import { describe, expect, test } from "bun:test";

// The guide's shared panels (guide-parts.tsx, lab-work.tsx) put their keys together from the start
// of each experiment's own, which the key's type cannot check. A word that is missing would show
// as its key.
const LABS = {
  "converging-lens": { shelf: "lens", table: ["u", "v"], explain: ["graph", "u", "v", "f"] },
  "converging-lens-pins": { shelf: "lens", table: ["x", "y"], explain: ["graph", "x", "y", "f"] },
  "method-of-mixtures": { shelf: "mixtures", table: [], explain: ["graph", "V", "T", "W"] },
  "method-of-mixtures-solid": { shelf: "mixtures", table: [], explain: ["given"] },
  "ohms-law": {
    shelf: "ohms-law",
    table: ["pj", "i", "v"],
    explain: ["graph", "V", "E", "I", "r"],
  },
};

describe.each(Object.entries(LABS))("%s", (id, { shelf, table, explain }) => {
  test("has every word its guide's shared panels show", () => {
    const own = [
      ...["title", "text", ...explain].map((k) => `explain.${k}`),
      ...["title", "1", "2", "3", "4", "5"].map((k) => `tips.${k}`),
      ...["tabulate", "plot", "analyse"].flatMap((step) => [`${step}.title`, `${step}.why`]),
      "measure.none",
      ...(table.length ? ["caption", ...table].map((k) => `measure.table.${k}`) : []),
    ].map((k) => `experiments.${id}.${k}`);
    const shared = ["bench", "count", "start"].map((k) => `experiments.${shelf}.shelf.${k}`);
    expect([...own, ...shared].filter((k) => !hasMessage(k))).toEqual([]);
  });
});
