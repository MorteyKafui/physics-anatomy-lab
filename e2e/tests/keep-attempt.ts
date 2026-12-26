import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import type { Page } from "@playwright/test";

const FOLDER = fileURLToPath(new URL("../../apps/web/test/saved-attempts", import.meta.url));

/**
 * Save the finished attempt a beginner run left on the device, as an attempt file. Only when asked
 * (SAVE_ATTEMPTS=1), once for each new version of an experiment: CI then checks for good that the
 * attempt still opens and still gives the same results (ADR 0075).
 */
export async function keepAttempt(page: Page, experimentId: string) {
  if (!process.env.SAVE_ATTEMPTS) return;
  const { attempt, events } = await page.evaluate(async (id) => {
    const wait = <T>(r: IDBRequest<T>) =>
      new Promise<T>((done, fail) => {
        r.onsuccess = () => done(r.result);
        r.onerror = () => fail(r.error);
      });
    const db = await wait(indexedDB.open("physics-anatomy"));
    const read = db.transaction(["attempts", "events"]);
    const attemptId = localStorage.getItem(`pa:attempt:${id}`)!;
    const held = await Promise.all([
      wait(read.objectStore("attempts").get(attemptId)),
      wait(read.objectStore("events").index("attemptId").getAll(attemptId)),
    ]);
    db.close();
    return {
      attempt: held[0] as { experimentVersion: string },
      events: (held[1] as { seq: number }[]).sort((a, b) => a.seq - b.seq),
    };
  }, experimentId);
  mkdirSync(FOLDER, { recursive: true });
  const file = { format: "physics-anatomy/attempt", version: 1, attempt, events };
  writeFileSync(
    join(FOLDER, `${experimentId}@${attempt.experimentVersion}.json`),
    `${JSON.stringify(file)}\n`,
  );
}
