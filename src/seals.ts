import { drawMapSeal } from "./world";
const pigments = [
  "#825133",
  "#a4493e",
  "#42667d",
  "#456a49",
  "#8e4e67",
  "#a0653b",
];
export function drawSeal(
  g: CanvasRenderingContext2D,
  n: number,
  x: number,
  y: number,
  color = pigments[n],
  locationId = "",
) {
  if (n === 5) {
    const palm = [
      "..##.##....",
      ".##.#.##.##",
      "...###...##",
      ".##.##.....",
      "....#......",
      "...##...##.",
      "..#######..",
    ];
    g.fillStyle = color;
    palm.forEach((row, j) =>
      [...row].forEach((mark, i) => {
        if (mark === "#") g.fillRect(x + i, y + j, 1, 1);
      }),
    );
  } else drawMapSeal(g, n, x, y, color, locationId);
}
export function sealIcon(ch: number, locationId = "") {
  const el = document.createElement("canvas");
  el.width = 15;
  el.height = 11;
  el.className = "seal-icon";
  el.setAttribute("aria-hidden", "true");
  if (locationId) el.dataset.site = locationId;
  drawSeal(el.getContext("2d")!, ch, 2, 2, pigments[ch], locationId);
  return el;
}
