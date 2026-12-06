import { drawMapSeal } from "./world";
const pigments = ["#825133", "#a4493e", "#42667d", "#456a49", "#8e4e67"];
export function drawSeal(
  g: CanvasRenderingContext2D,
  n: number,
  x: number,
  y: number,
  color = pigments[n],
) {
  drawMapSeal(g, n, x, y, color);
}
export function sealIcon(ch: number) {
  const el = document.createElement("canvas");
  el.width = 15;
  el.height = 11;
  el.className = "seal-icon";
  el.setAttribute("aria-hidden", "true");
  drawSeal(el.getContext("2d")!, ch, 2, 2);
  return el;
}
