import { describe, expect, test } from "bun:test";

import { byName, inOrder, TOPICS } from "../src/app/_topics/order";
import { CATALOGUE, topicMenu } from "../src/app/experiments/catalogue";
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
    expect(menu.map((m) => m.topic)).toEqual([...TOPICS]);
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
