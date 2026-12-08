"""Rebuild the original 7×9 glyphs for the map bars (requires fonttools)."""
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

PATTERNS = {
    "0": "..###.. .#...#. #.....# #.....# #.....# #.....# #.....# .#...#. ..###..",
    "1": "...#... ..##... .#.#... ...#... ...#... ...#... ...#... ...#... .#####.",
    "2": ".#####. #.....# ......# .....#. ....#.. ...#... ..#.... .#..... #######",
    "3": "######. ......# ......# .....#. ..###.. .....#. ......# ......# ######.",
    "4": "....#.. ...##.. ..#.#.. .#..#.. #...#.. ####### ....#.. ....#.. ....#..",
    "5": "####### #...... #...... ######. ......# ......# ......# #.....# .#####.",
    "6": "..####. .#..... #...... ######. #.....# #.....# #.....# #.....# .#####.",
    "7": "####### ......# .....#. .....#. ....#.. ...#... ...#... ..#.... ..#....",
    "8": ".#####. #.....# #.....# #.....# .#####. #.....# #.....# #.....# .#####.",
    "9": ".#####. #.....# #.....# #.....# .###### ......# ......# .....#. .####..",
    "/": "......# ......# .....#. ....#.. ...#... ..#.... .#..... #...... #......",
}
PIXEL = 98
ADVANCE = 8 * PIXEL
INSET = 49


def glyph(rows):
    pen = TTGlyphPen(None)
    for row, pixels in enumerate(rows):
        assert len(pixels) == 7
        col = 0
        while col < 7:
            if pixels[col] == ".":
                col += 1
                continue
            end = col + 1
            while end < 7 and pixels[end] == "#":
                end += 1
            left, right = INSET + PIXEL * col, INSET + PIXEL * end
            lo, hi = PIXEL * (8 - row), PIXEL * (9 - row)
            pen.moveTo((left, lo))
            pen.lineTo((left, hi))
            pen.lineTo((right, hi))
            pen.lineTo((right, lo))
            pen.closePath()
            col = end
    return pen.glyph()


def build(path):
    names = {char: f"uni{ord(char):04X}" for char in PATTERNS}
    builder = FontBuilder(1000, isTTF=True)
    builder.setupGlyphOrder([".notdef", *names.values()])
    builder.setupCharacterMap({ord(char): name for char, name in names.items()})
    builder.setupGlyf({".notdef": TTGlyphPen(None).glyph(), **{
        names[char]: glyph(pattern.split()) for char, pattern in PATTERNS.items()
    }})
    builder.setupHorizontalMetrics({".notdef": (ADVANCE, 0), **{
        names[char]: (ADVANCE, INSET + PIXEL * min(row.index("#")
                  for row in pattern.split() if "#" in row))
        for char, pattern in PATTERNS.items()
    }})
    builder.setupHorizontalHeader(ascent=940, descent=-60)
    builder.setupNameTable({
        "familyName": "Molelings Map Digits", "styleName": "Regular",
        "fullName": "Molelings Map Digits", "psName": "MolelingsMapDigits",
        "uniqueFontIdentifier": "Molelings Map Digits 1.0",
    })
    builder.setupOS2(sTypoAscender=940, sTypoDescender=-60, usWinAscent=940, usWinDescent=60)
    builder.setupPost(isFixedPitch=1)
    builder.font.recalcTimestamp = False
    builder.font["head"].created = builder.font["head"].modified = 3750000000
    builder.save(path)


if __name__ == "__main__":
    build(Path(__file__).resolve().parents[1] / "src/art/fonts/molelings-map-digits.ttf")
