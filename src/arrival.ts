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
export const PARACHUTE_CUT = 3.9;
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
  const descent = Math.min(1, Math.max(0, (at - PARACHUTE_CUT) / 2.7));
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#80b4c8");
  sky.addColorStop(1, "#e5dbc4");
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  const skyPainting = lookup("scene-sky"),
    terminal = lookup("scene-terminal");
  if (at < PARACHUTE_CUT && skyPainting) {
    const size = Math.max(w, h) * 1.04;
    g.drawImage(skyPainting, (w - size) * .4, (h - size) * .4, size, size);
  } else if (at >= PARACHUTE_CUT && terminal) {
    // Cut to the apron. Follow the descent down the face of the terminal.
    const fit = Math.max(w / terminal.width, ground / (terminal.height * .77),
      (h - ground) / (terminal.height * .23));
    const zoom = fit * (1.06 - .06 * descent);
    const tw = terminal.width * zoom, th = terminal.height * zoom;
    const endY = ground - th * .77;
    const y = Math.min(0, endY + (1 - descent) * h * .14);
    g.drawImage(terminal, Math.round((w - tw) / 2), Math.round(y), tw, th);
  } else if (at >= PARACHUTE_CUT) {
    trainingPark(g, w, h, ground, 30, at, false);
  }
  const cloud = lookup("cloud-1");
  if (cloud && at < PARACHUTE_CUT) {
    g.globalAlpha = .85;
    g.drawImage(cloud, -20 - at * 9, h * 0.17, w * 0.55, h * 0.14);
    g.drawImage(cloud, w * 0.73 - at * 5, h * 0.3, w * 0.37, h * 0.13);
    g.globalAlpha = 1;
  }
  if (at < PARACHUTE_CUT) {
    const plane = lookup("scene-props");
    if (plane) {
      const size = Math.min(w * .48, h * .64);
      const x = w * (.25 + .35 * (at / PARACHUTE_CUT));
      g.drawImage(plane, 384, 256, 128, 128, Math.round(x - size / 2),
        Math.round(h * .37 - size / 2), Math.round(size), Math.round(size));
    }
    return;
  }
  const drop = Math.min(1, (at - PARACHUTE_CUT) / 2.7);
  const landed = drop >= 1;
  const glide = drop * (1.55 - .55 * drop);
  const x = Math.round(w * (.47 + glide * .05) + Math.sin(drop * Math.PI * 2) * 10);
  const feet = Math.round(h * .41 + (ground - h * .41) * glide);
  if (!landed) {
    const canopyY = feet - 54,
      spread = 16 + Math.min(1, drop * 6) * 15;
    for (const side of [-1, 1]) {
      g.strokeStyle = "#4c6671";
      g.beginPath();
      g.moveTo(x + side * spread, canopyY + 8);
      g.lineTo(x + side * 5, feet - 28);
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
