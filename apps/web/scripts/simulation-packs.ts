/**
 * Which built files belong to one simulation alone (ADR 0066). The service worker leaves them out
 * of what every visitor keeps, and keeps them once that simulation is opened or asked for.
 *
 * Nothing is listed by hand. Next writes, for each page, the files it loads; a file also names the
 * files it loads later (a lazy panel, a stylesheet's pictures). Following those names from every
 * page gives the pages that can ask for each file. A file only one simulation asks for is its own;
 * one that nothing seems to ask for stays with everybody's, so a mistake costs bytes and never a
 * broken page.
 */
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";

const KEPT = /\.(js|css|woff2|woff|png|svg|webp|ico|json)$/;
const FILE_NAME = /[\w.~-]+\.(?:js|css|woff2|woff|png|svg|webp|ico|json)\b/g;

export interface Built {
  /** Each file under .next/static, with its text where it can name others ("" where it cannot). */
  readonly files: ReadonlyMap<string, string>;
  /** Each page's route, with the text of the lists Next wrote for it. */
  readonly pages: ReadonlyMap<string, string>;
}

/** Every file each page can ask for, now or later. */
export function filesByPage({ files, pages }: Built): Map<string, Set<string>> {
  const byName = new Map([...files.keys()].map((f) => [basename(f), f]));
  const named = (text: string) =>
    (text.match(FILE_NAME) ?? []).flatMap((name) => byName.get(name) ?? []);
  const next = new Map([...files].map(([f, text]) => [f, named(text)]));
  return new Map(
    [...pages].map(([route, text]) => {
      const seen = new Set(named(text));
      // A Set's loop reaches what is added to it on the way.
      for (const f of seen) for (const g of next.get(f)!) seen.add(g);
      return [route, seen];
    }),
  );
}

/** Each simulation's own files, by its id. Its loader is its own, though the shelf shows it too. */
export function simulationPacks(built: Built, ids: readonly string[]): Record<string, string[]> {
  const uses = filesByPage(built);
  return Object.fromEntries(
    ids.map((id) => {
      const page = `/simulations/${id}`;
      if (!uses.get(page)?.size) throw new Error(`${page}: the build lists no files for it`);
      const loader = new RegExp(`^${id}-(back|move|front)\\.`);
      const own = [...built.files.keys()].filter((f) => {
        if (loader.test(basename(f))) return true;
        const users = [...uses].filter(([, set]) => set.has(f)).map(([route]) => route);
        return users.length === 1 && users[0] === page;
      });
      return [id, own.sort()];
    }),
  );
}

/** Reads what `next build` wrote. */
export function readBuilt(next: string): Built {
  const files = new Map(
    (readdirSync(join(next, "static"), { recursive: true }) as string[])
      .map((f) => f.replaceAll("\\", "/"))
      .filter((f) => KEPT.test(f))
      .map((f) => [f, /\.(js|css)$/.test(f) ? readFileSync(join(next, "static", f), "utf8") : ""]),
  );
  const paths = JSON.parse(
    readFileSync(join(next, "app-path-routes-manifest.json"), "utf8"),
  ) as Record<string, string>;
  const pages = new Map(
    Object.entries(paths)
      .filter(([entry]) => entry.endsWith("/page"))
      .map(([entry, route]) => {
        const at = join(next, "server/app", entry);
        const lists = [
          `${at}_client-reference-manifest.js`,
          join(at, "build-manifest.json"),
          join(at, "react-loadable-manifest.json"),
        ];
        return [route, lists.map((f) => readFileSync(f, "utf8")).join("\n")];
      }),
  );
  return { files, pages };
}
