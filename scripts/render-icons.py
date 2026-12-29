#!/usr/bin/env python3
"""Draw the favicon, app icons and share image from the logo grid. No dependencies."""
import pathlib
import struct
import zlib

ROOT = pathlib.Path(__file__).resolve().parents[1] / "assets"
INK, PAPER, COFFEE = (19, 20, 22), (252, 252, 252), (196, 138, 87)

MUG = """
...#........
..#....#....
..#...#.....
...#..#.....
...#...#....
............
.########...
#ooooooo###.
#ooooooo#..#
#ooooooo#..#
#ooooooo#..#
#ooooooo###.
#ooooooo#...
##ooooo##...
.#######....
""".split()
WORD = [
    "#...# #..#. #...# #...# ##### . .#### ###",
    "#..#. #..#. #...# #...# #.... . #.... .#.",
    "#.#.. #..#. #...# #...# #.... . #.... .#.",
    "##... ##### ##### #...# ####. . #.... .#.",
    "#.#.. ...#. #...# #...# #.... . #.... .#.",
    "#..#. ...#. #...# .#.#. #.... . #.... .#.",
    "#...# ...#. #...# ..#.. ##### # .#### ###",
]


def png(path, w, h, art):
    """art: list of (grid, cell size, x, y)."""
    rows = [bytearray(bytes(INK) * w) for _ in range(h)]
    for grid, size, ox, oy in art:
        for y, line in enumerate(grid):
            for x, mark in enumerate(line):
                if mark in "#o":
                    left = ox + x * size
                    for py in range(oy + y * size, oy + (y + 1) * size):
                        rows[py][left * 3:(left + size) * 3] = bytes(PAPER if mark == "#" else COFFEE) * size
    raw = b"".join(b"\0" + bytes(r) for r in rows)

    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))

    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
                     + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))


def app_icon(name, side):
    size = side * 3 // 5 // 15
    png(ROOT / "icons" / name, side, side, [(MUG, size, (side - 12 * size) // 2, (side - 15 * size) // 2)])


def favicon():
    # The steam is left out: at 16 px only the cup is legible.
    def path(mark):
        return "".join(f"M{x + 2} {y - 3}h1v1h-1z" for y, line in enumerate(MUG) for x, m in enumerate(line)
                       if m == mark and y > 5)
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">'
           '<path fill="#131416" d="M1 0h14v1h1v14h-1v1H1v-1H0V1h1z"/>'
           f'<path fill="#c48a57" d="{path("o")}"/><path fill="#fcfcfc" d="{path("#")}"/></svg>\n')
    (ROOT / "icons/favicon.svg").write_text(svg, encoding="utf-8", newline="\n")


favicon()
app_icon("apple-touch-icon.png", 180)
app_icon("icon-192.png", 192)
app_icon("icon-512.png", 512)
# 12 + 5 + 44 cells of 16 px, centred on 1200 x 630.
png(ROOT / "images/og-k4-mug.png", 1200, 630, [(MUG, 16, 112, 187), (WORD, 16, 384, 251)])
