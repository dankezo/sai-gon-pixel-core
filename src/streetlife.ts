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
  const area = pts.reduce((sum, a, i) => {
    const b = pts[(i + 1) % pts.length];
    return sum + a[0] * b[1] - b[0] * a[1];
  }, 0);
  const rgb = Number.parseInt(color.slice(1), 16);
  const edge = (light: number) => {
    const mix = (channel: number, base: number) =>
      Math.min(255, Math.round(base + channel * light));
    return `rgb(${mix(rgb >> 16, 23)},${mix((rgb >> 8) & 255, 18)},${mix(rgb & 255, 26)})`;
  };
  const lit = edge(0.85),
    half = edge(0.45);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i],
      b = pts[(i + 1) % pts.length];
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    const incidence =
      (Math.sign(area) * (dx - dy * 0.4)) / (Math.hypot(dx, dy) || 1);
    stroke(g, a, b, incidence > 0.4 ? lit : incidence < -0.4 ? ink : half);
  }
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
  stroke(g, [-5, -57], [-11, -52], "#eacc82");
  stroke(g, [-4, -57], [-7, -52], "#c68e54");
  stroke(g, [-2, -57], [4, -52], "#f0ce85");
  stroke(g, [-12, -51], [0, -51], "#af774c");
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
  stroke(g, [-15, -29], [-11, -31], "#306857");
  stroke(g, [-12, -32], [-10, -33], "#64ab88");
  stroke(g, [-9, -28], [-4, -29], "#225762");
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
  fill(
    g,
    [
      [-6, -53],
      [-2, -50],
      [-1, -48],
      [-5, -48],
    ],
    "#d79c43",
  );
  stroke(g, [-13, -47], [-7, -46], "#8b6945");
  box(g, -1, -47, 2, 2, ink);
  g.restore();
}
const frames = new Map<string, HTMLCanvasElement>();
type Traffic = "flowers" | "scooter";
const paintedTraffic = new Map<Traffic, HTMLImageElement>();
export function installTraffic(type: Traffic, image: HTMLImageElement) {
  if (paintedTraffic.get(type) === image) return;
  paintedTraffic.set(type, image);
  frames.clear();
}
function vehicle(
  g: G,
  x: number,
  y: number,
  t: number,
  type: Traffic,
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
    const painted = paintedTraffic.get(type);
    if (painted) {
      const bicycle = type === "flowers",
        height = bicycle ? 57 : 53;
      const width = Math.round((height * painted.width) / painted.height);
      const left = 42 - Math.round(width / 2),
        top = 64 - height;
      d.imageSmoothingEnabled = false;
      // Leave the rims on the road while the fork and rider bob by one pixel.
      const split = Math.round(painted.height * 0.72),
        body = Math.round(height * 0.72);
      const bump = bicycle
        ? Number(tick >= 10 && tick < 17)
        : Number(tick === 11 || tick === 12);
      d.drawImage(
        painted,
        0,
        0,
        painted.width,
        split,
        left,
        top + bump,
        width,
        body - bump,
      );
      d.drawImage(
        painted,
        0,
        split,
        painted.width,
        painted.height - split,
        left,
        top + body,
        width,
        height - body,
      );
      const wheels = bicycle
        ? [
            [0.238, 0.78],
            [0.827, 0.797],
          ]
        : [
            [0.19, 0.806],
            [0.848, 0.805],
          ];
      wheels.forEach(([cx, cy], n) => {
        const angle = (tick * Math.PI) / 6 + n * 0.85;
        const radius = bicycle ? 9 : 7;
        box(
          d,
          left + cx * width + Math.cos(angle) * radius,
          top + cy * height + Math.sin(angle) * radius,
          1,
          1,
          "#e4d7ab",
        );
      });
    } else {
      d.translate(42, 64);
      if (type === "flowers") cycle(d, tick / 12);
      else scooter(d, tick / 12, night);
    }
    frames.set(key, c);
  }
  const px = Math.round(x),
    py = Math.round(y);
  g.save();
  g.fillStyle = "#201d3388";
  g.fillRect(px - 19, py - 1, 38, 2);
  g.fillRect(px - 15, py - 2, 30, 4);
  g.drawImage(c, px - 32, py - 49, 69, 54);
  g.restore();
}
export function drawStreetLife(
  g: G,
  w: number,
  cam: number,
  ground: number,
  ch: number,
  time: number,
) {
  const night = ch === 1 || ch === 2 || ch === 4;
  // Traffic in this lower lane is scenic; its wheels stay below the walkable curb.
  // Keep pairs in a common traffic stream, including on the return trip.
  const speed = night ? 53 : 29;
  const distance = Math.round(time * speed) - cam + ch * 113;
  const period = night ? 650 : 835;
  for (
    let n = Math.floor((-distance - 450) / period);
    n * period + distance < w + 50;
    n++
  ) {
    const x = n * period + distance;
    if (!night && x > -45 && x < w + 45)
      vehicle(g, x, ground + 51, time, "flowers", false);
    // Xe ở làn xa chạy ngược chiều và nhỏ hơn theo phối cảnh.
    const rider = x + 365;
    if (rider > -45 && rider < w + 45)
      vehicle(g, rider, ground + 42, time, "scooter", night);
  }
  const reverse = Math.round(time*(night ? 41 : 24)) + cam - ch*67;
  const spacing = night ? 592 : 948;
  for (let n=Math.ceil((reverse-45)/spacing);n*spacing-reverse<w+45;n++) {
    const at=n*spacing-reverse;
    g.save();g.translate(at,ground+34);g.scale(-.72,.72);
    vehicle(g,0,0,time+.63,"scooter",night);
    g.restore();
  }

}
