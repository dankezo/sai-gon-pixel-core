type Context = CanvasRenderingContext2D;
const materials = [
  ["#eec698", "#bd927b", "#ffe4b0", "#896967", "#645c65", "#484758"],
  ["#d29583", "#a96563", "#ffce86", "#754859", "#544560", "#38364d"],
  ["#786689", "#4a496d", "#b4999e", "#36304c", "#343458", "#21243f"],
  ["#edb988", "#ba8371", "#ffe1a6", "#916056", "#705a5b", "#53464c"],
  ["#d69885", "#a16a75", "#ffd59c", "#784f68", "#575372", "#42425f"],
];
const paving: Record<string, string[]> = {
  nguyenhue: ["#adb1b4", "#858495", "#e3d2c0", "#6c6b80", "#8b8793", "#626074"],
  duongsach: ["#cbac82", "#9f876b", "#ecd8a8", "#806f5c", "#7f8076", "#5b655e"],
  haosiphuong: [
    "#b99a84",
    "#967d70",
    "#d5c5a7",
    "#776967",
    "#727673",
    "#585e5d",
  ],
  caphe42: ["#968494", "#6f667e", "#d6b6ad", "#5b5269", "#49465c", "#373449"],
  bachdang: ["#65758c", "#465770", "#a4adb2", "#3f4b68", "#34435b", "#26334c"],
  hoconrua: ["#af9090", "#897281", "#dcbaab", "#776177", "#655a6f", "#514757"],
  buivien: ["#988395", "#77637b", "#c5aaa9", "#65536c", "#41394f", "#383048"],
};
function paintPaving(
  c: Context,
  w: number,
  h: number,
  cam: number,
  y: number,
  ch: number,
  id = "",
) {
  const [stone, joint, edge, lip, tar, gutter] = paving[id] ?? materials[ch];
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
    const size =
      (id === "nguyenhue" ? 39 : id === "haosiphuong" ? 15 : 21) + r * 5;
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
}
// Cache the static paving in world coordinates. A margin keeps partial bricks and
// drain covers identical on either side of each tile boundary.
const tileWidth = 512, margin = 192;
const tiles = new Map<number, HTMLCanvasElement>();
let tileMaterial = "";
export function street(c: Context, w: number, h: number, cam: number, y: number, ch: number, t: number, id = "") {
  const height = h - y + 32;
  const material = ch + "/" + id + "/" + height;
  if (material !== tileMaterial) { tiles.clear(); tileMaterial = material; }
  const first = Math.floor(cam / tileWidth), end = Math.ceil((cam + w) / tileWidth);
  for (const key of tiles.keys()) if (key < first - 1 || key > end) tiles.delete(key);
  for (let n = first; n < end; n++) {
    let tile = tiles.get(n);
    if (!tile) {
      tile = document.createElement("canvas");
      tile.width = tileWidth + margin;
      tile.height = height;
      paintPaving(tile.getContext("2d")!, tile.width, height, n * tileWidth - margin, 32, ch, id);
      tiles.set(n, tile);
    }
    c.drawImage(tile, margin, 0, tileWidth, height, n * tileWidth - cam, y - 32, tileWidth, height);
  }
  const [, , edge, , , gutter] = paving[id] ?? materials[ch];
  for (let i = Math.floor(cam / 13); i < (cam + w) / 13 + 2; i++) {
    const x = i * 13 - cam - 16,
      dy = 18 + (Math.abs(i * 37) % Math.max(1, h - y - 18));
    c.globalAlpha = 0.12 + 0.09 * Math.sin(t + i);
    c.fillStyle = i % 3 ? edge : gutter;
    c.fillRect(x, y + dy, 2 + ((i * 17) % 16), 1);
  }
  c.globalAlpha = 1;
}
