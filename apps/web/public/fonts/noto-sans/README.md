# Noto Sans

`NotoSans-Regular.ttf` and `NotoSans-Bold.ttf` are embedded in the lab report's PDF, so units such
as s⁻² and symbols such as π print as written and the text can be searched and read aloud.

- Source: github.com/notofonts/notofonts.github.io, `fonts/NotoSans/hinted/ttf/` (November 2026),
  subset to Latin, IPA, Greek, punctuation, super- and subscripts, letterlike symbols, arrows,
  maths and shapes, so the offline pack keeps them small (about 150 KB each compressed):

  ```powershell
  uvx --from fonttools pyftsubset NotoSans-Regular.ttf --layout-features='*' --unicodes="U+0000-036F,U+0370-03FF,U+1E00-1EFF,U+2000-22FF,U+25A0-25FF,U+FFFD"
  ```

- Licence: SIL Open Font License 1.1, in `OFL.txt` beside them. © 2022 The Noto Project Authors.
- Noto Sans has no √; the report writes T² = 4π² l ⁄ g instead, and
  `apps/web/test/report-fonts.test.ts` checks every string the report prints has its glyphs.
