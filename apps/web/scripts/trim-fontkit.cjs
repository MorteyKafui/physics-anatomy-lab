/**
 * A Turbopack loader (next.config.ts) for @pdf-lib/fontkit, which writes our PDFs' fonts. Its build
 * carries the conversion tables of the old Chinese, Japanese and Korean encodings, about a third
 * of its size, to read the names inside fonts made for them. Our PDFs use Noto Sans only, whose
 * names are Unicode, so the tables are left out: the reports are the same and the offline pack is
 * smaller. It stops the build if the library changes shape, so this is never silently lost.
 */
const TABLES = ["shiftjis", "eucjp", "cp936", "gbkAdded", "cp949", "cp950", "big5Added"];

module.exports = function trimFontkit(source) {
  let out = source;
  for (const name of TABLES) {
    const head = `var ${name} = [`;
    const from = out.search(new RegExp(`^var ${name} = \\[\\r?$`, "m"));
    const to = from < 0 ? -1 : out.slice(from).search(/^\];/m);
    if (to < 0) throw new Error(`trim-fontkit: no table ${name}; check @pdf-lib/fontkit's version`);
    out = `${out.slice(0, from)}${head}];${out.slice(from + to + 2)}`;
  }
  return out;
};
