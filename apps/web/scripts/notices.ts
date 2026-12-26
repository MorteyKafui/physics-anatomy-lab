/**
 * Before `next build`: writes public/notices.txt, the licence of everything the site is made of that
 * somebody else wrote. Most of these licences ask for exactly that.
 *
 * The list is read from what is installed: the web app's own dependencies and all of theirs. Tools
 * that only build and test the site are not in it, nor are optional packages: the one the site has is
 * sharp (LGPL-3.0, unchanged), which a host may use to resize pictures and no visitor is sent. Fonts and drawing kits, which no package manager
 * knows about, are named below.
 */
import { existsSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const WEB = join(import.meta.dir, "..");
const ROOT = join(WEB, "../..");

export interface Notice {
  name: string;
  version?: string;
  licence: string;
  /** The licence's own words, with whose copyright it is. */
  text?: string;
}

interface Manifest {
  name: string;
  version?: string;
  license?: string | { type: string };
  licenses?: { type: string }[];
  dependencies?: Record<string, string>;
  author?: string | { name?: string };
}

/** What a package installed for `from` is, looked for as Node does: in each folder above it. */
function folderOf(name: string, from: string): string {
  for (let dir = realpathSync(from); ; dir = dirname(dir)) {
    const folder = join(dir, "node_modules", name);
    if (existsSync(join(folder, "package.json"))) return realpathSync(folder);
    if (dir === dirname(dir)) throw new Error(`${name}, needed by ${from}, is not installed`);
  }
}

function licenceText(folder: string): string | undefined {
  const file = readdirSync(folder).find((f) => /^(licen[cs]e|copying)(\.|-|$)/i.test(f));
  return file && readFileSync(join(folder, file), "utf8").replaceAll("\r\n", "\n").trim();
}

/** Every package the site ships, by name and version, from the web app's dependencies down. */
export function packages(): Notice[] {
  const found = new Map<string, Notice>();
  const seen = new Set<string>();
  const visit = (folder: string) => {
    if (seen.has(folder)) return;
    seen.add(folder);
    const it = JSON.parse(readFileSync(join(folder, "package.json"), "utf8")) as Manifest;
    if (!it.name.startsWith("@pa/")) {
      const licence =
        typeof it.license === "string"
          ? it.license
          : (it.license?.type ?? it.licenses?.map((l) => l.type).join(" OR ") ?? "none given");
      const { name, version } = it;
      const author = typeof it.author === "string" ? it.author : it.author?.name;
      const text = licenceText(folder) ?? (author && `By ${author}`);
      found.set(`${name} ${version}`, { name, version, licence, text });
    }
    for (const name of Object.keys(it.dependencies ?? {})) visit(folderOf(name, folder));
  };
  visit(WEB);
  return [...found.values()].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

const asset = (name: string, licence: string, file: string): Notice => ({
  name,
  licence,
  text: readFileSync(join(ROOT, file), "utf8").replaceAll("\r\n", "\n").trim(),
});

/** Fonts and drawing kits kept in this repository. Add a line with every new one. */
export const assets = (): Notice[] => [
  asset(
    "Geist, Geist Mono and Bricolage Grotesque (fonts)",
    "OFL-1.1",
    "apps/web/src/fonts/OFL.txt",
  ),
  asset("Noto Sans (font, in the PDFs)", "OFL-1.1", "apps/web/public/fonts/noto-sans/OFL.txt"),
  asset("Anatomy (the drawings of the apparatus)", "MIT", "packages/apparatus/kit/LICENSE"),
  asset(
    "Stageshow (the homepage's demos)",
    "MIT",
    "apps/web/src/app/_landing/stageshow-kit/LICENSE",
  ),
];

export function noticesText(notices: readonly Notice[]): string {
  const rule = "-".repeat(72);
  return [
    "PHYSICS ANATOMY: LICENCES OF WHAT IT IS MADE OF",
    "",
    "Physics Anatomy is built with the work of many people who share it freely. Each is listed",
    "here with its licence. The sounds are made by our own code, and the spoken coach uses the",
    "voice of your device.",
    "",
    ...notices.flatMap((n) => [
      rule,
      `${n.name}${n.version ? ` ${n.version}` : ""}`,
      `Licence: ${n.licence}`,
      "",
      ...(n.text ? [n.text, ""] : []),
    ]),
  ].join("\n");
}

if (import.meta.main) {
  const notices = [...assets(), ...packages()];
  writeFileSync(join(WEB, "public/notices.txt"), noticesText(notices));
  console.warn(`notices.txt: ${notices.length} licences`);
}
