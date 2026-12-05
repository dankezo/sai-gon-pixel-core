// Foreground vignettes are authored on a separate pixel grid from the collision lane.
type G = CanvasRenderingContext2D;
type P = [number, number];
const ink = "#191c29",
  plum = "#4e324c",
  chrome = "#f6dfab",
  rubber = "#393a46";
function box(g: G, x: number, y: number, w: number, h: number, color: string) {
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}
function stroke(g: G, a: P, b: P, color: string, weight = 1) {
  let x = Math.round(a[0]),
    y = Math.round(a[1]);
  const X = Math.round(b[0]),
    Y = Math.round(b[1]);
  const dx = Math.abs(X - x),
    dy = -Math.abs(Y - y),
    sx = x < X ? 1 : -1,
    sy = y < Y ? 1 : -1;
  let e = dx + dy;
  for (;;) {
    box(g, x, y, weight, weight, color);
    if (x === X && y === Y) break;
    const v = e * 2;
    if (v >= dy) {
      e += dy;
      x += sx;
    }
    if (v <= dx) {
      e += dx;
      y += sy;
    }
  }
}
function fill(g: G, pts: P[], color: string) {
  for (
    let y = Math.ceil(Math.min(...pts.map((p) => p[1])));
    y < Math.max(...pts.map((p) => p[1]));
    y++
  ) {
    const cuts: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i],
        b = pts[(i + 1) % pts.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y))
        cuts.push(a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]));
    }
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2)
      box(
        g,
        Math.ceil(cuts[i]),
        y,
        Math.ceil(cuts[i + 1]) - Math.ceil(cuts[i]),
        1,
        color,
      );
  }
}
function shape(g: G, pts: P[], color: string) {
  fill(g, pts, color);
  for (let i = 0; i < pts.length; i++)
    stroke(g, pts[i], pts[(i + 1) % pts.length], ink);
}
function wheel(g: G, x: number, y: number, r: number, t: number) {
  const pts: P[] = Array.from({ length: 16 }, (_, i) => [
    Math.round(x + r * Math.cos((Math.PI * i) / 8)),
    Math.round(y + r * Math.sin((Math.PI * i) / 8)),
  ]);
  for (let i = 0; i < 16; i++) {
    stroke(g, pts[i], pts[(i + 1) % 16], ink, 3);
    const a = pts[i],
      b = pts[(i + 1) % 16];
    if (i > 7) stroke(g, [a[0] + 1, a[1] + 2], [b[0] + 1, b[1] + 2], "#bcae9d");
  }
  for (let i = 0; i < 6; i++) {
    const v = (i * Math.PI) / 3 + t;
    stroke(
      g,
      [x + 1, y + 1],
      [x + (r - 2) * Math.cos(v), y + (r - 2) * Math.sin(v)],
      "#7f8490",
    );
  }
  box(g, x, y, 3, 3, chrome);
}
function cycle(g: G, t: number) {
  const turn = t * 3.2,
    bob = Math.floor(t * 4) % 2;
  wheel(g, -19, -9, 9, turn);
  wheel(g, 20, -9, 9, turn);
  for (const [ax, ay, bx, by] of [
    [-18, -8, -9, -23],
    [-9, -23, 1, -9],
    [1, -9, -18, -8],
    [1, -9, 12, -24],
    [-9, -23, 12, -24],
    [12, -26, 21, -8],
  ]) {
    stroke(g, [ax, ay], [bx, by], ink, 3);
    stroke(g, [ax + 1, ay], [bx + 1, by], "#6ea7a1");
  }
  box(g, -14, -26, 10, 3, ink);
  box(g, 9, -28, 9, 2, ink);
  stroke(
    g,
    [-4, -27],
    [1 + Math.cos(turn) * 4, -13 + Math.sin(turn) * 3],
    plum,
    4,
  );
  stroke(g, [-8, -23], [-11 + Math.sin(turn) * 3, -14], ink, 4);
  stroke(
    g,
    [-10 + Math.sin(turn) * 3, -13],
    [-4, -10 - Math.cos(turn) * 3],
    rubber,
    3,
  );
  g.save();
  g.translate(0, bob);
  shape(
    g,
    [
      [-8, -45],
      [-3, -44],
      [2, -38],
      [1, -30],
      [-5, -25],
      [-15, -25],
      [-11, -38],
    ],
    "#a25274",
  );
  fill(
    g,
    [
      [-8, -43],
      [-5, -40],
      [-6, -34],
      [-13, -27],
      [-12, -34],
    ],
    "#e28a87",
  );
  stroke(g, [-4, -40], [2, -31], ink, 4);
  stroke(g, [-3, -40], [2, -33], "#d77a85", 2);
  stroke(g, [2, -31], [11, -28], ink, 3);
  stroke(g, [2, -31], [11, -29], "#e4a674", 2);
  shape(
    g,
    [
      [-10, -53],
      [0, -53],
      [2, -48],
      [-1, -44],
      [-5, -44],
      [-8, -48],
    ],
    "#d89b71",
  );
  box(g, -8, -52, 6, 3, ink);
  box(g, 0, -49, 1, 1, ink);
  shape(
    g,
    [
      [-17, -52],
      [-5, -61],
      [0, -59],
      [9, -52],
      [1, -50],
      [-8, -50],
    ],
    "#e3b15e",
  );
  stroke(g, [-13, -53], [-4, -59], "#fff0ad", 2);
  stroke(g, [-3, -59], [1, -53], "#b6854d");
  g.restore();
  shape(
    g,
    [
      [-32, -22],
      [-11, -22],
      [-14, -11],
      [-29, -12],
    ],
    "#b16a3c",
  );
  for (let i = 0; i < 4; i++)
    stroke(g, [-30 + i * 4, -21], [-29 + i * 4, -14], "#e7a755");
  box(g, -32, -22, 22, 2, "#edbc6f");
  const flower = ["#fcad36", "#eb5854", "#f2ca49", "#ed7da0"];
  for (let i = 0; i < 15; i++) {
    const x = -33 + ((i * 11) % 23),
      y = -23 - ((i * 7) % 13) + bob * (i % 2);
    stroke(g, [x, y], [-21, -20], "#405640");
    box(g, x - 2, y - 2, 5, 4, plum);
    box(g, x - 1, y - 3, 3, 5, flower[i % 4]);
    box(g, x - 2, y - 1, 5, 2, flower[i % 4]);
    box(g, x, y - 1, 1, 1, "#fff2a4");
  }
}
function scooter(g: G, t: number, night: boolean) {
  const step = Math.floor(t * 9) % 2;
  wheel(g, -18, -8, 7, t * 9);
  wheel(g, 18, -8, 7, t * 9);
  g.save();
  g.translate(0, step);
  shape(
    g,
    [
      [-29, -17],
      [-22, -21],
      [-8, -19],
      [-5, -12],
      [4, -12],
      [8, -25],
      [15, -26],
      [20, -13],
      [13, -12],
      [8, -7],
      [-10, -7],
      [-15, -14],
      [-29, -14],
    ],
    "#df6c4a",
  );
  fill(
    g,
    [
      [-24, -18],
      [-14, -19],
      [-11, -16],
      [-21, -15],
    ],
    "#ffbe73",
  );
  shape(
    g,
    [
      [3, -12],
      [8, -25],
      [13, -25],
      [12, -19],
      [8, -10],
    ],
    "#e9c78c",
  );
  box(g, -22, -22, 16, 3, ink);
  box(g, -29, -17, 4, 3, "#ffc876");
  box(g, -6, -9, 17, 2, "#a8a799");
  box(g, 10, -27, 10, 4, ink);
  box(g, 17, -26, 3, 2, "#fff7bd");
  stroke(g, [11, -26], [9, -33], ink);
  box(g, 6, -34, 5, 2, chrome);
  shape(
    g,
    [
      [-13, -34],
      [-2, -34],
      [1, -25],
      [8, -20],
      [7, -12],
      [1, -12],
      [1, -18],
      [-10, -22],
      [-14, -23],
    ],
    "#405773",
  );
  stroke(g, [-9, -23], [-1, -22], "#8396a0");
  box(g, 1, -12, 9, 3, ink);
  shape(
    g,
    [
      [-13, -42],
      [-7, -42],
      [-2, -38],
      [1, -31],
      [-1, -26],
      [-17, -26],
      [-16, -35],
    ],
    "#2c8b7b",
  );
  stroke(g, [-13, -38], [-14, -29], "#83c89c", 2);
  stroke(g, [-6, -38], [-1, -31], ink, 4);
  stroke(g, [-6, -38], [-1, -32], "#50a791", 2);
  stroke(g, [-1, -31], [9, -28], "#db936b", 2);
  shape(
    g,
    [
      [-12, -49],
      [-4, -50],
      [-2, -46],
      [-1, -44],
      [-4, -41],
      [-10, -41],
    ],
    "#e0a277",
  );
  shape(
    g,
    [
      [-15, -47],
      [-14, -51],
      [-10, -54],
      [-5, -54],
      [-1, -51],
      [0, -47],
      [-8, -45],
    ],
    night ? "#ffc548" : "#f5bd46",
  );
  stroke(g, [-12, -51], [-7, -53], "#ffedaa");
  box(g, -1, -47, 2, 2, ink);
  g.restore();
}
const frames = new Map<string, HTMLCanvasElement>();
function vehicle(
  g: G,
  x: number,
  y: number,
  t: number,
  type: "flowers" | "scooter",
  night: boolean,
) {
  const tick = Math.floor(t * 12) % 24,
    key = type + ":" + night + ":" + tick;
  let c = frames.get(key);
  if (!c) {
    c = document.createElement("canvas");
    c.width = 90;
    c.height = 70;
    const d = c.getContext("2d")!;
    d.translate(42, 64);
    if (type === "flowers") cycle(d, tick / 12);
    else scooter(d, tick / 12, night);
    frames.set(key, c);
  }
  g.drawImage(c, Math.round(x) - 42, Math.round(y) - 64);
}
const names = ["LÊ DUẨN", "LÊ LỢI", "BẾN BẠCH ĐẰNG", "CHỢ LỚN", "BẾN NGHÉ", "TÂN ĐỊNH"];
const boards = new Map<number, HTMLCanvasElement>();
function plate(ch: number) {
  let c = boards.get(ch);
  if (c) return c;
  c = document.createElement("canvas");
  c.width = 82;
  c.height = 17;
  const g = c.getContext("2d")!;
  box(g, 0, 0, 82, 17, ink);
  box(g, 2, 2, 78, 12, "#294f72");
  box(g, 3, 3, 76, 1, "#78b5bb");
  box(g, 3, 13, 76, 1, "#182d45");
  g.fillStyle = "#fff4d7";
  g.textAlign = "center";
  g.font = "bold 9px Arial";
  g.fillText(names[ch], 41, 12);
  box(g, 4, 8, 1, 1, chrome);
  box(g, 77, 8, 1, 1, chrome);
  boards.set(ch, c);
  return c;
}
export function drawStreetLife(
  g: G,
  w: number,
  cam: number,
  ground: number,
  ch: number,
  time: number,
) {
  // The sign is at the entrance; the next intersection has its own silhouette.
  const site = ch === 0 ? 27 : 54;
  const inland = ch === 4 && cam + w / 2 >= 1710;
  const signX = (inland ? 1885 : site) - cam;
  if (signX > -85 && signX < w) {
    box(g, signX + 8, ground - 74, 3, 72, ink);
    box(g, signX + 9, ground - 74, 1, 72, "#a9aca3");
    g.drawImage(plate(inland ? 5 : ch), signX - 9, ground - 79);
  }
  const night = ch === 1 || ch === 2 || ch === 4;
  if (ch === 0 || ch === 3 || ch === 4) {
    for (let j = 0; j <= Math.ceil(w / 560) + 1; j++) {
      const x = Math.round(j * 560 - ((cam * 1.24) % 560));
      if (x < -150 || x > w + 140) continue;
      g.drawImage(bough(ch, Math.floor(time * 3) % 8), x - 112, 0);
    }
  }
  // Traffic in this lower lane is scenic; its wheels stay below the walkable curb.
  const cycleX =
    ((((time * 12 + 47 + Math.round(ch * 113) - cam * 0.93) % (w + 460)) +
      (w + 460)) %
      (w + 460)) -
    3;
  if (cycleX < w + 38 && !night) {
    box(g, cycleX - 32, ground + 38, 57, 2, "#28323b");
    vehicle(g, cycleX, ground + 36, time, "flowers", false);
  }
  const riderX =
    ((((time * 62 + Math.round(w * 0.81) + ch * 83 - cam * 0.94) % (w + 400)) +
      (w + 400)) %
      (w + 400)) -
    20;
  if (riderX < w + 30) {
    box(g, riderX - 25, ground + 35, 50, 2, "#27313d");
    vehicle(g, riderX, ground + 33, time, "scooter", night);
  }
}

