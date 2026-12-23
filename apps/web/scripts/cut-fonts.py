"""Cut the site's fonts to what it draws (src/app/fonts.css, ADR 0064).

    uv run --no-project --with fonttools --with brotli python scripts/cut-fonts.py <sources>

<sources> holds the variable fonts as Google Fonts serves them to a browser, the Latin and the
Latin Extended file of each: geist-latin.woff2, geist-latin-ext.woff2, geist-mono-latin.woff2,
geist-mono-latin-ext.woff2, bricolage-latin.woff2 and bricolage-latin-ext.woff2, from
https://fonts.googleapis.com/css2?family=Geist:wght@100..900&family=Geist+Mono:wght@100..900&family=Bricolage+Grotesque:wght@200..800
The outlines, spacing and hinting are not touched: characters, weights and features nothing uses
are left out. Prints each file's size and the unicode-range for fonts.css.
"""

import os
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

OUT = os.path.join(os.path.dirname(__file__), "..", "src", "fonts")
# Geist is drawn at 400 to 700 and Bricolage at 700 and 800. An end moved to a weight between two that
# the designer drew is rounded, which shifts some letters by a pixel: only Geist's lower end, 400,
# is a drawn one, so only what is below it is cut.
WEIGHTS = {"geist": (400, 900), "geist-mono": (400, 900), "bricolage": (200, 800)}
# What the site's own words use, beyond the keyboard. test/web-fonts.test.ts finds any that is missing.
SITE = set(range(0x20, 0x7F)) | {
    ord(c)
    for c in "\u00a0£©°±²³·¹½×÷\u0304\u0308ΓΔΣΩαβγδεηθκλμνξπρστφωᵢ–—‘’“”•…′‹›⁄⁰⁴⁵⁶⁷⁸⁹⁻ⁿ"
    "₀₁₂₃₄₅₆₇₈₉₊₋ₐₕₙ€←↑→↓↵⇥⇧−√∝∞≈≤≥⌃⌘⌥⌫▶✓✗❯"
}
# On by default in a browser, and tabular figures. Not fractions, numerators or proportional figures.
FEATURES = ["kern", "mark", "mkmk", "ccmp", "locl", "liga", "calt", "clig", "rlig", "rvrn", "tnum"]


def ranges(chars):
    out, chars = [], sorted(chars)
    start = end = chars[0]
    for c in [*chars[1:], None]:
        if c is not None and c == end + 1:
            end = c
            continue
        out.append(f"U+{start:X}" if start == end else f"U+{start:X}-{end:X}")
        start = end = c
    return ", ".join(out)


def cut(source, chars, weights, name):
    font = TTFont(source)
    options = subset.Options()
    options.layout_features = FEATURES
    options.notdef_outline = True
    cutter = subset.Subsetter(options)
    # The space stays in every file: a font without one has no line height of its own.
    cutter.populate(unicodes=chars | {0x20})
    cutter.subset(font)
    font = instancer.instantiateVariableFont(font, {"wght": weights}, updateFontNames=False)
    font.flavor = "woff2"
    path = os.path.join(OUT, f"{name}.woff2")
    font.save(path)
    print(f"{name}: {os.path.getsize(path)} bytes\n  {ranges(chars)}")


def main(sources):
    for family, weights in WEIGHTS.items():
        latin = os.path.join(sources, f"{family}-latin.woff2")
        extended = os.path.join(sources, f"{family}-latin-ext.woff2")
        has = set(TTFont(latin).getBestCmap())
        cut(latin, has & SITE, weights, f"{family}-core")
        cut(latin, has - SITE, weights, f"{family}-more")
        cut(extended, set(TTFont(extended).getBestCmap()) - has, weights, f"{family}-names")


if __name__ == "__main__":
    main(sys.argv[1])
