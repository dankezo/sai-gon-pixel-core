type Context = CanvasRenderingContext2D;
const materials = [
  ["#eec698", "#bd927b", "#ffe4b0", "#896967", "#645c65", "#484758"],
  ["#d29583", "#a96563", "#ffce86", "#754859", "#544560", "#38364d"],
  ["#786689", "#4a496d", "#b4999e", "#36304c", "#343458", "#21243f"],
  ["#edb988", "#ba8371", "#ffe1a6", "#916056", "#705a5b", "#53464c"],
  ["#d69885", "#a16a75", "#ffd59c", "#784f68", "#575372", "#42425f"],
];
export function street(
  c: Context,
  w: number,
  h: number,
  cam: number,
  y: number,
  ch: number,
  t: number,
) {
  const [stone, joint, edge, lip, tar, gutter] = materials[ch];
  const block = (
    x: number,
    dy: number,
    width: number,
    height: number,
    color: string,
  ) => {
    c.fillStyle = color;
    c.fillRect(x, y + dy, width, height);
  };
  block(0, -32, w, 40, stone);
  block(0, -32, w, 4, lip);
  block(0, -28, w, 3, joint);
  const rows = [-25, -19, -11, -2, 8];
  for (let r = 0; r < 4; r++) {
    const top = rows[r],
      height = rows[r + 1] - top;
    block(0, top, w, 1, joint);
    const size = 21 + r * 5;
    for (let i = Math.floor(cam / size) - 1; i <= (cam + w) / size; i++) {
      const x = i * size - cam + (r % 2) * 12;
      block(x, top, 1, height, joint);
      c.globalAlpha = 0.46;
      block(x + 1, top + 1, size - 1, 1, edge);
      c.globalAlpha = 0.09;
      if ((i * 3 + r) % 5 === 0)
        block(x + 1, top + 1, size - 1, height - 1, lip);
      c.globalAlpha = 1;
    }
  }
  block(0, 8, w, h - y, tar);
  block(0, 8, w, 8, gutter);
  block(0, 7, w, 5, lip);
  for (let x = -(cam % 29); x < w; x += 29) {
    block(x, 6, 28, 2, edge);
    block(x, 8, 28, 3, joint);
  }
  for (let x = -(cam % 192); x < w; x += 192) {
    block(x, 12, 29, 5, lip);
    for (let j = 1; j < 28; j += 3) block(x + j, 13, 2, 3, gutter);
  }
  for (let x = -(cam % 93); x < w; x += 93) {
    c.globalAlpha = 0.55;
    block(x, 34, 39, 2, edge);
    c.globalAlpha = 1;
  }
  for (let i = Math.floor(cam / 13); i < (cam + w) / 13 + 2; i++) {
    const x = i * 13 - cam - 16,
      dy = 18 + (Math.abs(i * 37) % Math.max(1, h - y - 18));
    c.globalAlpha = 0.12 + 0.09 * Math.sin(t + i);
    block(x, dy, 2 + ((i * 17) % 16), 1, i % 3 ? edge : gutter);
  }
  c.globalAlpha = 1;
}