const canopy = new Map<number, HTMLCanvasElement>();
function bough(ch: number, phase: number) {
  const key = ch * 10 + phase,
    old = canopy.get(key);
  if (old) return old;
  const c = document.createElement("canvas");
  c.width = 232;
  c.height = 88;
  const g = c.getContext("2d")!;
  const tones =
    ch === 4
      ? ["#161b32", "#392c46", "#63465b", "#a95163"]
      : ["#0e1e27", "#12353b", "#176053", "#3f8b50"];
  for (const [a, b, x, y, k] of [
    [108, -6, 146, 20, 7],
    [146, 20, 189, 12, 4],
    [146, 20, 166, 37, 3],
    [113, 1, 95, 37, 6],
    [95, 37, 60, 47, 3],
    [88, 18, 28, 14, 4],
    [110, 8, 99, 60, 2],
  ]) {
    stroke(g, [a, b], [x, y], tones[0], k);
    stroke(g, [a + 1, b], [x, y], "#514037");
  }
  for (let j = 0; j < 100; j++) {
    const x = (j * 61) % 220,
      y = Math.floor((1 - Math.abs(x - 107) / 120) * ((j * 71) % 48)) - 7;
    const sway = Math.round(Math.sin((phase * Math.PI) / 4 + j) * 1.3);
    const v = y + sway,
      shade = tones[j % 3];
    fill(
      g,
      [
        [x - 8, v - 3],
        [x + 3, v - 7],
        [x + 10, v],
        [x + 3, v + 4],
        [x - 5, v + 3],
      ],
      shade,
    );
    for (let z = 0; z < 4; z++) {
      const a = x + (z * 3 - 5) + sway,
        b = v + ((j * z) % 8);
      const side = z % 2 === 1 ? -1 : 1;
      fill(
        g,
        [
          [a, b],
          [a + side * 6, b + 2],
          [a + side * 8, b + 8],
          [a + side * 2, b + 6],
        ],
        tones[(j + z) % 4],
      );
      if (j % 3 === 1)
        stroke(g, [a + side, b + 1], [a + side * 4, b + 4], tones[1]);
    }
    if (j % 8 === 0) {
      box(g, x, v + 4, 4, 4, "#b62b50");
      box(g, x + 2, v + 2, 3, 4, "#ed4551");
      box(g, x + 6, v, 3, 3, "#ff8563");
      box(g, x + 2, v + 4, 1, 1, "#ffe08e");
    }
  }
  canopy.set(key, c);
  return c;
}
