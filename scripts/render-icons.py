#!/usr/bin/env python3
"""Draw the favicon, app icons and share image from the logo grid. No dependencies."""
import pathlib
import struct
import zlib

ROOT = pathlib.Path(__file__).resolve().parents[1] / "assets"
INK, PAPER = (19, 20, 22), (252, 252, 252)

MUG = """
...#........
..#....#....
..#...#.....
...#..#.....
...#...#....
............
.########...
#.......###.
#.......#..#
#.......#..#
#.......#..#
#.......###.
#.......#...
##.....##...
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
                if mark == "#":
                    left = ox + x * size
                    for py in range(oy + y * size, oy + (y + 1) * size):
                        rows[py][left * 3:(left + size) * 3] = bytes(PAPER) * size
    raw = b"".join(b"\0" + bytes(r) for r in rows)

    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))

    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
                     + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))


def app_icon(name, side):
    size = side // 22  # same margins as the original logo
    png(ROOT / "icons" / name, side, side, [(MUG, size, (side - 12 * size) // 2, (side - 15 * size) // 2)])


def logo_svgs():
    path = "".join(f"M{x} {y}h1v1h-1z" for y, line in enumerate(MUG) for x, m in enumerate(line) if m == "#")

    def save(name, box, back=""):
        (ROOT / "icons" / name).write_text(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}" shape-rendering="crispEdges">{back}'
            f'<path fill="#fcfcfc" d="{path}"/></svg>\n', encoding="utf-8", newline="\n")

    save("logo.svg", "0 0 12 15")
    # A 16-cell square puts every cell on whole pixels at 16, 32 and 48 px.
    save("favicon.svg", "-2 0 16 16", '<path fill="#131416" d="M-2 0h16v16h-16z"/>')


logo_svgs()
app_icon("apple-touch-icon.png", 180)
app_icon("icon-192.png", 192)
app_icon("icon-512.png", 512)
# 12 + 5 + 44 cells of 16 px, centred on 1200 x 630.
png(ROOT / "images/og-k4-mug.png", 1200, 630, [(MUG, 16, 112, 187), (WORD, 16, 384, 251)])
