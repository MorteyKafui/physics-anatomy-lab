import { describe, expect, test } from "bun:test";

import { countTries, offersFix } from "../src/app/lab/coach-tries";

describe("the coach that unsticks", () => {
  test("each time a mistake is raised is a try, counted once per raise", () => {
    let tries = countTries({}, ["pendulum-thread-on-clamp"]);
    expect(tries).toEqual({ "pendulum-thread-on-clamp": 1 });
    tries = countTries(tries, ["pendulum-thread-on-clamp", "pendulum-thread-on-clamp"]);
    expect(tries["pendulum-thread-on-clamp"]).toBe(2);
  });

  test("Fix it for me comes on the second try, for mistakes on the bench only", () => {
    const once = countTries({}, ["timing-count-from-one"]);
    expect(offersFix(once, "timing-count-from-one", true)).toBe(false);
    const twice = countTries(once, ["timing-count-from-one"]);
    expect(offersFix(twice, "timing-count-from-one", true)).toBe(true);
    // A table or graph mistake is fixed in its own cell, not by the coach.
    expect(offersFix(countTries(twice, ["table-heading-unit"]), "table-heading-unit", false)).toBe(
      false,
    );
  });
});
