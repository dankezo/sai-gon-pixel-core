// Forward-facing frames of Trích's 112px sprite, measured at the last pixel of bamboo.
const tips = { 0: [90, 10], 2: [100, 10], 3: [101, 19] } as const;
export function fishingLine(
  g: CanvasRenderingContext2D, pose: keyof typeof tips,
  footX: number, footY: number, size: number, floatX: number, floatTop: number, slack: number,
) {
  const [px, py] = tips[pose];
  const x = footX + size * (px / 112 - .5);
  const y = footY + size * (py / 112 - 1);
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo((x + floatX) / 2, (y + floatTop) / 2 + slack, floatX, floatTop);
  g.strokeStyle = "#493d4680";
  g.lineWidth = 1.6;
  g.stroke();
  g.strokeStyle = "#fff0cfdb";
  g.lineWidth = .75;
  g.stroke();
}
