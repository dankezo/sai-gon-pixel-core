import projection from "./canopy-light.json";
import outlines from "./scene-planes.json";
import { lightPass, useCanvasLighting } from "./light-pass";

type Context = CanvasRenderingContext2D;
type Pictures = (key: string) => HTMLImageElement | undefined;
type Plane = {
  width: number;
  height: number;
  planes: Record<string, number[]>;
};
const silhouettes: Record<string, Plane> = outlines;
import { streetTrees as trees, type Tree } from "./world";
const paint = [
  { shade: [31, 62, 77], sun: [255, 211, 136] },
  { shade: [56, 44, 81], sun: [255, 173, 114] },
  { shade: [14, 31, 67], sun: [247, 193, 119] },
  { shade: [43, 59, 62], sun: [255, 207, 125] },
  { shade: [56, 46, 81], sun: [255, 181, 133] },
];

// Bands of light drift with the cloud cover. A ray is sampled at its
// intersection with the pavement, even when it falls across a roof first.
function sunPatch(x: number, t: number) {
  return Math.pow(Math.max(0, Math.cos((x + t * 3.1) / 42)), 4);
}
export function streetLight(
  ctx: Context,
  w: number,
  h: number,
  cam: number,
  ground: number,
  ch: number,
  t: number,
) {
  ctx.save();
  if (ch === 2) {
    for (const lamp of [1150, 1320, 1490]) {
      const x = lamp - cam;
      if (x < -60 || x > w + 60) continue;
      const glow = ctx.createRadialGradient(
        x,
        ground - 49,
        1,
        x,
        ground - 49,
        55,
      );
      glow.addColorStop(0, "#ffce8277");
      glow.addColorStop(0.3, "#ffbb6133");
      glow.addColorStop(1, "#ffb76a00");
      ctx.fillStyle = glow;
      ctx.fillRect(x - 55, ground - 104, 110, 110);
    }
  } else {
    const slope = 0.38;
    const start = -Math.ceil(h * slope);
    const gradient = ctx.createLinearGradient(
      start,
      ground,
      start + (w - start) / (1 + slope * slope),
      ground + ((w - start) * slope) / (1 + slope * slope),
    );
    for (let x = start; x <= w; x += 5) {
      const power = sunPatch(cam + x, t);
      gradient.addColorStop(
        (x - start) / (w - start),
        "rgba(255,224,139," + power * 0.18 + ")",
      );
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}
export function lightAt(
  x: number,
  chapter: number,
  time = 0,
  showTree?: (x: number) => boolean,
) {
  const night = chapter === 2;
  let light = night
    ? 0.38 +
      0.62 *
        Math.max(
          ...[1150, 1320, 1490].map((lamp) =>
            Math.exp(-((x - lamp) ** 2) / 850),
          ),
        )
    : 0.79 + 0.21 * sunPatch(x, time);
  for (const tree of trees[chapter] ?? []) {
    if (showTree && !showTree(tree.x)) continue;
    const u =
      ((x - tree.x) / tree.metres - projection.min) /
      (projection.max - projection.min);
    if (u < 0 || u >= 1) continue;
    const pos = u * (projection.shade.length - 1);
    const i = Math.floor(pos),
      part = pos - i;
    const shadow =
      (projection.shade[i] * (1 - part) + projection.shade[i + 1] * part) / 255;
    const holes =
      0.87 +
      Math.sin(x * 0.13 + time * 0.8) * Math.sin(x * 0.07 - time * 0.6) * 0.11;
    light *= 1 - shadow * holes;
  }
  return light;
}

let exposureStrip:
  { canvas: HTMLCanvasElement; ctx: Context; pixels: ImageData } | undefined;
function sampleExposure(
  width: number,
  camera: number,
  chapter: number,
  time: number,
  showTree?: (x: number) => boolean,
) {
  const count = Math.ceil(width / 6) + 1;
  if (!exposureStrip || exposureStrip.canvas.width !== count) {
    const canvas = document.createElement("canvas");
    canvas.width = count;
    canvas.height = 1;
    const ctx = canvas.getContext("2d")!;
    exposureStrip = { canvas, ctx, pixels: ctx.createImageData(count, 1) };
  }
  const { canvas, ctx, pixels } = exposureStrip;
  for (let i = 0; i < count; i++) {
    pixels.data[i * 4] = Math.round(
      255 *
        lightAt(camera + (width * i) / (count - 1), chapter, time, showTree),
    );
    pixels.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}
export function shadeEntities(
  ctx: Context,
  width: number,
  height: number,
  camera: number,
  ground: number,
  chapter: number,
  time: number,
  playerX = camera + width * 0.37,
  showTree?: (x: number) => boolean,
) {
  if (
    !useCanvasLighting && lightPass(
      ctx,
      ctx.canvas,
      sampleExposure(width, camera, chapter, time, showTree),
      0,
      0,
      width,
      height,
      camera,
      playerX - camera,
      ground,
      chapter,
      time,
      lightAt(playerX, chapter, time, showTree),
      true,
    )
  )
    return;
  // The gradient slopes from the face down to the feet. It is sampled in
  // world coordinates, so a stationary figure never changes hue as the camera catches up.
  const range = Math.ceil(width / 8) * 8;
  const gradient = ctx.createLinearGradient(
    0,
    ground,
    range,
    ground - range * 0.12,
  );
  const palette = paint[chapter];
  for (let x = 0; x <= range; x += 8) {
    const sun = lightAt(camera + x, chapter, time, showTree);
    const intensity = (1 - sun) * 0.32 + sun * (chapter === 2 ? 0.2 : 0.065);
    const tint = palette.shade.map((value, i) =>
      Math.round(
        ((1 - sun) * 0.32 * value +
          sun * (chapter === 2 ? 0.2 : 0.065) * palette.sun[i]) /
          intensity,
      ),
    );
    gradient.addColorStop(x / range, `rgba(${tint.join(",")},${intensity})`);
  }
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

export function castTreeShadows(
  ctx: Context,
  picture: Pictures,
  width: number,
  cam: number,
  ground: number,
  chapter: number,
  showTree?: (x: number) => boolean,
) {
  const shadow = picture("tree-shadow");
  if (!shadow) return;
  ctx.save();
  ctx.globalAlpha = chapter === 2 ? 0.24 : 0.37;
  for (const tree of trees[chapter]) {
    if (showTree && !showTree(tree.x)) continue;
    const x = tree.x + projection.min * tree.metres - cam;
    const w = (projection.max - projection.min) * tree.metres;
    if (x + w < 0 || x > width) continue;
    ctx.drawImage(shadow, Math.round(x), ground - 10, Math.round(w), 34);
  }
  ctx.restore();
}

type Bird = { flight: number; near: boolean; last: number };
const flock = new WeakMap<Context, Map<Tree, Bird>>();
const birdPoses = [
  [
    "....a.....",
    "...aab....",
    "...abb.cc.",
    "..abbccccd",
    "...ceccc..",
    "..ccf.g...",
  ],
  [
    "..........",
    "......cc..",
    "a..bbbccd.",
    ".abcccc...",
    "..ceec....",
    "...ffgg...",
  ],
  [
    "..........",
    "......cc..",
    "aa..bbccd.",
    ".abcccc...",
    "..cebb....",
    "...afbg...",
  ],
];
function drawBird(
  ctx: Context,
  x: number,
  y: number,
  wing: number,
  night: boolean,
  direction: number,
) {
  const colors: Record<string, string> = {
    a: night ? "#66658a" : "#59696a",
    b: night ? "#40405b" : "#3a484e",
    c: night ? "#383349" : "#374248",
    d: "#c99661",
    e: night ? "#9c8393" : "#d1ba94",
    f: "#867579",
    g: "#8d7659",
  };
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(direction, 1);
  birdPoses[wing].forEach((row, j) => {
    for (let i = 0; i < row.length; i++)
      if (row[i] !== ".") {
        ctx.fillStyle = colors[row[i]];
        ctx.fillRect(i - 5, j - 5, 1, 1);
      }
  });
  ctx.restore();
}

const groveGrades = new WeakMap<
  HTMLImageElement,
  Map<number, HTMLCanvasElement>
>();
function gradedGrove(image: HTMLImageElement, chapter: number) {
  let grades = groveGrades.get(image);
  if (!grades) {
    grades = new Map();
    groveGrades.set(image, grades);
  }
  let grade = grades.get(chapter);
  if (grade) return grade;
  grade = document.createElement("canvas");
  grade.width = image.width;
  grade.height = image.height;
  const g = grade.getContext("2d")!;
  g.drawImage(image, 0, 0);
  // The lower-left cell contains stray red leaves from the neighbouring flame tree.
  g.clearRect(280, 320, 40, 320);
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = [
    "#ffd37818",
    "#70405d4d",
    "#263b6b8c",
    "#f5b87920",
    "#98617d4a",
  ][chapter];
  g.fillRect(0, 0, grade.width, grade.height);
  grades.set(chapter, grade);
  return grade;
}
export function streetCanopy(
  ctx: Context,
  picture: Pictures,
  w: number,
  cam: number,
  ground: number,
  ch: number,
  t: number,
  playerX: number,
  showTree?: (x: number) => boolean,
) {
  let birds = flock.get(ctx);
  if (!birds) {
    birds = new Map();
    flock.set(ctx, birds);
  }
  for (const [index, tree] of trees[ch].entries()) {
    if (showTree && !showTree(tree.x)) continue;
    const narrow = (index + ch) % 3 !== 0;
    const id = (narrow ? "tamarind" : "tree") + ch;
    const asset = silhouettes[id];
    const anchor = narrow ? 61 : 79;
    const scale = tree.metres / (index % 3 === 1 ? 68 : 56);
    // The roots stay locked to the kerb when the camera lifts during a jump.
    const root = tree.x - cam,
      top = Math.round(ground + 4 - asset.height * scale);
    const mirrored = (index + ch) % 4 > 1;
    const edge = root - (mirrored ? asset.width - anchor : anchor) * scale;
    if (edge + asset.width * scale < -110 || edge > w + 110) continue;
    ctx.save();
    ctx.translate(Math.round(root), 0);
    if (mirrored) ctx.scale(-1, 1);
    const left = Math.round(-anchor * scale);
    const sway = t
      ? Math.sin(t * 1.14 + tree.x * 0.12) + 0.32 * Math.sin(t * 2.49 + tree.x)
      : 0;
    const draw = (key: string, bend: number) => {
      const img = picture(id + "-" + key);
      if (!img) return;
      const [x, y, width, height] = asset.planes[key];
      const drift = key === "top" || !t ? 0 : Math.sin(t * 1.62 + x) * 0.55;
      ctx.drawImage(
        img,
        Math.round(left + x * scale + sway * bend),
        Math.round(top + y * scale + drift),
        Math.ceil(width * scale),
        Math.ceil(height * scale),
      );
    };
    const species = [
      [0, -1, 2, 3, -1, 0],
      [0, -1, 2, 0],
      [1, 2, 1, -1],
      [-1, 2, 3, -1],
      [1, 0, -1, 3, 2],
    ][ch][index];
    const grove = picture("tree-grove");
    if (grove && species >= 0) {
      const size = Math.round((ground + 4 - top) * (species === 1 ? 1 : 0.92));
      const atlas = gradedGrove(grove, ch);
      ctx.drawImage(
        atlas,
        (species % 2) * 320,
        Math.floor(species / 2) * 320,
        320,
        320,
        -Math.round(size / 2),
        ground + 1 - size,
        size,
        size,
      );
    } else {
      ctx.globalAlpha = Math.min(
        1,
        0.16 + Math.max(0, Math.abs(playerX - tree.x) - 10) / 32,
      );
      draw("wood", 0);
      ctx.globalAlpha = 1;
      draw("west", 1.45);
      draw("top", 0.7);
      draw("east", 1.1);
    }
    const facing = tree.x % 2 === 0 ? -1 : 1;
    let bird = birds.get(tree);
    if (!bird) {
      bird = { flight: -20, near: false, last: t };
      birds.set(tree, bird);
    }
    if (t < bird.last) bird.flight = -20;
    const near = Math.abs(playerX - tree.x) < 23;
    if (t && near && !bird.near && t - bird.flight > 5) bird.flight = t;
    bird.near = near;
    bird.last = t;
    const since = t - bird.flight;
    const x = left + (narrow ? 119 : 192) * scale,
      y = top + (narrow ? 164 : 124) * scale;
    if (t && since >= 0 && since < 2.2) {
      drawBird(
        ctx,
        x + facing * since * 65,
        y - Math.sin(since / 3) * 73 - since * 11,
        Math.floor(t * 10) % 3,
        ch === 2,
        facing,
      );
    } else if ((!near || !t) && since > 4) {
      drawBird(
        ctx,
        x + sway * 0.6,
        y,
        1,
        ch === 2,
        Math.sin(t * 0.51 + tree.x) > 0.85 ? -facing : facing,
      );
    }
    // Each falling leaflet has a visible attachment and a crosswind arc.
    for (let j = 0; t && ch !== 2 && j < 3; j++) {
      const cycle = (t + tree.x * 0.17 + j * 3.8) % 9.5;
      if (cycle > 3.6) continue;
      const lx =
        left +
        asset.width * (0.2 + j * 0.25) * scale +
        cycle * 10 +
        Math.sin(cycle * 2.8 + j) * 6;
      const ly = top + (88 + j * 13) * scale + cycle * cycle * 9;
      if (ly >= ground + 13) continue;
      ctx.fillStyle = ch === 0 ? "#a8a246" : ch === 3 ? "#a6a44b" : "#a67e69";
      ctx.fillRect(
        Math.round(lx),
        Math.round(ly),
        Math.sin(cycle * 5) > 0 ? 3 : 1,
        1,
      );
      ctx.fillStyle = "#655d44";
      ctx.fillRect(Math.round(lx) - 1, Math.round(ly) + 1, 2, 1);
    }
    ctx.restore();
  }
}
