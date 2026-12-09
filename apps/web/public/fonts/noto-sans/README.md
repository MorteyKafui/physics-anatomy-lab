# Noto Sans

`NotoSans-Regular.ttf` and `NotoSans-Bold.ttf` are embedded in the lab report's PDF, so units such
as s⁻² and symbols such as π print as written and the text can be searched and read aloud. The
social card uses them too.

- Source: github.com/notofonts/notofonts.github.io, `fonts/NotoSans/hinted/ttf/` (November 2026).
- Licence: SIL Open Font License 1.1, in `OFL.txt` beside them. © 2022 The Noto Project Authors.
- Noto Sans has no √; the report writes T² = 4π² l ⁄ g instead, and
  `apps/web/test/report-fonts.test.ts` checks every string the report prints has its glyphs.

## Subset (December 2026)

The service worker keeps both fonts for offline reports, and whole they were 1.25 MB, the largest
part of the 3 MB offline pack. They are subset to the scripts a report or a student's own words
need, and unhinted (a PDF does not use hinting). Together they are now 378 KB. Kept:

- Latin in full: Basic Latin, Latin-1, Latin Extended A and B, IPA (ɛ ɔ ŋ for Akan, Ewe and Ga),
  Latin Extended Additional, and combining marks (tones).
- Greek, general punctuation, superscripts and subscripts, currency (the cedi ₵), letterlike
  symbols, number forms, arrows, mathematical operators, miscellaneous technical, geometric shapes,
  the ﬁ ligatures and the replacement character.

Dropped: Cyrillic and every other script Noto Sans carries. Nothing in the kept blocks was lost.
To rebuild from the source fonts, with fonttools:

```sh
python -m fontTools.subset NotoSans-Regular.ttf --output-file=NotoSans-Regular.ttf \
  --unicodes="U+0000-024F,U+0250-02FF,U+0300-036F,U+0370-03FF,U+1E00-1EFF,U+2000-206F,U+2070-209F,U+20A0-20CF,U+2100-214F,U+2150-218F,U+2190-21FF,U+2200-22FF,U+2300-23FF,U+25A0-25FF,U+FB00-FB06,U+FFFD" \
  --layout-features='*' --no-hinting --name-IDs='*' --name-legacy --name-languages='*' --notdef-outline
```

(The same for `NotoSans-Bold.ttf`.)
