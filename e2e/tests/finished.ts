import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, type Page } from "@playwright/test";

import { WEB } from "../playwright.config";

/** Open a finished attempt from the saved ones (ADR 0075), as if it had been done on this device. */
export async function withFinished(page: Page, id: string) {
  const file = fileURLToPath(
    new URL(`../../apps/web/test/saved-attempts/${id}@1.0.0.json`, import.meta.url),
  );
  const saved = JSON.parse(readFileSync(file, "utf8")) as { attempt: { id: string }; events: [] };
  // The lab makes the database the first time it is opened.
  await page.goto(`${WEB}/lab/${id}`);
  await expect(page.getByText(/^Step 1 of 8/).first()).toBeVisible();
  await page.evaluate(
    ([id, { attempt, events }]) =>
      new Promise<void>((done, fail) => {
        const open = indexedDB.open("physics-anatomy");
        open.onerror = () => fail(open.error);
        open.onsuccess = () => {
          const tx = open.result.transaction(["attempts", "events"], "readwrite");
          tx.objectStore("attempts").put(attempt);
          for (const e of events) tx.objectStore("events").put(e);
          tx.onerror = () => fail(tx.error);
          tx.oncomplete = () => {
            open.result.close();
            localStorage.setItem(`pa:attempt:${id}`, attempt.id);
            done();
          };
        };
      }),
    [id, saved] as const,
  );
}

/** Press a step in the bar along the top of the lab. */
export const goToStep = (page: Page, name: string) =>
  page
    .getByRole("button", { name: new RegExp(`^\\d+ ${name}( Done)?$`) })
    .first()
    .click();
