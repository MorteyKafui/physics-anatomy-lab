import { describe, expect, test } from "bun:test";

import { byName, inOrder, TOPICS } from "../src/app/_topics/order";
import { finds } from "../src/app/_topics/find";
import { BY_NAME, CATALOGUE, topicMenu } from "../src/app/experiments/catalogue";
import { CARDS } from "../src/app/simulations/catalogue";

const sorted = (names: readonly string[]) => [...names].sort(byName);

describe("everything is listed from A to Z", () => {
  test("the topics", () => {
    expect(TOPICS).toEqual([
      "electricity",
      "heat",
      "light",
      "measurement",
      "mechanics",
      "modern",
      "waves",
    ]);
  });

  test("what is in each topic, in every menu", () => {
    const menu = topicMenu();
    // A topic with nothing to open is left out; the rest keep the topics' order.
    const filled = TOPICS.filter(
      (id) => CATALOGUE.some((e) => e.topic === id) || CARDS.some((c) => c.topic === id),
    );
    expect(menu.map((m) => m.topic)).toEqual(filled);
    for (const m of menu) {
      const experiments = m.practicals.map((p) => p.title);
      expect(experiments).toEqual(sorted(experiments));
      const sims = m.simulations?.items.map((s) => s.title) ?? [];
      expect(sims).toEqual(sorted(sims));
    }
  });

  test("the pages by topic, topic by topic", () => {
    for (const list of [CATALOGUE, CARDS]) {
      const places = list.map((x) => TOPICS.indexOf(x.topic));
      expect(places).toEqual([...places].sort((a, b) => a - b));
    }
    expect(CATALOGUE.length).toBeGreaterThan(5);
  });

  test("a list with no topic headings goes by name alone", () => {
    const names = BY_NAME.map((e) => e.title);
    expect(names).toEqual(sorted(names));
    expect(names).toHaveLength(CATALOGUE.length);
  });

  test("a name's The is not counted, and the list given is left as it was", () => {
    const list = [
      { topic: "waves" as const, name: "Ripple tank" },
      { topic: "heat" as const, name: "The method of mixtures" },
      { topic: "heat" as const, name: "Gas in a syringe" },
      { topic: "heat" as const, name: "Newton" },
    ];
    expect(inOrder(list, (x) => x.name).map((x) => x.name)).toEqual([
      "Gas in a syringe",
      "The method of mixtures",
      "Newton",
      "Ripple tank",
    ]);
    expect(list[0]!.name).toBe("Ripple tank");
  });
});

describe("a search", () => {
  const coil = { find: "Magnet and coil Drag a magnet", topicName: "Electricity and magnetism" };
  const lamps = { find: "Lamps in series Join lamps", topicName: "Electricity and magnetism" };
  test("finds by any part of a thing's own words, in any order and any case", () => {
    expect(finds("", lamps)).toBe(true);
    expect(finds("  LAMP ser ", lamps)).toBe(true);
    expect(finds("lamp heat", lamps)).toBe(false);
  });
  test("finds a topic by a whole word of its name or its start, not by the middle of a word", () => {
    for (const typed of ["elec", "electricity", "magnetism", "electricity and magnetism"])
      expect(finds(typed, lamps), typed).toBe(true);
    expect(finds("magnet", lamps)).toBe(false);
    expect(finds("magnet", coil)).toBe(true);
  });
});
