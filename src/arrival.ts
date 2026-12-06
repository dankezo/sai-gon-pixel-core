import { lookup } from "./assets";
import treePlanes from "./scene-planes.json";
import type { Hero } from "./world";
type C = CanvasRenderingContext2D;
function shape(g: C, fill: string, points: number[][]) {
  g.fillStyle = fill;
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
}
function jet(g: C, x: number, y: number, scale: number) {
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.scale(scale, scale);
  shape(g, "#314e60", [
    [-59, -4],
    [-73, -26],
    [-66, -28],
    [-44, -7],
    [-18, -9],
    [8, -29],
    [18, -29],
    [7, -8],
    [37, -8],
    [54, -5],
    [63, 0],
    [55, 5],
    [28, 7],
    [-36, 6],
    [-62, 2],
    [-72, -3],
  ]);
  shape(g, "#b74e42", [
    [-58, -6],
    [-69, -25],
    [-65, -25],
    [-47, -6],
  ]);
  shape(g, "#ecdebd", [
    [-57, -4],
    [-20, -7],
    [38, -6],
    [52, -3],
    [60, 0],
    [51, 3],
    [13, 5],
    [-37, 4],
    [-60, 0],
  ]);
  shape(g, "#74a3a7", [
    [-52, 1],
    [37, 1],
    [55, -1],
    [56, 1],
    [41, 5],
    [-32, 5],
  ]);
  shape(g, "#688590", [
    [3, 3],
    [-29, 21],
    [-40, 20],
    [-15, 3],
  ]);
  shape(g, "#c6d0c3", [
    [0, 3],
    [-30, 18],
    [-35, 18],
    [-14, 3],
  ]);
  shape(g, "#294954", [
    [36, -5],
    [45, -4],
    [51, -2],
    [35, -2],
  ]);
  // The belly is in sky shadow. The roof, engine lip and far wing catch the sun.
  shape(g, "#68909e", [
    [-13, -9],
    [10, -26],
    [15, -27],
    [5, -9],
  ]);
  shape(g, "#c5cdc3", [
    [-9, -10],
    [11, -25],
    [14, -25],
    [2, -10],
  ]);
  shape(g, "#f5ca83", [
    [-65, -20],
    [-61, -21],
    [-56, -16],
    [-61, -16],
  ]);
  shape(g, "#81a5a7", [
    [-52, 0],
    [-66, 6],
    [-70, 6],
    [-61, 0],
  ]);
  shape(g, "#fff2d4", [
    [-51, -5],
    [-22, -7],
    [40, -6],
    [50, -4],
    [29, -5],
    [-27, -5],
  ]);
  shape(g, "#567787", [
    [-46, 3],
    [-13, 5],
    [25, 4],
    [47, 2],
    [39, 5],
    [-33, 5],
  ]);
  for (let n = -43; n < 29; n += 6) {
    g.fillStyle = "#34515e";
    g.fillRect(n, -4, 3, 3);
    g.fillStyle = "#adc7bf";
    g.fillRect(n, -4, 2, 1);
  }
  g.fillStyle = "#82a5ac";
  g.fillRect(37, -5, 5, 1);
  g.fillRect(45, -4, 2, 1);
  for (const door of [-50, 29]) {
    g.strokeStyle = "#aa9985";
    g.lineWidth = 0.8;
    g.strokeRect(door + 0.5, -4.5, 3, 6);
    g.fillStyle = "#617d82";
    g.fillRect(door + 1, -3, 1, 1);
  }
  shape(g, "#e2cba9", [
    [-12, 4],
    [-31, 17],
    [-34, 17],
    [-16, 4],
  ]);
  shape(g, "#536e79", [
    [-12, 5],
    [-21, 14],
    [-23, 14],
    [-16, 7],
  ]);
  shape(g, "#344b59", [
    [-18, 9],
    [-6, 9],
    [-3, 11],
    [-3, 14],
    [-15, 15],
    [-20, 12],
  ]);
  shape(g, "#aec1bc", [
    [-18, 10],
    [-7, 10],
    [-5, 11],
    [-6, 13],
    [-16, 13],
    [-19, 11],
  ]);
  g.fillStyle = "#e9d6b6";
  g.fillRect(-17, 10, 10, 1);
  g.fillStyle = "#4b6269";
  g.fillRect(-6, 11, 2, 2);
  g.fillStyle = "#e37956";
  g.fillRect(-38, 19, 3, 1);
  g.restore();
}
let parkTree: HTMLCanvasElement | undefined;
function treePainting() {
  if (parkTree) return parkTree;
  const plan = treePlanes.tamarind0,
    parts = Object.entries(plan.planes);
  const images = parts.map(([key]) => lookup("tamarind0-" + key));
  if (!images.every(Boolean)) return;
  const tree = document.createElement("canvas");
  tree.width = plan.width;
  tree.height = plan.height;
  const ctx = tree.getContext("2d")!;
  parts.forEach(([, bounds], index) =>
    ctx.drawImage(images[index]!, bounds[0], bounds[1], bounds[2], bounds[3]),
  );
  parkTree = tree;
  return tree;
}
export function trainingPark(
  g: C,
  w: number,
  h: number,
  ground: number,
  cam: number,
  time: number,
  paintSky = true,
) {
  if (paintSky) {
    const sky = g.createLinearGradient(0, 0, 0, ground);
    sky.addColorStop(0, "#9bc3cb");
    sky.addColorStop(1, "#eadebf");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
  }
  const cloud = lookup("cloud-0");
  if (cloud)
    for (let i = -1; i < 4; i++)
      g.drawImage(
        cloud,
        i * 196 + ((time * 1.5) % 196) - cam * 0.05,
        ground * 0.15 + (i % 2) * 12,
        116,
        40,
      );
  for (
    let i = Math.floor((cam * 0.32) / 27) - 1;
    i < (w + cam * 0.32) / 27 + 1;
    i++
  ) {
    const x = Math.round(i * 27 - cam * 0.32),
      bh = 14 + Math.abs((i * 11) % 31);
    g.fillStyle = "#9baeb0";
    g.fillRect(x, ground - 44 - bh, 24, bh);
    g.fillStyle = "#8fa4a6";
    for (let yy = ground - 43 - bh; yy < ground - 48; yy += 6)
      g.fillRect(x + 3, yy, 17, 2);
  }
  g.fillStyle = "#73927c";
  g.fillRect(0, ground - 47, w, 25);
  const tree = treePainting();
  if (tree)
    for (
      let i = Math.floor((cam * 0.6) / 122) - 1;
      i < (w + cam * 0.6) / 122 + 1;
      i++
    )
      g.drawImage(tree, i * 122 - cam * 0.6, ground - 101, 40, 78);
  g.fillStyle = "#94a697";
  g.fillRect(0, ground - 24, w, 10);
  g.fillStyle = "#c5c1a8";
  g.fillRect(0, ground - 14, w, 16);
  g.fillStyle = "#929c96";
  for (let x = -Math.round(cam) % 32; x < w; x += 32)
    g.fillRect(x, ground - 10, 1, 10);
  g.fillStyle = "#4a6268";
  g.fillRect(0, ground, w, h - ground);
  g.fillStyle = "#f0d2a0";
  g.fillRect(0, ground, w, 2);
}
export function flight(
  g: C,
  w: number,
  h: number,
  at: number,
  hero: Hero,
  reduced: boolean,
) {
  const ground = Math.round(h * 0.81),
    progress = Math.min(1, at / 8.6);
  const descent = Math.min(1, Math.max(0, (at - 1.7) / 4.5));
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#80b4c8");
  sky.addColorStop(1, "#e5dbc4");
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  const skyPainting = lookup("scene-sky"),
    terminal = lookup("scene-terminal");
  if (terminal) {
    const fit = Math.max(w / terminal.width, h / terminal.height),
      tw = terminal.width * fit,
      th = terminal.height * fit;
    g.drawImage(terminal, (w - tw) * 0.5, ground - th * 0.78, tw, th);
    g.fillStyle = "#ad927b";
    g.fillRect(0, ground + 1, w, h - ground);
  } else {
    g.save();
    g.translate(0, Math.round((1 - descent) * h * 0.52));
    trainingPark(g, w, h, ground, 30, at, false);
    g.restore();
  }
  if (skyPainting) {
    const fit = Math.max(w / 480, h / 480) * 1.04,
      m = 480 * fit;
    g.globalAlpha = 1 - descent;
    g.drawImage(skyPainting, (w - m) * 0.5, (h - m) * 0.4, m, m);
    g.globalAlpha = 1;
  }
  const cloud = lookup("cloud-1");
  if (cloud && descent < 0.95) {
    g.globalAlpha = (1 - descent) * 0.85;
    g.drawImage(cloud, -20 - at * 9, h * 0.17, w * 0.55, h * 0.14);
    g.drawImage(cloud, w * 0.73 - at * 5, h * 0.3, w * 0.37, h * 0.13);
    g.globalAlpha = 1;
  }
  const scale = Math.min(1.35, w / 200),
    takeoff = Math.max(0, at - 4.0);
  const planeX = w * (0.37 + Math.min(1, at / 3.8) * 0.18) + takeoff * w * 0.32;
  const planeY = h * (0.27 + Math.min(at / 3.5, 1) * 0.11) - takeoff * 6;
  if (planeX < w + 150) {
    const plane = lookup("scene-props");
    if (plane) {
      const size = Math.min(w * 0.58, 210) * scale;
      g.drawImage(
        plane,
        384,
        256,
        128,
        128,
        planeX - size / 2,
        planeY - size * 0.53,
        size,
        size,
      );
    } else jet(g, planeX, planeY, scale);
  }
  if (at < 3.7) return;
  const drop = Math.min(1, (at - 3.7) / 2.9),
    landed = drop >= 1;
  const x = Math.round(w * 0.51 + Math.sin(drop * 3.4) * 10),
    feet = Math.round(h * 0.39 + (ground - h * 0.39) * drop);
  if (!landed) {
    const canopyY = feet - 54,
      spread = 16 + Math.min(1, drop * 6) * 15;
    for (const side of [-1, 1]) {
      g.strokeStyle = "#4c6671";
      g.beginPath();
      g.moveTo(x + side * spread, canopyY + 8);
      g.lineTo(x + side * 4, feet - 13);
      g.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 6,
        b = ((i + 1) * Math.PI) / 6;
      const u = Math.cos(a) * spread,
        v = Math.cos(b) * spread;
      shape(g, i % 2 ? "#f6daa5" : "#b75b4e", [
        [x + u, canopyY + 7],
        [x + u, canopyY + 3 - Math.sin(a) * 17],
        [x + v, canopyY + 3 - Math.sin(b) * 17],
        [x + v, canopyY + 7],
        [x + (u + v) / 2, canopyY + 4],
      ]);
    }
  }
  const sheet = lookup(hero === "Dũng" ? "actors-dung" : "actors-trang");
  if (sheet)
    g.drawImage(
      sheet,
      (landed ? 0 : 5) * 96,
      0,
      96,
      95,
      x - 29,
      feet - 58,
      58,
      58,
    );
  if (landed && progress < 1 && !reduced) {
    g.fillStyle = "#dbc7a2";
    g.fillRect(x - 12 - (at - 6.6) * 6, ground - 3, 5, 2);
  }
}
export function terminalPaving(g: C, cam: number, ground: number, width: number, height: number) {
  const curb = Math.min(height, ground + 26);
  g.fillStyle = "#ac8a74";
  g.fillRect(0, ground, width, height - ground);
  const stone = ["#dfbfa0", "#e2c5a7", "#d8b799", "#e4c8a9"];
  for (let row = 0; row < 3; row++) {
    const y = ground + [0, 7, 16][row];
    const pitch = 28 + row * 3;
    const shift = (row % 2) * 13;
    for (let n = Math.floor((cam-shift)/pitch); n*pitch+shift-cam < width; n++) {
      const x = Math.round(n*pitch+shift-cam);
      g.fillStyle = stone[Math.abs(n*13 + row*7 + Math.floor(n/5)) % stone.length];
      g.fillRect(x, y+1, pitch-1, 6+row);
      g.fillStyle = "#ead1b4";
      g.fillRect(x+1, y+1, pitch-3, 1);
    }
  }
  g.fillStyle = "#efd3b3"; g.fillRect(0, curb, width, 2);
  g.fillStyle = "#987a69"; g.fillRect(0, curb+2, width, 4);
  g.fillStyle = "#605859"; g.fillRect(0, curb+6, width, height-curb);
  for (let x=-(cam%144); x<width; x+=144) {
    g.fillStyle = "#49484d"; g.fillRect(x+18,curb+6,15,2);
    g.fillStyle = "#c9ab86"; g.fillRect(x+44,curb+22,31,1);
  }
}
