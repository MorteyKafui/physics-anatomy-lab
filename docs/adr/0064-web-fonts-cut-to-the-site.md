# 0064. The web fonts are cut to what the site draws

- Status: proposed (merging the pull request that adds this record accepts it)
- Date: 2026-12-23
- Changes one detail of: [0034](./0034-type-geist-and-bricolage.md). The three typefaces, where each
  is used and how they look are the same. They no longer load through `next/font`

## Context

Every page preloaded three files, 93.3 KB: each typeface's whole Latin alphabet at every weight from
100 (200 for Bricolage) to 900 (800). The site draws Geist and Geist Mono from 400 to 700 and
Bricolage Grotesque at 700 and 800, and uses about 90 characters beyond a keyboard's.

## Decision

- **Each typeface is three files in the repository** (`apps/web/src/fonts`), cut from the files Google
  Fonts serves by `scripts/cut-fonts.py`: `core`, every character the site itself writes, preloaded;
  `more`, the rest of Western European text; and `names`, the rest of the Latin alphabet, for what a
  student types. A browser fetches the last two only when a page has one of their characters.
- **What is left out:** Geist's weights below 400, fractions and proportional figures, and the Cyrillic and
  Vietnamese files, which the offline pack already left out.
- **`font-display` and the fallback faces are unchanged.** They are written out in
  `src/app/fonts.css` as `next/font` made them.

## Consequences

- Geist below 400, or text in a new alphabet, needs the fonts cut again. `test/web-fonts.test.ts` fails if
  a message uses a character that is outside the preloaded files.
- The build no longer asks Google for the fonts, so it works with no connection.
- What a visitor types in Cyrillic or Vietnamese is drawn in the system's font.
