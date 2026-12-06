const patterns: Record<string, string[]> = {
  camera: [
    "..###...",
    ".######.",
    "##...###",
    "#..#...#",
    "#.###..#",
    "#..#...#",
    "##...###",
    ".######.",
  ],
  flag: [
    "..#####.",
    "..#####.",
    "..####..",
    "..#.....",
    "..#.....",
    "..#.....",
    "..#.....",
  ],
  book: [
    ".###.###",
    "#...#..#",
    "#...#..#",
    "#...#..#",
    "#...#..#",
    "####.###",
  ],
  gear: [
    "...##...",
    ".#.##.#.",
    "#######.",
    ".##..##.",
    ".##..##.",
    "#######.",
    ".#.##.#.",
    "...##...",
  ],
  play: [
    ".#......",
    ".##.....",
    ".####...",
    ".######.",
    ".####...",
    ".##.....",
    ".#......",
  ],
  sun: [
    "...#....",
    ".#...#..",
    "..###...",
    "#.###.#.",
    "..###...",
    ".#...#..",
    "...#....",
  ],
  ticket: [".######.", "##.#..##", ".#.#..#.", "##.#..##", ".######."],
  stamp: [
    "..###...",
    ".#####..",
    "..###...",
    "...#....",
    ".#####..",
    "#######.",
    "........",
    ".#####..",
  ],
  map: [".##..##.", "#..##..#", "#..##..#", "#..##..#", "#..##..#", ".##..##."],
  compass: [
    "..####..",
    ".#....#.",
    "#....#.#",
    "#...##.#",
    "#..##..#",
    "#.#....#",
    ".#....#.",
    "..####..",
  ],
};
export function decorate(root: ParentNode = document) {
  for (const el of root.querySelectorAll<HTMLElement>("i[data-icon]")) {
    if (el.firstChild) continue;
    const key = el.dataset.icon!;
    const c = document.createElement("canvas");
    c.setAttribute("aria-hidden", "true");
    c.width = c.height = 16;
    const g = c.getContext("2d")!;
    if (key === "brand") {
      g.fillStyle = "#2c5242";
      g.fillRect(0, 0, 16, 16);
      g.fillStyle = "#ecce82";
      for (const [x, y, a, b] of [
        [2, 10, 12, 3],
        [4, 7, 2, 3],
        [7, 5, 3, 5],
        [8, 3, 1, 3],
        [11, 8, 2, 2],
        [2, 14, 12, 1],
      ])
        g.fillRect(x, y, a, b);
      g.fillStyle = "#315744";
      for (let x = 3; x < 14; x += 3) g.fillRect(x, 11, 1, 2);
    } else {
      g.fillStyle = getComputedStyle(el).color;
      for (const [y, row] of (patterns[key] ?? patterns.stamp).entries())
        for (let x = 0; x < row.length; x++)
          if (row[x] === "#") g.fillRect(x * 2, y * 2, 2, 2);
    }
    el.append(c);
  }
}
