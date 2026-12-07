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

export function makeImprint(chapter: number, id: string, number: number) {
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = 128;
  const g = sheet.getContext("2d")!;
  const ink = pigments[chapter];
  g.translate(64, 64);
  g.fillStyle = "#fff0cfbf";
  g.beginPath();
  g.arc(0, 0, 59, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = ink;
  for (const [radius, weight] of [[56, 4], [50, 1.5]]) {
    g.lineWidth = weight;
    g.beginPath();
    g.arc(0, 0, radius, 0, Math.PI * 2);
    g.stroke();
  }
  g.fillStyle = ink;
  g.textAlign = "center";
  g.font = "22px VT323, monospace";
  g.fillText("SÀI GÒN", 0, -23);
  g.fillText(String(number).padStart(2, "0"), 0, 39);
  g.fillRect(-28, 30, 13, 2);
  g.fillRect(15, 30, 13, 2);
  g.scale(5, 5);
  drawMapSeal(g, chapter, -5.5, -3.5, ink, id);
  return sheet;
}
