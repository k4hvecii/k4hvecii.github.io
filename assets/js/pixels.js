// Pixel drawing: the mug, the icons and the 5x7 heading font all share one grid.
const Pixels = (() => {
  const NS = "http://www.w3.org/2000/svg";

  // Seven rows per letter, "#" is a filled cell.
  const FONT = {
    A: ".###. #...# #...# ##### #...# #...# #...#", B: "####. #...# #...# ####. #...# #...# ####.",
    C: ".#### #.... #.... #.... #.... #.... .####", D: "####. #...# #...# #...# #...# #...# ####.",
    E: "##### #.... #.... ####. #.... #.... #####", F: "##### #.... #.... ####. #.... #.... #....",
    G: ".#### #.... #.... #..## #...# #...# .####", H: "#...# #...# #...# ##### #...# #...# #...#",
    I: "### .#. .#. .#. .#. .#. ###", J: "..### ...#. ...#. ...#. ...#. #..#. .##..",
    K: "#...# #..#. #.#.. ##... #.#.. #..#. #...#", L: "#.... #.... #.... #.... #.... #.... #####",
    M: "#...# ##.## #.#.# #.#.# #...# #...# #...#", N: "#...# ##..# ##..# #.#.# #..## #..## #...#",
    O: ".###. #...# #...# #...# #...# #...# .###.", P: "####. #...# #...# ####. #.... #.... #....",
    Q: ".###. #...# #...# #...# #.#.# #..#. .##.#", R: "####. #...# #...# ####. #.#.. #..#. #...#",
    S: ".#### #.... #.... .###. ....# ....# ####.", T: "##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..",
    U: "#...# #...# #...# #...# #...# #...# .###.", V: "#...# #...# #...# #...# #...# .#.#. ..#..",
    W: "#...# #...# #...# #.#.# #.#.# ##.## #...#", X: "#...# #...# .#.#. ..#.. .#.#. #...# #...#",
    Y: "#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..", Z: "##### ....# ...#. ..#.. .#... #.... #####",
    0: ".###. #...# #...# #...# #...# #...# .###.", 1: ".#. ##. .#. .#. .#. .#. ###",
    2: "####. ....# ....# .###. #.... #.... #####", 3: "####. ....# ....# .###. ....# ....# ####.",
    4: "#..#. #..#. #..#. ##### ...#. ...#. ...#.", 5: "##### #.... #.... ####. ....# ....# ####.",
    6: ".###. #.... #.... ####. #...# #...# .###.", 7: "##### ....# ...#. ..#.. ..#.. ..#.. ..#..",
    8: ".###. #...# #...# .###. #...# #...# .###.", 9: ".###. #...# #...# .#### ....# ....# .###.",
    ".": ". . . . . . #", ",": ".. .. .. .. .. .# #.", "'": "# # . . . . .", "%": "##..# ##..# ...#. ..#.. .#... #..## #..##",
    "-": "... ... ... ### ... ... ...",
  };
  // Marks sit in the two rows above (-2, -1) or below (7, 8) the letter.
  const MARKS = {
    "İ": ["I", [[1, -2]]], "Ö": ["O", [[1, -2], [3, -2]]], "Ü": ["U", [[1, -2], [3, -2]]],
    "Ğ": ["G", [[1, -2], [4, -2], [2, -1], [3, -1]]], "Ş": ["S", [[2, 7], [1, 8]]], "Ç": ["C", [[2, 7], [1, 8]]],
  };

  const ICONS = {
    flask: "...######... ....#..#.... ....#..#.... ....#..#.... ...#....#... ...#....#... ..#......#.. ..#.####.#.. .#.######.#. .#.######.#. .#........#. ..########..",
    yhmod: ".....##..... ...##..##... .##......##. .#........#. .#......#.#. .#.....#..#. .#.#..#...#. .#..##....#. ..#......#.. ..#......#.. ...##..##... .....##.....",
    "yh-ticket": "............ ............ ############ #......#...# #.####.....# .#.....#..#. .#........#. #.####.#...# #..........# ############ ............ ............",
    "vps-control": "############ #..........# #.#.#..###.# #..........# ############ #..........# #.#.#..###.# #..........# ############ .....##..... .....##..... ..########..",
    file: ".########... .#......##.. .#......###. .#........#. .#..#..#..#. .#.#....#.#. .#.#....#.#. .#..#..#..#. .#........#. .#........#. .#........#. .##########.",
    window: "############ #.#.#......# ############ #..........# #.####.###.# #.#..#.....# #.#..#.###.# #.####.....# #......###.# #..........# ############ ............",
  };
  const REPO_ICONS = { "k4hvecii.github.io": "window" };

  // The logo, cell for cell (12 x 15). Steam alternates between two frames.
  const MUG = "............ ............ ............ ............ ............ ............ .########... #.......###. #.......#..# #.......#..# #.......#..# #.......###. #.......#... ##.....##... .#######....";
  const STEAM = [
    [[3, 0], [2, 1], [2, 2], [3, 3], [3, 4], [7, 1], [6, 2], [6, 3], [7, 4]],
    [[2, 0], [3, 1], [3, 2], [2, 3], [2, 4], [6, 1], [7, 2], [7, 3], [6, 4]],
  ];
  // Fill order: bottom row up, each row from the centre out.
  const INSIDE = [];
  for (let y = 13; y > 6; y--) for (const x of [4, 3, 5, 2, 6, 1, 7]) if (!(y === 13 && (x === 1 || x === 7))) INSIDE.push([x, y]);

  const cells = (grid) => grid.split(" ").flatMap((row, y) => [...row].flatMap((c, x) => (c === "#" ? [[x, y]] : [])));
  const path = (points) => points.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join("");

  function el(name, attrs = {}) {
    const node = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    return node;
  }
  function canvas(box, className) {
    return el("svg", { viewBox: box, class: className, "shape-rendering": "crispEdges", "aria-hidden": "true" });
  }

  function word(text) {
    const points = [];
    let x = 0;
    for (const char of text) {
      const [base, marks] = MARKS[char] || [char, []];
      const glyph = FONT[base];
      if (!glyph) continue;
      points.push(...cells(glyph).map(([cx, cy]) => [x + cx, cy]), ...marks.map(([mx, my]) => [x + mx, my]));
      x += glyph.indexOf(" ") + 1;
    }
    const width = Math.max(1, x - 1);
    const svg = canvas(`0 -2 ${width} 11`, "pixel-word");
    svg.style.setProperty("--w", width);
    svg.append(el("path", { d: path(points), fill: "currentColor" }));
    return svg;
  }

  // Keeps the real text for screen readers and search, shows the pixel version.
  function setText(node, text, lang) {
    const label = document.createElement("span");
    label.className = "sr-only";
    label.textContent = text;
    node.replaceChildren(label, ...text.toLocaleUpperCase(lang).split(/\s+/).filter(Boolean).map(word));
  }

  function icon(name) {
    const svg = canvas("-2 -2 16 16", "pixel-icon");
    svg.append(el("path", { d: path(cells(ICONS[name] || ICONS[REPO_ICONS[name]] || ICONS.file)), fill: "currentColor" }));
    return svg;
  }

  // One entry in `pours` is one coffee pixel; the newest ones sit on top.
  function mug(pours, onPoint) {
    const svg = canvas("0 0 12 15", "mug");
    pours.slice(-INSIDE.length).forEach((day, i) => {
      const [x, y] = INSIDE[i];
      const cell = el("rect", { x, y, width: 1, height: 1, class: "coffee" });
      cell.style.animationDelay = `${200 + i * 26}ms`;
      cell.dataset.day = day;
      svg.append(cell);
    });
    svg.append(el("path", { d: path(cells(MUG)), fill: "currentColor" }));
    STEAM.forEach((frame, i) => svg.append(el("path", { d: path(frame), fill: "currentColor", class: `steam steam--${i}` })));
    const point = (event) => {
      const day = event.target.dataset?.day || null;
      svg.querySelectorAll(".coffee").forEach((c) => c.classList.toggle("is-dim", Boolean(day) && c.dataset.day !== day));
      onPoint(day);
    };
    svg.addEventListener("pointerover", point);
    svg.addEventListener("pointerleave", () => point({ target: svg }));
    return svg;
  }

  return { setText, icon, mug, capacity: INSIDE.length };
})();
