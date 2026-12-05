import skylineFaces from "./skyline.json";

/** Hand-authored architectural elevations. All geometry is rasterised on the artwork grid. */
type Ctx = CanvasRenderingContext2D;
type Point = [number, number];
type Spot = { x: number; id: string };
const cache = new Map<string, HTMLCanvasElement>();
const ink = "#171b25",
  deep = "#283750",
  gold = "#ffdc88",
  carmine = "#cb3844";
const mod = (n: number, m: number) => ((n % m) + m) % m;
function hash(n: number) {
  let t = Math.imul(n ^ 0x17b92, 0x45d9f3b);
  t = Math.imul(t ^ (t >>> 16), 0x45d9f3b);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
}
function r(c: Ctx, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function line(
  c: Ctx,
  x: number,
  y: number,
  X: number,
  Y: number,
  col: string,
  size = 1,
) {
  x = Math.round(x);
  y = Math.round(y);
  X = Math.round(X);
  Y = Math.round(Y);
  const dx = Math.abs(X - x),
    sx = x < X ? 1 : -1,
    dy = -Math.abs(Y - y),
    sy = y < Y ? 1 : -1;
  let err = dx + dy;
  c.fillStyle = col;
  for (;;) {
    c.fillRect(x, y, size, size);
    if (x === X && y === Y) break;
    const e = 2 * err;
    if (e >= dy) {
      err += dy;
      x += sx;
    }
    if (e <= dx) {
      err += dx;
      y += sy;
    }
  }
}
function poly(c: Ctx, pts: Point[], color: string) {
  const ys = pts.map((p) => p[1]);
  c.fillStyle = color;
  for (let y = Math.ceil(Math.min(...ys)); y < Math.max(...ys); y++) {
    const edges: number[] = [];
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i],
        b = pts[j];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y))
        edges.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
    }
    edges.sort((a, b) => a - b);
    for (let i = 0; i + 1 < edges.length; i += 2)
      c.fillRect(
        Math.ceil(edges[i]),
        y,
        Math.max(1, Math.ceil(edges[i + 1]) - Math.ceil(edges[i])),
        1,
      );
  }
}
function oval(
  c: Ctx,
  x: number,
  y: number,
  rx: number,
  ry: number,
  col: string,
) {
  c.fillStyle = col;
  for (let i = -ry; i <= ry; i++) {
    const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (i * i) / (ry * ry))));
    c.fillRect(Math.round(x - w), Math.round(y + i), w * 2 + 1, 1);
  }
}
function arch(c: Ctx, x: number, y: number, w: number, h: number, col: string) {
  const rad = Math.floor(w / 2);
  oval(c, x + rad, y + rad, rad, rad, col);
  r(c, x, y + rad, w, h - rad, col);
}
function bake(key: string, w: number, h: number, paint: (c: Ctx) => void) {
  let surface = cache.get(key);
  if (!surface) {
    surface = document.createElement("canvas");
    surface.width = w;
    surface.height = h;
    const c = surface.getContext("2d")!;
    c.imageSmoothingEnabled = false;
    paint(c);
    cache.set(key, surface);
  }
  return surface;
}
/** Separate the key plate from the colour plates. The impression follows the
 * actual opaque shape, including arches, roof finials, branches and openings. */
function inkPlate(c: Ctx, width: number, cool: boolean, pink = false) {
  const { width: w, height: h } = c.canvas;
  const pixels = c.getImageData(0, 0, w, h),
    src = pixels.data;
  const print = c.createImageData(w, h),
    out = print.data;
  const tone = new Uint8Array(w * h);
  for (let i = 0; i < tone.length; i++)
    tone[i] = (src[i * 4] * 3 + src[i * 4 + 1] * 6 + src[i * 4 + 2]) / 10;
  const colours = new Map<number, number[]>();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const n = y * w + x,
        i = n * 4;
      if (src[i + 3] < 128) {
        let hit = false;
        for (let dy = -width; dy <= width && !hit; dy++)
          for (let dx = -width; dx <= width; dx++) {
            if (
              Math.abs(dx) + Math.abs(dy) > width ||
              x + dx < 0 ||
              x + dx >= w ||
              y + dy < 0 ||
              y + dy >= h
            )
              continue;
            if (src[((y + dy) * w + x + dx) * 4 + 3] > 127) {
              hit = true;
              break;
            }
          }
        if (hit) {
          out[i] = 23;
          out[i + 1] = 27;
          out[i + 2] = 34;
          out[i + 3] = 255;
        }
        continue;
      }
      const key = (src[i] << 16) + (src[i + 1] << 8) + src[i + 2];
      let pigment = colours.get(key);
      if (!pigment) {
        const l = tone[n],
          warm = src[i] - src[i + 2],
          green = src[i + 1] - src[i + 2];
        const ramp =
          pink && warm > 20 && src[i + 2] > src[i + 1] - 20
            ? [
                "#301e36",
                "#572842",
                "#824058",
                "#aa4867",
                "#d36089",
                "#ef8ba0",
                "#ffb6bb",
                "#ffe1cb",
              ]
            : warm > 55 && src[i] - src[i + 1] > 35
              ? [
                  "#30223b",
                  "#652e4a",
                  "#943b48",
                  "#c85347",
                  "#ed7b4e",
                  "#ffab65",
                  "#ffd78a",
                  "#ffedb7",
                ]
              : warm > 30
                ? [
                    "#232843",
                    "#48404e",
                    "#785748",
                    "#a27951",
                    "#c69453",
                    "#e4b15e",
                    "#ffda83",
                    "#fff0b7",
                  ]
                : green > 12 && src[i + 1] >= src[i]
                  ? [
                      "#14273a",
                      "#174347",
                      "#26645c",
                      "#398970",
                      "#64a47a",
                      "#92bf83",
                      "#bed895",
                      "#eff0b3",
                    ]
                  : [
                      "#1b2437",
                      "#27354a",
                      "#39536a",
                      "#537287",
                      "#729495",
                      "#9fb9ac",
                      "#c9d3ad",
                      "#f7e7b3",
                    ];
        const rank =
          l < 55
            ? 0
            : l < 77
              ? 1
              : l < 96
                ? 2
                : l < 126
                  ? 3
                  : l < 151
                    ? 4
                    : l < 180
                      ? 5
                      : l < 211
                        ? 6
                        : 7;
        const rgb = parseInt(ramp[rank].slice(1), 16);
        pigment = [rgb >>> 16, (rgb >>> 8) & 255, rgb & 255];
        if (cool && rank < 6)
          pigment = [
            pigment[0] * 0.83,
            pigment[1] * 0.96,
            Math.min(255, pigment[2] * 1.18),
          ];
        colours.set(key, pigment);
      }
      const lip =
        y > 0 && src[(n - w) * 4 + 3] > 127 && tone[n - w] - tone[n] > 58;
      const jamb =
        x > 0 && src[(n - 1) * 4 + 3] > 127 && tone[n - 1] - tone[n] > 74;
      if ((lip || jamb) && tone[n] < 150) {
        out[i] = 38;
        out[i + 1] = 40;
        out[i + 2] = 52;
      } else {
        out[i] = pigment[0];
        out[i + 1] = pigment[1];
        out[i + 2] = pigment[2];
      }
      out[i + 3] = 255;
    }
  c.putImageData(print, 0, 0);
}
const palettes = [
  {
    sky: ["#2462aa", "#368fc0", "#68b6c2", "#acd5bf", "#f6dfa6"],
    cloud: ["#67a1b6", "#c4ddd0", "#fff0bc"],
    far: "#8eb8aa",
    far2: "#588d91",
    trees: ["#142d35", "#165240", "#26775a", "#54a056", "#a6bf55"],
    street: ["#edc786", "#aa927a", "#4d5565", "#354763"],
  },
  {
    sky: ["#40347e", "#695a9f", "#aa77a1", "#ec9a80", "#ffd38e"],
    cloud: ["#a77a9e", "#efb49d", "#ffe0a5"],
    far: "#aa8798",
    far2: "#6c678c",
    trees: ["#1a293b", "#284758", "#35655e", "#667b54", "#a8a463"],
    street: ["#eeb486", "#ac8b84", "#5a5571", "#343653"],
  },
  {
    sky: ["#0e1948", "#1c326a", "#29518b", "#417998", "#78a79d"],
    cloud: ["#365c85", "#658c9d", "#b9c5ac"],
    far: "#3f6588",
    far2: "#293f69",
    trees: ["#151c38", "#243b51", "#285659", "#40776b", "#799873"],
    street: ["#a8b1a4", "#6c8192", "#46516e", "#253451"],
  },
  {
    sky: ["#4c8c9e", "#84b5ac", "#c3cca1", "#edce8c", "#ffdf9b"],
    cloud: ["#93b9a3", "#e0d6a6", "#fff0bb"],
    far: "#a29d80",
    far2: "#798770",
    trees: ["#1b3237", "#2c5443", "#457747", "#849446", "#bcc156"],
    street: ["#e6b888", "#ac8879", "#655969", "#3b4357"],
  },
  {
    sky: ["#414181", "#735796", "#aa74a0", "#dc909a", "#ffb68e"],
    cloud: ["#97749d", "#de9eab", "#ffcfab"],
    far: "#9b8098",
    far2: "#6a6685",
    trees: ["#1e2b40", "#2c4a50", "#396b59", "#698753", "#b1a660"],
    street: ["#e5b59e", "#a58d8f", "#655e78", "#38415b"],
  },
];
type Palette = (typeof palettes)[number];
function cornice(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  lit = "#eee0ba",
  mid = "#bcaa88",
  shade = "#766d63",
) {
  r(c, x, y, w, 2, lit);
  r(c, x + 1, y + 2, w - 2, 2, mid);
  r(c, x + 3, y + 4, w - 6, 1, shade);
}
function steps(c: Ctx, x: number, y: number, w: number, n: number) {
  for (let j = 0; j < n; j++) {
    r(c, x - j * 2, y + j * 2, w + j * 4, 1, "#dfd4b8");
    r(c, x - j * 2, y + j * 2 + 1, w + j * 4, 1, "#898783");
  }
}
function windows(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  count: number,
  spacing: number,
) {
  for (let i = 0; i < count; i++) {
    const X = x + i * spacing;
    r(c, X - 1, y - 1, w + 2, h + 3, "#d1c19d");
    r(c, X, y, w, h, "#395450");
    r(c, X + 1, y + 2, Math.max(1, w / 2 - 1), h - 3, "#647974");
    r(c, X + w / 2, y, 1, h, "#adad94");
    r(c, X, y + h / 2, w, 1, "#b9ac8f");
    r(c, X - 2, y + h, w + 4, 2, "#e8d5ac");
  }
}
function palace(c: Ctx) {
  // Recessed glass behind a limestone screen shaped like segmented bamboo.
  r(c, -137, -70, 274, 67, "#b7ad8d");
  r(c, -128, -85, 256, 18, "#c4ba9d");
  r(c, -125, -93, 250, 9, "#ded4b0");
  r(c, -106, -98, 213, 6, "#a8a990");
  r(c, -101, -99, 200, 2, "#ece3c1");
  r(c, -64, -106, 128, 10, "#c5c3a5");
  r(c, -58, -104, 116, 6, "#44666a");
  for (let x = -54; x < 59; x += 8) r(c, x, -104, 2, 7, "#cbc7a9");
  cornice(c, -66, -108, 133);
  r(c, -128, -83, 256, 17, "#4d696c");
  r(c, -127, -81, 254, 7, "#789693");
  for (let x = -114; x < 110; x += 31)
    poly(
      c,
      [
        [x, -80],
        [x + 6, -80],
        [x + 2, -76],
        [x - 4, -76],
      ],
      "#8ba9a3",
    );
  for (let x = -124; x < 127; x += 7) r(c, x, -84, 2, 17, "#dbd4b2");
  cornice(c, -139, -70, 278);
  r(c, -136, -65, 272, 31, "#415c5c");
  for (let x = -135; x < 134; x += 5) {
    r(c, x, -64, 2, 30, "#eadbb2");
    r(c, x + 2, -63, 1, 29, "#8f9e92");
    for (const y of [-59, -46]) {
      r(c, x - 1, y, 4, 2, "#d4c5a1");
      r(c, x + 1, y + 2, 2, 2, "#afa78c");
    }
  }
  for (let bay = -135; bay < 128; bay += 25) {
    r(c, bay + 19, -65, 3, 31, "#384a4c");
    r(c, bay + 18, -63, 1, 27, "#d8c799");
    for (let j = 0; j < 4; j++) {
      const x = bay + j * 5;
      line(c, x, -58, x + 3, -54, "#92a592");
      line(c, x + 3, -52, x, -48, "#d6cda8");
    }
  }
  cornice(c, -141, -35, 282);
  r(c, -133, -30, 266, 25, "#75877e");
  for (let x = -129; x < 132; x += 12) {
    r(c, x, -28, 9, 21, "#304c52");
    r(c, x + 1, -26, 4, 11, "#5f8589");
    r(c, x + 4, -28, 1, 20, "#b2b59d");
    r(c, x, -17, 9, 1, "#9bafa0");
  }
  for (const x of [-133, -92, -52, 48, 89, 130]) {
    r(c, x, -30, 5, 26, "#e0d8b7");
    r(c, x + 4, -30, 2, 26, "#aaa98e");
  }
  r(c, -47, -31, 94, 5, "#4c5954");
  cornice(c, -51, -34, 102);
  for (const x of [-43, -23, 20, 40]) {
    r(c, x, -28, 4, 25, "#ddcfad");
    r(c, x + 4, -28, 1, 25, "#a99a83");
  }
  r(c, -18, -25, 36, 23, "#354645");
  r(c, -12, -22, 24, 19, "#766450");
  for (const x of [-10, -4, 2, 8]) {
    r(c, x, -21, 3, 11, "#475c59");
    r(c, x, -9, 3, 5, "#574b40");
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = s * (60 + 14 * i);
      line(c, x, -27, x + 4, -22, "#8aa69d");
      line(c, x + 4, -25, x + 8, -20, "#637b80");
    }
    for (let x = 62; x < 132; x += 10) r(c, s * x, -31, 3, 2, "#48525b");
  }
  r(c, -131, -6, 79, 2, "#7b8471");
  r(c, 52, -6, 80, 2, "#7b8471");
  steps(c, -49, -5, 98, 3);
}
function cathedral(c: Ctx) {
  const brick = "#b15c49",
    brickDark = "#864b46",
    sand = "#dcc4a6";
  r(c, -55, -65, 110, 62, brickDark);
  poly(
    c,
    [
      [-35, -56],
      [0, -99],
      [39, -57],
    ],
    "#6d6561",
  );
  poly(
    c,
    [
      [-32, -56],
      [0, -96],
      [34, -56],
    ],
    brick,
  );
  for (const x of [-50, 26]) {
    r(c, x, -104, 25, 102, brick);
    r(c, x + 20, -104, 5, 102, brickDark);
    for (const y of [-105, -80, -46])
      cornice(c, x - 3, y, 31, sand, "#a28279", "#724f4a");
    r(c, x + 1, -138, 23, 33, "#d7c9b2");
    r(c, x + 4, -137, 16, 29, "#a39b93");
    for (const k of [4, 12]) arch(c, x + k, -132, 7, 20, "#49575c");
    for (let j = 0; j < 3; j++) r(c, x + 4, -123 + j * 4, 16, 1, "#858b87");
    poly(
      c,
      [
        [x - 3, -137],
        [x + 12, -174],
        [x + 28, -137],
      ],
      "#718284",
    );
    poly(
      c,
      [
        [x + 12, -174],
        [x + 27, -137],
        [x + 12, -137],
      ],
      "#4d686d",
    );
    for (const k of [-1, 23])
      poly(
        c,
        [
          [x + k - 2, -135],
          [x + k + 1, -144],
          [x + k + 4, -135],
        ],
        sand,
      );
    line(c, x + 12, -174, x + 12, -180, "#635a53");
    line(c, x + 10, -177, x + 14, -177, "#635a53");
    for (const y of [-95, -69]) {
      arch(c, x + 5, y, 14, 17, sand);
      arch(c, x + 7, y + 2, 10, 14, "#6e5552");
      r(c, x + 11, y + 6, 2, 10, sand);
    }
    arch(c, x + 5, -33, 15, 28, sand);
    arch(c, x + 7, -30, 11, 25, "#584a44");
  }
  r(c, -23, -54, 47, 52, brick);
  poly(
    c,
    [
      [-25, -56],
      [0, -87],
      [26, -56],
    ],
    brick,
  );
  line(c, -28, -55, 0, -89, sand, 2);
  line(c, 0, -89, 28, -55, sand, 2);
  oval(c, 0, -59, 11, 11, sand);
  oval(c, 0, -59, 8, 8, "#594e51");
  for (const p of [
    [-7, -4],
    [7, -4],
    [-6, 5],
    [5, 6],
    [0, -7],
    [0, 7],
  ])
    line(c, 0, -59, p[0], -59 + p[1], "#c1a891");
  cornice(c, -25, -44, 50, sand);
  arch(c, -15, -35, 31, 33, sand);
  arch(c, -12, -32, 25, 29, "#83564a");
  arch(c, -9, -30, 19, 27, "#473f3c");
  r(c, 0, -23, 1, 21, "#876454");
  steps(c, -55, -3, 111, 2);
}
function postOffice(c: Ctx) {
  r(c, -98, -57, 196, 54, "#dfab55");
  r(c, -95, -52, 190, 14, "#edd28c");
  poly(
    c,
    [
      [-100, -57],
      [-84, -69],
      [85, -69],
      [101, -57],
    ],
    "#ae6650",
  );
  for (let x = -81; x < 82; x += 6) line(c, x, -68, x - 6, -58, "#ca8564");
  cornice(c, -102, -58, 204);
  for (const x of [-87, -66, -45, 34, 55, 76]) {
    arch(c, x - 2, -48, 17, 29, "#f2daa1");
    arch(c, x, -46, 13, 26, "#4a7060");
    for (let y = -37; y < -23; y += 3) r(c, x + 1, y, 11, 1, "#718e73");
    cornice(c, x - 3, -20, 19);
    r(c, x - 5, -48, 2, 34, "#f6d690");
    r(c, x - 5, -12, 18, 7, "#c08a4b");
  }
  r(c, -32, -63, 64, 61, "#eabc74");
  poly(
    c,
    [
      [-36, -63],
      [-28, -73],
      [-17, -77],
      [-10, -84],
      [10, -84],
      [17, -77],
      [28, -73],
      [36, -63],
    ],
    "#f6dfa4",
  );
  poly(
    c,
    [
      [-31, -64],
      [-24, -70],
      [-14, -74],
      [-9, -80],
      [9, -80],
      [14, -74],
      [24, -70],
      [31, -64],
    ],
    "#deb36f",
  );
  oval(c, 0, -70, 8, 8, "#866b52");
  oval(c, 0, -70, 6, 6, "#fff0c2");
  line(c, 0, -70, 0, -74, "#4d5a4f");
  line(c, 0, -70, 4, -68, "#4d5a4f");
  cornice(c, -30, -60, 60);
  arch(c, -22, -50, 45, 49, "#f8df9d");
  arch(c, -19, -47, 39, 46, "#937750");
  arch(c, -16, -44, 33, 43, "#385750");
  for (let j = 0; j < 5; j++)
    line(c, 0, -27, -13 + j * 7, -38 - Math.min(j, 4 - j) * 2, "#b8b798");
  r(c, -16, -27, 33, 2, "#e4c893");
  for (const x of [-14, -4, 6]) {
    r(c, x, -24, 8, 22, "#537066");
    r(c, x + 1, -21, 5, 11, "#819187");
    r(c, x, -8, 7, 4, "#886947");
  }
  for (const x of [-31, -26, 24, 29]) r(c, x, -51, 3, 48, "#fff0b3");
  steps(c, -28, -3, 57, 2);
}
function theatre(c: Ctx) {
  r(c, -72, -56, 144, 48, "#d9b692");
  poly(
    c,
    [
      [-75, -56],
      [-54, -72],
      [51, -74],
      [74, -56],
    ],
    "#73817e",
  );
  windows(c, -64, -48, 8, 25, 3, 12);
  windows(c, 33, -48, 8, 25, 3, 12);
  r(c, -38, -68, 76, 62, "#edd2aa");
  arch(c, -34, -95, 69, 72, "#e8c69f");
  arch(c, -28, -89, 57, 57, "#aa907e");
  arch(c, -24, -85, 49, 53, "#edcba3");
  arch(c, -20, -80, 41, 47, "#716962");
  for (let x = -14; x <= 14; x += 7)
    r(c, x, -69 - Math.round(Math.sqrt(196 - x * x)), 2, 32, "#c3ae92");
  cornice(c, -37, -42, 74);
  for (const x of [-29, 23]) {
    oval(c, x + 2, -39, 3, 4, "#e7caa7");
    r(c, x, -35, 5, 7, "#d8b698");
    poly(
      c,
      [
        [x + 1, -29],
        [x + 4, -29],
        [x + 7, -13],
        [x - 3, -13],
      ],
      "#f1d8b6",
    );
    r(c, x - 3, -12, 11, 4, "#b49c83");
  }
  for (const x of [-18, -5, 8]) arch(c, x, -33, 11, 24, "#585954");
  steps(c, -36, -9, 72, 5);
  cornice(c, -71, -58, 39);
  cornice(c, 33, -58, 39);
}
function clock(c: Ctx, x: number, y: number, rad: number) {
  oval(c, x, y, rad + 1, rad + 1, "#887b6b");
  oval(c, x, y, rad, rad, "#f5e9c8");
  line(c, x, y, x, y - rad + 1, "#515955");
  line(c, x, y, x + rad - 2, y + 1, "#515955");
}
function market(c: Ctx, choLon: boolean) {
  const wall = choLon ? "#ddb780" : "#e3bc83";
  r(c, -106, -45, 212, 44, wall);
  poly(
    c,
    [
      [-110, -46],
      [-86, -66],
      [83, -66],
      [109, -46],
    ],
    choLon ? "#99624e" : "#a46652",
  );
  for (let x = -86; x < 86; x += 4) line(c, x, -64, x - 10, -47, "#b58261");
  cornice(c, -108, -46, 216);
  for (let x = -100; x < 99; x += 14) {
    arch(c, x, -32, 10, 27, "#efcf94");
    arch(c, x + 2, -29, 7, 26, "#665c4c");
    r(c, x + 1, -39, 9, 4, "#a18061");
  }
  if (choLon) {
    r(c, -19, -94, 38, 77, "#d8ab70");
    r(c, 12, -91, 7, 66, "#bc905e");
    for (const y of [-96, -73, -49]) {
      poly(
        c,
        [
          [-34, y - 3],
          [-19, y + 1],
          [-7, y - 9],
          [7, y - 9],
          [19, y + 1],
          [34, y - 3],
          [24, y + 5],
          [-23, y + 5],
        ],
        "#80694d",
      );
      line(c, -32, y - 3, -22, y + 2, "#a9a376");
      line(c, 22, y + 2, 33, y - 3, "#a9a376");
    }
    clock(c, 0, -84, 6);
    arch(c, -7, -65, 15, 16, "#6d624e");
    arch(c, -14, -36, 29, 35, "#6b624d");
    for (const x of [-87, 83]) {
      line(c, x, -65, x + 10, -71, "#667766", 2);
      r(c, x, -67, 7, 2, "#ad9566");
    }
  } else {
    poly(
      c,
      [
        [-30, -49],
        [-22, -74],
        [-18, -80],
        [17, -80],
        [23, -73],
        [30, -49],
      ],
      "#f2d3a0",
    );
    r(c, -19, -78, 38, 40, "#e8c691");
    poly(
      c,
      [
        [16, -78],
        [27, -72],
        [27, -41],
        [16, -40],
      ],
      "#c7a878",
    );
    r(c, -21, -81, 41, 3, "#ddbb8a");
    poly(
      c,
      [
        [-22, -81],
        [-17, -86],
        [15, -86],
        [21, -81],
      ],
      "#b58c64",
    );
    clock(c, -1, -66, 9);
    oval(c, 21, -64, 2, 6, "#e7dbbb");
    r(c, -18, -49, 36, 5, "#b68c61");
    arch(c, -15, -39, 30, 38, "#f5dca5");
    arch(c, -12, -35, 24, 34, "#56594f");
  }
}
function apartments(c: Ctx) {
  r(c, -66, -115, 132, 112, "#9e9a8d");
  r(c, -60, -121, 109, 6, "#b6aa9a");
  r(c, -29, -127, 31, 6, "#858c87");
  for (let row = 0; row < 6; row++)
    for (let col = 0; col < 7; col++) {
      const x = -64 + col * 18,
        y = -112 + row * 18,
        seed = row * 33 + col;
      const tints = ["#b7aa95", "#a6ac93", "#b59590", "#9a9d94", "#b8a797"];
      r(c, x, y, 16, 16, tints[Math.floor(hash(seed) * 5)]);
      r(c, x + 2, y + 3, 11, 10, "#525c5b");
      const glows = ["#f0bf7c", "#d6b797", "#b18e78", "#779a9c", "#e0a58d"];
      r(c, x + 3, y + 4, 8, 8, glows[Math.floor(hash(seed + 352) * 5)]);
      r(c, x + 7, y + 4, 1, 8, "#64675e");
      r(c, x, y + 13, 16, 1, "#626e67");
      for (let i = 0; i < 16; i += 4) r(c, x + i, y + 13, 1, 3, "#707b70");
      r(c, x - 1, y + 16, 19, 2, "#d0c5ad");
      if (hash(seed + 56) > 0.65) {
        r(c, x + 10, y + 12, 4, 2, "#985d47");
        r(c, x + 10, y + 10, 4, 2, "#5c7858");
      }
      if (hash(seed + 66) > 0.77) r(c, x + 1, y + 1, 12, 2, "#a45555");
    }
}
function glassTower(c: Ctx, lotus: boolean) {
  if (lotus) {
    poly(
      c,
      [
        [-35, 0],
        [-34, -116],
        [-27, -152],
        [-11, -179],
        [9, -190],
        [22, -186],
        [30, -154],
        [32, 0],
      ],
      "#678697",
    );
    poly(
      c,
      [
        [-6, -7],
        [-10, -177],
        [9, -190],
        [21, -186],
        [27, -159],
        [28, -5],
      ],
      "#899eac",
    );
    for (let i = 1; i < 44; i++) {
      const y = -i * 4,
        left = y < -147 ? -27 + (-147 - y) * 0.5 : -31;
      r(c, left, y, Math.max(8, 26 - left), 1, i % 4 ? "#536e85" : "#b3af9b");
      if (i % 5 === 0) r(c, -8, y, 10, 1, "#ecd392");
    }
    poly(
      c,
      [
        [13, -119],
        [50, -126],
        [58, -124],
        [56, -118],
        [24, -102],
      ],
      "#4e6574",
    );
    oval(c, 35, -126, 23, 4, "#b9bdac");
    r(c, 22, -127, 32, 2, "#e2cc9f");
  } else {
    const cols = [
      [-37, 12, 71],
      [-29, 13, 98],
      [-22, 12, 137],
      [-13, 11, 160],
      [-4, 10, 189],
      [3, 9, 173],
      [10, 11, 145],
      [17, 10, 118],
      [24, 10, 89],
      [30, 10, 63],
    ];
    for (const [x, w, hi] of cols) {
      r(c, x, -hi, w, hi, "#627d92");
      r(c, x + 1, -hi, 2, hi, "#98a8ad");
      r(c, x + w - 3, -hi + 1, 3, hi - 1, "#3b596f");
      for (let i = 5; i < hi; i += 4) {
        r(c, x + 2, -i, w - 4, 1, i % 3 === 0 ? "#b9b39d" : "#8595a4");
      }
      r(c, x, -hi, w, 2, "#c9c7b7");
    }
    r(c, 0, -203, 2, 16, "#bec5be");
    r(c, 1, -207, 1, 6, "#edbc94");
  }
}
function baSon(c: Ctx) {
  poly(
    c,
    [
      [-19, -5],
      [-11, -77],
      [1, -131],
      [22, -173],
      [27, -174],
      [15, -127],
      [7, -75],
      [3, -5],
    ],
    "#aeb8b3",
  );
  poly(
    c,
    [
      [-12, -4],
      [-4, -75],
      [5, -131],
      [27, -174],
      [28, -167],
      [15, -116],
      [10, -66],
      [4, -3],
    ],
    "#748e95",
  );
  for (let i = 0; i < 14; i++) {
    const topY = -157 + i * 4,
      topX = 18 - i;
    line(c, topX, topY, -144 + i * 9, -22, "#bcc3ba");
    line(c, topX + 3, topY, 140 - i * 6, -22, "#aab6b5");
  }
  r(c, -151, -24, 302, 6, "#b7b6a7");
  r(c, -151, -18, 302, 4, "#566d79");
  for (let x = -147; x < 150; x += 6) r(c, x, -28, 1, 4, "#aeb5a8");
  r(c, -151, -28, 302, 1, "#e7d6ad");
  r(c, -12, -16, 10, 16, "#657e83");
}
function temple(c: Ctx) {
  r(c, -82, -50, 164, 47, "#b6856f");
  r(c, -75, -46, 150, 38, "#d4ab82");
  for (const x of [-59, -37, 28, 50]) {
    r(c, x, -40, 12, 32, "#9f6553");
    r(c, x + 2, -37, 8, 24, "#78594c");
  }
  r(c, -25, -49, 50, 46, "#6b5546");
  r(c, -15, -45, 31, 41, "#443f39");
  for (const x of [-28, -20, 19, 26]) {
    r(c, x, -45, 4, 41, "#ab5140");
    r(c, x + 1, -43, 1, 37, "#da936d");
  }
  for (const [y, w] of [
    [-53, 88],
    [-71, 51],
  ]) {
    poly(
      c,
      [
        [-w - 8, y - 13],
        [-w + 2, y - 8],
        [-w + 17, y - 9],
        [-w + 27, y - 18],
        [w - 28, y - 18],
        [w - 17, y - 9],
        [w - 1, y - 8],
        [w + 8, y - 14],
        [w + 3, y - 4],
        [w - 5, y + 3],
        [-w + 3, y + 3],
      ],
      "#66796d",
    );
    for (let x = -w + 17; x < w - 16; x += 4)
      line(c, x, y - 11, x - 3, y, "#95a18b");
    r(c, -w + 10, y + 2, 2 * w - 20, 3, "#b78060");
    for (let i = -w + 22; i < w - 20; i += 8) {
      const h = 3 + Math.floor(hash(i + 124) * 6);
      const glaze = ["#6b9390", "#c77e65", "#8b7891", "#7f9d78"][mod(i, 7) % 4];
      poly(
        c,
        [
          [i - 2, y - 19],
          [i, y - 17 - h],
          [i + 2, y - 17 - h],
          [i + 5, y - 19],
        ],
        glaze,
      );
      r(c, i + 1, y - 20 - h, 2, 3, "#e9c999");
      r(c, i - 2, y - 20, 7, 2, "#b77f67");
      r(c, i - 1, y - 22, 2, 1, "#adc5af");
    }
    for (const sign of [-1, 1]) {
      line(c, sign * (w - 25), y - 18, sign * (w - 11), y - 27, "#739184", 2);
      line(c, sign * (w - 11), y - 27, sign * (w - 6), y - 25, "#b89b77", 2);
    }
  }
  // Paired glazed roof figures frame the ridge and ceramic frieze.
  for (const s of [-1, 1]) {
    const twist: Point[] = [
      [s * 48, -80],
      [s * 44, -83],
      [s * 41, -88],
      [s * 35, -86],
      [s * 31, -87],
      [s * 26, -95],
      [s * 20, -97],
      [s * 17, -95],
      [s * 13, -96],
      [s * 15, -92],
      [s * 23, -90],
      [s * 26, -85],
      [s * 33, -82],
      [s * 41, -84],
      [s * 44, -80],
    ];
    poly(c, twist, "#689b92");
    line(c, s * 25, -95, s * 20, -101, "#d8b689", 2);
    line(c, s * 21, -96, s * 16, -99, "#c08a70");
    r(c, s * 18, -95, 2, 1, "#f2d39b");
  }
  for (const x of [-70, -51, 45, 64]) {
    r(c, x, -48, 13, 6, "#845c4c");
    r(c, x + 1, -47, 11, 4, "#a78961");
    r(c, x + 2, -46, 4, 2, "#809b91");
    r(c, x + 6, -46, 3, 2, "#ddb47e");
  }
  for (const [x, y] of [
    [-9, -41],
    [6, -40],
  ]) {
    r(c, x, y, 1, 4, "#ccb98b");
    for (let i = 0; i < 4; i++)
      r(c, x - i - 1, y + 4 + i * 2, 2 * i + 2, 1, "#c7935f");
    r(c, x, y + 12, 2, 3, "#b65345");
  }
  r(c, -17, -47, 34, 7, "#4d5246");
  for (let i = 0; i < 4; i++) r(c, -13 + i * 8, -45, 4, 2, "#e1bb75");
  for (const x of [-45, 43]) {
    line(c, x, -48, x, -39, "#7e6352");
    oval(c, x, -34, 5, 6, "#bd614c");
    r(c, x - 3, -40, 7, 2, "#dfaa72");
    r(c, x, -28, 1, 6, "#c09b69");
  }
}
function dragonWharf(c: Ctx) {
  r(c, -90, -61, 180, 59, "#d59c81");
  r(c, -84, -58, 168, 55, "#ddac8b");
  poly(
    c,
    [
      [-98, -60],
      [-68, -88],
      [63, -88],
      [98, -60],
    ],
    "#a76051",
  );
  for (let x = -65; x < 64; x += 5) line(c, x, -86, x - 13, -62, "#c18265");
  r(c, -71, -89, 138, 2, "#dca985");
  for (const s of [-1, 1]) {
    const pts: Point[] = [
      [s * 7, -93],
      [s * 13, -91],
      [s * 18, -96],
      [s * 26, -95],
      [s * 31, -99],
      [s * 32, -104],
      [s * 38, -106],
      [s * 41, -103],
      [s * 46, -103],
      [s * 44, -100],
      [s * 39, -100],
      [s * 37, -96],
      [s * 32, -94],
      [s * 29, -90],
      [s * 24, -90],
      [s * 19, -93],
      [s * 14, -88],
      [s * 9, -89],
    ];
    poly(c, pts, "#9f805e");
    for (let i = 0; i < 8; i++)
      line(
        c,
        pts[i][0],
        pts[i][1] - 1,
        pts[i + 1][0],
        pts[i + 1][1] - 1,
        "#ead09b",
        2,
      );
    line(c, s * 35, -105, s * 32, -110, "#e8c48d", 2);
    line(c, s * 38, -106, s * 37, -111, "#e8c48d");
    r(c, s * 39, -103, 1, 1, "#5a594e");
    line(c, s * 23, -93, s * 26, -88, "#ceb58b", 2);
    line(c, s * 28, -97, s * 26, -100, "#d7bb87");
  }
  for (const y of [-55, -28])
    for (let x = -80; x < 79; x += 18) {
      arch(c, x - 2, y, 15, 23, "#f1ceb0");
      arch(c, x, y + 2, 11, 21, "#655e58");
      r(c, x + 1, y + 8, 8, 12, "#82766b");
    }
  cornice(c, -93, -61, 186);
  cornice(c, -92, -32, 184);
  steps(c, -35, -4, 70, 2);
  for (const y of [-48, -21])
    for (const x of [-80, -62, -44, -26, -8, 10, 28, 46, 64]) {
      r(c, x - 2, y + 12, 15, 1, "#f4d4ae");
      if (y === -48) {
        for (let i = 0; i < 13; i += 3) r(c, x + i, y + 13, 1, 3, "#c8af92");
        r(c, x - 2, y + 16, 15, 1, "#d5b997");
      }
    }
}
function mong(c: Ctx) {
  for (const off of [-5, 8]) {
    let last: Point = [-105, -10 + off];
    for (let i = 0; i <= 20; i++) {
      const x = -105 + i * 10.5,
        y = -13 - 47 * Math.sin((i / 20) * Math.PI) + off;
      line(c, last[0], last[1], x, y, "#517e78", 3);
      if (i % 2 === 0) {
        line(c, x, y, x, -6 + off, "#7daba0", 2);
        line(c, x, y, x + 10, -7 + off, "#72978a");
      }
      last = [x, y];
    }
    r(c, -111, -10 + off, 223, 6, "#6b9788");
    r(c, -111, -10 + off, 223, 1, "#bbc4a5");
  }
}
function pinkChurch(c: Ctx) {
  r(c, -57, -60, 115, 57, "#cd8b89");
  poly(
    c,
    [
      [-66, -58],
      [-46, -81],
      [-20, -68],
      [22, -68],
      [47, -82],
      [67, -58],
    ],
    "#ac7375",
  );
  for (const x of [-51, -34, 24, 41]) {
    arch(c, x, -52, 12, 28, "#f6d5c3");
    arch(c, x + 2, -49, 8, 24, "#816d70");
  }
  r(c, -22, -88, 44, 86, "#df9994");
  r(c, -16, -119, 32, 33, "#e6aaa1");
  r(c, -13, -139, 26, 20, "#de9f96");
  for (const [y, w] of [
    [-140, 30],
    [-120, 38],
    [-89, 48],
    [-61, 49],
    [-37, 47],
  ])
    cornice(c, -w / 2, y, w, "#ffe1c8", "#d6a59c", "#967e79");
  for (const x of [-19, 15]) r(c, x, -85, 3, 79, "#f5c4ae");
  poly(
    c,
    [
      [-15, -140],
      [0, -166],
      [15, -140],
    ],
    "#b28183",
  );
  line(c, 0, -171, 0, -164, "#c6bba5");
  line(c, -3, -168, 3, -168, "#c6bba5");
  arch(c, -7, -133, 15, 11, "#f3d3bc");
  arch(c, -4, -132, 9, 10, "#837377");
  clock(c, 0, -105, 7);
  arch(c, -10, -80, 21, 18, "#f1c5af");
  arch(c, -7, -78, 15, 16, "#9b7776");
  arch(c, -15, -35, 31, 33, "#f9d5bc");
  arch(c, -12, -32, 25, 29, "#977478");
  arch(c, -9, -29, 19, 26, "#625d65");
  steps(c, -24, -3, 48, 2);
}
const elevations: Record<string, (c: Ctx) => void> = {
  dinh: palace,
  ducba: cathedral,
  buudien: postOffice,
  nhahat: theatre,
  nguyenhue: apartments,
  benthanh: (c) => market(c, false),
  bitexco: (c) => glassTower(c, true),
  bason: baSon,
  landmark81: (c) => glassTower(c, false),
  binhtay: (c) => market(c, true),
  thienhau: temple,
  nharong: dragonWharf,
  caumong: mong,
  tandinh: pinkChurch,
};
// Tapered strokes run along the plane of each material.
function brush(
  c: Ctx,
  x: number,
  y: number,
  dx: number,
  dy: number,
  size: number,
  col: string,
) {
  const length = Math.max(Math.abs(dx), Math.abs(dy), 1);
  c.fillStyle = col;
  for (let i = 0; i <= length; i++) {
    const u = i / length,
      b = Math.max(1, Math.ceil(size * (1 - u * u)));
    const upright = Math.abs(dx) < Math.abs(dy);
    c.fillRect(
      Math.round(x + dx * u),
      Math.round(y + dy * u),
      upright ? b : 1,
      upright ? 1 : b,
    );
  }
}
function modelLight(c: Ctx, id: string) {
  c.save();
  c.translate(160, 212);
  c.globalCompositeOperation = "source-atop";
  const gold = "#fff0b7",
    dark = "#161d34";
  if (id === "dinh") {
    for (const [x, y, w, d] of [
      [-65, -105, 129, 4],
      [-128, -89, 258, 5],
      [-139, -67, 278, 7],
      [-140, -32, 280, 6],
      [-51, -29, 101, 8],
    ]) {
      poly(
        c,
        [
          [x, y],
          [x + w, y],
          [x + w - 4, y + d - 2],
          [x + 10, y + d],
        ],
        "#141b32d9",
      );
      brush(c, x, y - 2, w - 12, 0, 1, gold);
    }
    for (let j = -130; j < 132; j += 12) {
      if (Math.abs(j) < 52) continue;
      brush(c, j, -28, 1, 20, 2, dark);
      brush(c, j + 2, -24, 5, 6, 2, "#9ed0bb");
      brush(c, j + 2, -21, 3, 4, 1, "#558f93");
      brush(c, j + 2, -12, 6, 0, 2, "#1c3242");
    }
    for (let x = -135; x < 132; x += 5) {
      brush(c, x + 2, -61, 0, 24, 1, "#1c2d3b");
      brush(c, x, -60, 0, 4, 2, "#fff3b7");
      brush(c, x, -46, 0, 2, 1, "#f3b245");
    }
    for (const x of [-133, -92, -52, -43, -23, 20, 40, 48, 89, 130]) {
      brush(c, x + 3, -28, 0, 22, 2, "#63533e");
      brush(c, x, -25, 0, 18, 1, "#fffad6");
    }
    poly(
      c,
      [
        [-138, -82],
        [-112, -88],
        [-77, -44],
        [-95, -35],
        [-131, -16],
        [-140, -26],
      ],
      "#162f5073",
    );
    poly(
      c,
      [
        [99, -68],
        [135, -92],
        [144, -11],
        [126, -9],
        [87, -25],
        [113, -47],
      ],
      "#19304d59",
    );
    for (let i = 0; i < 54; i++) {
      const side = i % 2 ? -1 : 1,
        x = side * (94 + Math.round(hash(i) * 45)),
        y = -12 - Math.round(hash(i + 122) * 77);
      brush(
        c,
        x,
        y,
        -side * (3 + (i % 9)),
        -3 - (i % 5),
        2 + (i % 3),
        "#101d3c64",
      );
    }
  } else if (id === "bitexco" || id === "landmark81") {
    poly(
      c,
      [
        [-38, -34],
        [23, -139],
        [35, -150],
        [35, -128],
        [-16, -33],
      ],
      "#a9e2ed55",
    );
    for (let i = 0; i < 55; i++) {
      const x = Math.floor(hash(i) * 57) - 30,
        y = -4 - Math.floor(hash(i + 71) * 143);
      brush(c, x, y, 1 + (i % 3), 0, 1, i % 4 ? "#ffca6a" : "#d5fcff");
    }
    brush(c, -3, -188, 0, 175, 2, "#eefaff");
  } else if (id === "bason" || id === "caumong") {
    brush(c, -147, -22, 279, 0, 2, gold);
    for (let x = -140; x < 142; x += 12) brush(c, x, -18, 4, 6, 3, dark);
  } else {
    const masses: Record<string, number[][]> = {
      ducba: [
        [-50, -104, 25, 100],
        [26, -104, 25, 100],
        [-23, -55, 47, 50],
      ],
      buudien: [
        [-98, -56, 66, 53],
        [-32, -58, 64, 56],
        [32, -56, 66, 53],
      ],
      nhahat: [
        [-72, -55, 34, 46],
        [-38, -41, 76, 36],
        [38, -55, 34, 46],
      ],
      benthanh: [
        [-106, -44, 85, 42],
        [-19, -78, 38, 75],
        [21, -44, 85, 42],
      ],
      binhtay: [
        [-106, -44, 85, 42],
        [-19, -94, 38, 90],
        [21, -44, 85, 42],
      ],
      nharong: [
        [-90, -60, 180, 56],
        [-90, -31, 180, 28],
      ],
      thienhau: [
        [-82, -49, 164, 46],
        [-25, -48, 50, 45],
      ],
      tandinh: [
        [-56, -58, 113, 55],
        [-22, -88, 44, 84],
        [-16, -119, 32, 27],
      ],
      nguyenhue: Array.from({ length: 6 }, (_, i) => [
        -65,
        -113 + i * 18,
        129,
        16,
      ]),
    };
    for (const [x, y, w, h] of masses[id] ?? []) {
      const d = Math.min(8, Math.round(w * 0.14));
      poly(
        c,
        [
          [x, y],
          [x + w, y],
          [x + w, y + h],
          [x + w - d, y + h],
          [x + w - d, y + 6],
          [x + 5, y + 4],
        ],
        "#111a34a8",
      );
      brush(c, x, y - 1, w - 2, 0, 2, gold);
      brush(c, x + 1, y + 3, 0, h - 6, 1, "#ffe9aa");
      for (let i = 0; i < Math.floor(w / 5); i++)
        brush(c, x + 2 + i * 5, y + 1, 3, 4, 1, "#121b30a3");
      for (let i = 0; i < w * 0.24; i++) {
        const sx = x + Math.floor(hash(i + h) * w),
          sy = y + Math.floor(hash(i + 124) * h);
        brush(c, sx, sy, 2 + (i % 4), 0, 1, i % 3 ? "#38244345" : "#ffecb162");
      }
    }
    if (id === "ducba")
      for (const x of [-50, 26]) {
        for (let i = 0; i < 12; i++)
          brush(c, x + 12, -170 + i * 3, 1 + i, -1, 1, "#233447");
        for (const y of [-105, -80, -46])
          brush(c, x - 2, y + 3, 29, 0, 3, dark);
        for (let j = 0; j < 10; j++)
          brush(c, x + 18, -35 + j * 3, 5, 2, 1, "#552139");
      }
    if (["buudien", "benthanh", "binhtay"].includes(id))
      for (let x = -88; x < 90; x += 4) {
        if (Math.abs(x) < 32) continue;
        const y = id === "buudien" ? -67 : -63;
        brush(c, x, y, -6, id === "buudien" ? 8 : 15, 2, "#622f39");
        brush(c, x + 1, y, -2, 5, 1, "#f69a55");
      }
  }
  c.restore();
}
function facade(id: string, chapter: number) {
  return bake("facade" + id + chapter, 320, 215, (c) => {
    c.translate(160, 212);
    elevations[id](c);
    c.resetTransform();
    inkPlate(
      c,
      id === "bason" || id === "caumong" ? 1 : 2,
      chapter === 2,
      id === "tandinh",
    );
    modelLight(c, id);
  });
}
function foliage(
  c: Ctx,
  x: number,
  y: number,
  rx: number,
  ry: number,
  seed: number,
  pal: string[],
) {
  // Each branch catches light from upper left; the underside remains one quiet mass.
  oval(c, x, y + 3, rx, ry, pal[0]);
  oval(c, x - 1, y, rx - 1, ry, pal[1]);
  const lumps = 9 + Math.floor(rx * 0.45);
  for (let i = 0; i < lumps; i++) {
    const a = hash(seed + i * 7) * Math.PI * 2,
      d = Math.sqrt(hash(seed + i * 11 + 500));
    const X = Math.round(x + Math.cos(a) * rx * d * 0.88),
      Y = Math.round(y + Math.sin(a) * ry * d * 0.85);
    const s = 3 + Math.floor(hash(seed + 90 + i) * 6);
    oval(
      c,
      X,
      Y,
      s,
      Math.max(2, Math.floor(s * 0.66)),
      Y > y + ry * 0.32 ? pal[1] : pal[2],
    );
    if (Y < y + 1 && hash(i + seed + 50) > 0.2) {
      r(c, X - s + 1, Y - 2, s, 2, pal[3]);
      r(c, X - s + 3, Y - 3, Math.max(2, s - 3), 1, pal[3]);
      if (Y < y - ry * 0.3 && i % 3 === 0) r(c, X - s + 2, Y - 2, 3, 1, pal[4]);
    }
  }
}
function tree(chapter: number, seed: number) {
  return bake("tree" + chapter + "-" + seed, 112, 124, (c) => {
    const p = palettes[chapter].trees,
      tilt = Math.floor(hash(seed + 99) * 12) - 6;
    poly(
      c,
      [
        [45, 123],
        [51, 118],
        [54, 88],
        [51 + tilt, 65],
        [56 + tilt, 59],
        [61, 88],
        [59, 117],
        [66, 122],
      ],
      "#54584b",
    );
    poly(
      c,
      [
        [51, 120],
        [54, 111],
        [57, 84],
        [54 + tilt, 62],
        [58 + tilt, 64],
        [59, 88],
        [56, 118],
      ],
      "#8c8262",
    );
    for (const [x, y, X, Y, s] of [
      [54, 92, 34, 64, 4],
      [35, 66, 20, 52, 3],
      [56, 86, 81, 60, 4],
      [80, 62, 92, 42, 2],
      [55, 76, 47, 44, 3],
      [53, 66, 60, 34, 2],
    ]) {
      line(c, x, y, X, Y, "#515848", s);
      line(c, x, y, X, Y, "#897e60");
    }
    const lobes = [
      [20, 51, 18, 14],
      [33, 42, 22, 18],
      [29, 66, 23, 13],
      [84, 48, 22, 17],
      [73, 30, 23, 19],
      [55, 23, 22, 19],
      [45, 48, 25, 20],
      [70, 57, 23, 17],
      [56, 38, 20, 18],
    ];
    for (const [i, b] of lobes.entries())
      foliage(
        c,
        b[0] + tilt + Math.floor(hash(i + seed) * 5) - 2,
        b[1] + Math.floor(hash(i + 190 + seed) * 5) - 2,
        b[2],
        b[3],
        seed * 37 + i * 77,
        p,
      );
    // Ragged sunlit leaf fans and the shadow beneath a branch.
    const lights =
      chapter === 2 || chapter === 4
        ? ["#303754", "#485e70", "#79837b"]
        : ["#217962", "#53a546", "#afca4d"];
    for (const [k, [cx, cy, radius]] of lobes.entries())
      for (let i = 0; i < 32; i++) {
        const a = hash(seed + k * 19 + i * 73) * Math.PI * 2,
          rad = Math.sqrt(hash(seed + i * 37 + 84));
        const u = Math.round(cx + tilt + Math.cos(a) * rad * radius),
          v = Math.round(cy + Math.sin(a) * rad * radius * 0.59);
        const length = Math.round(hash(i + seed) * 5) + 2;
        if (v > cy + 2) {
          brush(c, u - 2, v, length, -2, 3, "#0c2935");
          brush(c, u, v + 2, 2, -2, 1, "#12333e");
        } else {
          const index = v < cy - radius * 0.29 ? 2 : v < cy - 2 ? 1 : 0;
          brush(
            c,
            u - length,
            v,
            length,
            -Math.ceil(length * 0.45),
            2 + (i % 2),
            lights[index],
          );
          brush(c, u, v - 2, 3, 2, 2, lights[Math.max(0, index - 1)]);
        }
      }
    for (const x of [49, 53, 57]) brush(c, x + 2, 117, 2, -27, 2, "#21263b");
    brush(c, 53, 106, -16, -34, 2, "#242536");
    brush(c, 56, 95, 22, -27, 3, "#1a2832");
  });
}
function distantCity(chapter: number, near: boolean) {
  return bake("city" + chapter + near, 768, 115, (c) => {
    const p = palettes[chapter],
      color = near ? p.far2 : p.far;
    let x = -4;
    for (let i = 0; x < 768; i++) {
      const w = 9 + Math.floor(hash(i * 11 + 210) * 25),
        h =
          (near ? 14 : 21) +
          Math.floor(
            hash(i * 13 + chapter * 71 + (near ? 170 : 61)) * (near ? 30 : 56),
          ),
        y = 115 - h;
      r(c, x, y, w, h, color);
      if (i % 3 === 0) {
        r(c, x + 3, y - 4, w - 6, 4, color);
        r(c, x + 5, y - 7, 3, 3, color);
      }
      if (i % 5 === 0) r(c, x + w - 5, y - 9, 1, 9, color);
      for (let j = 4; j < h - 3; j += 6)
        for (let k = 3; k < w - 2; k += 5) {
          if (hash(i + j * 10 + k) > 0.63)
            r(
              c,
              x + k,
              y + j,
              2,
              2,
              chapter === 2 && hash(j + k) > 0.75
                ? "#b3a48c"
                : near
                  ? p.far
                  : p.sky[2],
            );
        }
      x += w + Math.floor(hash(100 + i) * 6);
    }
  });
}
function clouds(chapter: number, seed: number) {
  return bake("clouds" + chapter + seed, 148, 49, (c) => {
    const p = palettes[chapter].cloud;
    const bank =
      seed % 3 === 1
        ? [
            [15, 34, 13, 2],
            [30, 32, 19, 4],
            [52, 26, 19, 10],
            [67, 21, 18, 14],
            [81, 25, 14, 10],
            [98, 30, 20, 6],
            [116, 32, 11, 4],
            [129, 35, 15, 2],
          ]
        : seed % 3 === 2
          ? [
              [12, 31, 11, 2],
              [29, 27, 15, 5],
              [41, 23, 11, 9],
              [51, 19, 16, 12],
              [67, 24, 15, 8],
              [80, 29, 18, 3],
              [111, 30, 9, 2],
            ]
          : [
              [8, 33, 8, 2],
              [19, 31, 12, 4],
              [31, 25, 13, 9],
              [45, 21, 17, 13],
              [62, 26, 18, 9],
              [77, 28, 10, 7],
              [88, 31, 16, 4],
              [107, 33, 14, 2],
            ];
    for (const [x, y, rx, ry] of bank) oval(c, x, y + 2, rx, ry, p[0]);
    for (const [x, y, rx, ry] of bank) oval(c, x - 1, y, rx, ry, p[1]);
    for (const [x, y, rx, ry] of bank)
      oval(
        c,
        x - 2,
        y - Math.floor(ry * 0.28),
        rx - 2,
        Math.max(1, Math.floor(ry * 0.72)),
        p[2],
      );
    for (const [x, y, rx, ry] of bank) {
      if (ry < 5) continue;
      brush(c, x - rx, y + 2, rx + 5, Math.floor(ry * 0.5), 4, p[0]);
      brush(c, x - rx + 3, y + 1, rx - 1, Math.floor(ry * 0.25), 3, p[1]);
      brush(
        c,
        x - 3,
        y - ry,
        Math.floor(rx * 0.62),
        1,
        2,
        chapter === 0 ? "#fffad8" : p[2],
      );
      brush(c, x + 2, y - ry + 2, Math.floor(rx * 0.72), 5, 2, p[1]);
    }
    r(c, 20, 34, 72, 1, p[1]);
    r(c, 36, 38, 43, 1, p[0]);
    r(c, 83, 39, 18, 1, p[0]);
  });
}
function skyBank(ch: number, height: number) {
  return bake("sky" + ch + "-" + height, 96, height, (c) => {
    const colors = palettes[ch].sky.map((hex) =>
      [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)),
    );
    for (let y = 0; y < height; y += 3) {
      const u = Math.min(3.99, (y / Math.max(1, height - 1)) * 4),
        a = Math.floor(u),
        t = u - a;
      const rgb = colors[a].map(
        (n, j) => Math.round((n + (colors[a + 1][j] - n) * t) / 3) * 3,
      );
      r(c, 0, y, 96, 3, "rgb(" + rgb.join(",") + ")");
    }
  });
}
function palaceGarden(c: Ctx, x: number, y: number) {
  const garden = bake("palaceGarden", 302, 20, (p) => {
    for (const sign of [-1, 1]) {
      const offset = 151 + sign * 85;
      oval(p, offset, 9, 48, 5, "#759267");
      oval(p, offset, 8, 46, 3, "#abb978");
      for (let i = 0; i < 14; i++) {
        const X = offset - 41 + i * 6,
          Y = 8 + Math.floor(hash(i + 16) * 2);
        oval(p, X, Y, 4, 2, "#5b7959");
        r(p, X - 2, Y - 1, 4, 1, "#8c9f61");
        if (i % 3 !== 0) {
          r(p, X, Y - 2, 2, 1, i % 3 ? "#d1986f" : "#ddb280");
          r(p, X + 2, Y - 1, 1, 1, "#a86e57");
        }
      }
    }
  });
  c.drawImage(garden, x - 151, y - 2);
}
function riverMaquette() {
  return bake("river-maquette", 220, 84, (c) => {
    for (const [col, points] of skylineFaces as [string, number[]][]) {
      const [x1, y1, x2, y2, x3, y3] = points;
      poly(
        c,
        [
          [x1, y1],
          [x2, y2],
          [x3, y3],
        ],
        col,
      );
    }
    c.globalCompositeOperation = "source-atop";
    r(c, 0, 0, 220, 84, "rgba(33,65,96,.24)");
  });
}
function pavementShadow(c: Ctx, x: number, g: number) {
  const shadow = bake("tree-shadow", 114, 27, (p) => {
    const tone = "#405b60";
    poly(
      p,
      [
        [4, 1],
        [14, 0],
        [42, 11],
        [51, 12],
        [56, 17],
        [44, 16],
        [38, 13],
        [10, 4],
      ],
      tone,
    );
    for (let j = 0; j < 22; j++) {
      const a = hash(j + 99) * Math.PI * 2,
        d = Math.sqrt(hash(j + 74)),
        X = Math.round(70 + Math.cos(a) * 28 * d),
        Y = Math.round(13 + Math.sin(a) * 7 * d);
      oval(
        p,
        X,
        Y,
        6 + Math.floor(hash(j + 28) * 9),
        2 + Math.floor(hash(j + 45) * 3),
        tone,
      );
    }
  });
  c.globalAlpha = 0.56;
  c.drawImage(shadow, x - 5, g - 1);
  c.globalAlpha = 1;
}
function house(chapter: number, seed: number) {
  return bake("home" + chapter + seed, 63, 110, (c) => {
    const W = 45 + Math.floor(hash(seed + 6) * 12),
      n = 2 + Math.floor(hash(seed + 41) * 3),
      wall = ["#d5bc90", "#c4ad94", "#d9b794", "#aab99c", "#c79a83", "#a4af9d"][
        seed % 6
      ];
    const top = 108 - 20 * n;
    r(c, 2, top, W, 20 * n, wall);
    r(c, W - 3, top, 5, 20 * n, "#918e7c");
    r(c, 5, top - 3, W - 7, 4, "#c9c6ae");
    r(c, 8, top - 5, 8, 3, "#828c83");
    if (seed % 3 === 1) {
      r(c, 4, top - 10, W - 4, 7, "#677b74");
      r(c, 3, top - 11, W - 2, 2, "#a7aea0");
    }
    if (seed % 3 === 0) {
      r(c, W - 12, top - 8, 8, 6, "#7b9189");
      oval(c, W - 8, top - 8, 4, 2, "#a4b7a4");
    }
    for (let j = 0; j < n - 1; j++) {
      const y = top + 3 + j * 20;
      for (const x of [7, 22, 37]) {
        r(c, x - 1, y - 1, 11, 13, "#e0cba6");
        r(c, x, y, 9, 12, "#516c63");
        r(c, x + 1, y + 1, 3, 10, "#728a77");
        for (let dy = 3; dy < 10; dy += 3) r(c, x + 1, y + dy, 7, 1, "#85957e");
        r(c, x + 4, y, 1, 12, "#b6b19a");
      }
      r(c, 2, y + 11, W - 1, 2, "#7c897b");
      for (let x = 5; x < W; x += 4) r(c, x, y + 12, 1, 4, "#899382");
      r(c, 1, y + 16, W + 2, 2, "#dccba8");
      r(c, 2, y + 18, W, 2, "#9e9982");
      if ((j + seed) % 3 === 0) {
        r(c, 11, y + 12, 6, 3, "#ae755d");
        r(c, 10, y + 9, 8, 3, "#658260");
        r(c, 12, y + 7, 3, 3, "#87945f");
      }
    }
    const y = top + (n - 1) * 20;
    r(c, 4, y + 4, W - 6, 15, "#666e61");
    for (let x = 7; x < W - 8; x += 12) {
      r(c, x, y + 8, 8, 10, "#8e917a");
      r(c, x + 1, y + 9, 6, 3, "#bfac86");
    }
    const awnings = ["#a15d4e", "#507f79", "#b29058", "#8c7972"];
    const aw = awnings[seed % 4];
    r(c, 1, y - 1, W + 1, 5, aw);
    for (let x = 0; x < W; x += 7) {
      r(c, x + 1, y + 1, 3, 4, "#e0c79e");
      r(c, x + 1, y + 5, 7, 1, "#827462");
    }
    if (chapter === 1 || chapter === 2 || chapter === 4) {
      c.globalCompositeOperation = "source-atop";
      r(
        c,
        0,
        0,
        63,
        110,
        chapter === 2 ? "rgba(45,63,94,.48)" : "rgba(87,71,96,.22)",
      );
      c.globalCompositeOperation = "source-over";
      r(c, 6, y + 5, W - 11, 1, "#edc78a");
    }
  });
}
function fountain(c: Ctx, x: number, y: number, t: number) {
  oval(c, x, y, 29, 4, "#9f9c84");
  oval(c, x, y - 2, 29, 4, "#e0d4b1");
  oval(c, x, y - 2, 26, 2, "#84a99d");
  r(c, x - 2, y - 10, 5, 8, "#a9bcb0");
  oval(c, x, y - 10, 5, 1, "#dbe1ca");
  for (const s of [-1, 1])
    for (let j = 0; j < 14; j++) {
      const X = x + s * (3 + j),
        Y =
          y -
          6 -
          Math.round(Math.sin((j / 14) * Math.PI) * 7) +
          Math.floor(j * 0.27);
      if ((j + Math.floor(t * 6)) % 4 !== 1) r(c, X, Y, 2, 1, "#dbe6cd");
    }
  r(c, x - 1, y - 17 - Math.round(Math.sin(t * 4)), 2, 8, "#dbe6cd");
}
function light(c: Ctx, x: number, y: number, night: boolean) {
  r(c, x - 3, y - 3, 8, 3, "#575d54");
  r(c, x - 2, y - 8, 5, 6, "#687165");
  r(c, x, y - 56, 2, 49, "#5e695f");
  r(c, x, y - 55, 1, 46, "#a8a188");
  line(c, x + 1, y - 54, x - 7, y - 59, "#59655c", 2);
  r(c, x - 10, y - 59, 5, 2, "#606c60");
  const col = night ? "#ffdb91" : "#ded9b6";
  if (night) {
    oval(c, x - 10, y - 54, 7, 7, "rgba(240,188,107,.13)");
    oval(c, x - 10, y - 54, 4, 4, "rgba(244,199,125,.22)");
  }
  r(c, x - 14, y - 57, 8, 2, "#617063");
  r(c, x - 13, y - 55, 6, 4, col);
  r(c, x - 12, y - 51, 4, 1, "#797e68");
}
function birds(
  c: Ctx,
  w: number,
  cam: number,
  y: number,
  t: number,
  col: string,
) {
  const root = mod(108 - cam * 0.11 + t * 1.7, w + 50) - 15;
  for (let i = 0; i < 4; i++) {
    const X = root + i * 8,
      Y = y + Math.round(Math.sin(i + 1) * 4 + Math.sin(t * 0.8 + i) * 1.5);
    r(c, X, Y, 2, 1, col);
    r(c, X - 2, Y + (Math.floor(t * 3 + i) % 3 === 1 ? 1 : -1), 2, 1, col);
    r(c, X + 2, Y - 1, 2, 1, col);
  }
}
/** CameraX denotes the left edge in world pixels, groundY the visible walkable surface. */
export function drawScene(
  c: Ctx,
  w: number,
  h: number,
  cameraX: number,
  groundY: number,
  chapter: number,
  time: number,
  spots: Spot[],
) {
  const ch = Math.max(0, Math.min(4, Math.floor(chapter))),
    p = palettes[ch];
  const cam = Math.round(cameraX),
    g = Math.round(groundY),
    base = g - 25,
    river = ch === 2 || (ch === 4 && cam + w / 2 < 1710);
  c.save();
  c.imageSmoothingEnabled = false;
  const skyBase = Math.max(50, base - 32);
  const bank = skyBank(ch, skyBase);
  c.drawImage(bank, 0, 0, 96, skyBase, 0, 0, w, skyBase);
  r(c, 0, skyBase, w, h - skyBase, p.sky[4]);
  const sunX = Math.round(w * [0.78, 0.24, 0.72, 0.39, 0.82][ch] - cam * 0.021),
    sunY = Math.max(
      17,
      Math.round(skyBase * [0.23, 0.36, 0.18, 0.29, 0.31][ch]),
    );
  oval(
    c,
    sunX,
    sunY,
    ch === 2 ? 8 : 13,
    ch === 2 ? 8 : 13,
    ch === 2 ? "#e8dcc2" : "#f6e3a4",
  );
  for (let j = -1; j <= Math.ceil(w / 245) + 1; j++) {
    const x = j * 245 - mod(cam * 0.065 - time * 0.6, 245);
    const idx = Math.floor((cam * 0.065 - time * 0.6) / 245) + j;
    const scale = 0.62 + hash(idx + 99 + ch * 23) * 0.68;
    c.drawImage(
      clouds(ch, Math.abs(idx) % 3),
      Math.round(x - 28),
      Math.round(skyBase * 0.12 + hash(idx + 14 + ch * 11) * 27) - 16,
      Math.round(148 * scale),
      Math.round(49 * scale),
    );
  }
  birds(c, w, cam, Math.max(22, Math.round(skyBase * 0.32)), time, p.far2);
  for (const [speed, y, near] of [
    [0.13, base - (river ? 19 : 6), 0],
    [0.28, base - (river ? 14 : 3), 1],
  ]) {
    const start = -mod(Math.round(cam * speed), 768);
    for (let x = start; x < w; x += 768)
      c.drawImage(distantCity(ch, !!near), x, y - 115);
  }
  if (river) {
    if (ch === 2) {
      const x = -mod(cam * 0.21, 424);
      for (let j = x - 160; j < w; j += 424)
        c.drawImage(riverMaquette(), Math.round(j), base - 94);
    }
    r(c, 0, base - 16, w, 42, ch === 2 ? "#456e7a" : "#779291");
    for (let i = 0; i < 85; i++) {
      const X =
        mod(i * 51 - cam * 0.32 + Math.floor(time * (1 + (i % 3))), w + 12) - 6;
      r(
        c,
        X,
        base - 14 + Math.floor(hash(i * 7) * 31),
        3 + Math.floor(hash(i + 7) * 12),
        1,
        i % 4 === 0 ? "#c2b59a" : "#87a4a2",
      );
    }
  } else {
    const start = Math.floor((cam * 0.38 - 65) / 55);
    for (let j = start; j < start + w / 55 + 3; j++) {
      const x = Math.round(j * 55 - cam * 0.38);
      c.drawImage(
        house(ch, mod(j, 18)),
        x,
        base - 107 + Math.floor(hash(j + ch * 33) * 26),
      );
    }
    r(c, 0, base, w, 25, ch === 0 ? "#87a26d" : "#ad9d87");
  }
  for (const spot of spots) {
    if (!Object.hasOwn(elevations, spot.id)) continue;
    const x = Math.round(spot.x - cam);
    if (x < -180 || x > w + 180) continue;
    if (spot.id === "dinh") {
      r(c, x - 148, base - 7, 296, 17, "#94aa70");
      poly(
        c,
        [
          [x - 22, base - 2],
          [x + 21, base - 2],
          [x + 59, base + 18],
          [x - 61, base + 18],
        ],
        "#c6b89b",
      );
    }
    c.drawImage(facade(spot.id, ch), x - 160, base - 212);
    if (spot.id === "dinh") {
      palaceGarden(c, x, base);
      fountain(c, x, base + 9, time);
      r(c, x, base - 128, 2, 20, "#182535");
      for (let j = 0; j < 20; j++) {
        const y =
          base - 127 + Math.round(Math.sin(time * 5 - j * 0.32) * j * 0.11);
        r(c, x + 2 + j, y, 1, 11, "#421e30");
        r(c, x + 2 + j, y + 1, 1, 9, j % 12 < 7 ? "#eb342b" : "#bc2031");
      }
      const v = base - 122 + Math.round(Math.sin(time * 5 - 3) * 0.9);
      for (const [i, span] of [1, 1, 7, 5, 3, 5].entries())
        r(c, x + 11 - Math.floor(span / 2), v - 3 + i, span, 1, "#ffda44");
    }
    if (spot.id === "thienhau" || spot.id === "binhtay") {
      for (const side of [-1, 1]) {
        const anchor = x + side * 58,
          sx = anchor + Math.round(Math.sin(time * 2 + side) * 2);
        line(c, anchor, base - 67, sx, base - 55, "#27202e");
        oval(c, sx, base - 48, 6, 8, "#211928");
        oval(c, sx, base - 48, 5, 7, "#cf3033");
        r(c, sx - 3, base - 52, 2, 8, "#ff8750");
        r(c, sx - 3, base - 42, 7, 2, "#edb644");
        line(
          c,
          sx,
          base - 40,
          sx + Math.round(Math.sin(time * 2) * 3),
          base - 34,
          "#e05135",
          2,
        );
      }
    }
  }
  if (!river) {
    // Frame the palace rather than covering its screen facade with foliage.
    const firstTree = Math.floor((cam - 75) / 395);
    for (let j = firstTree; j <= firstTree + w / 395 + 2; j++) {
      const wx = 37 + j * 395;
      if (
        spots.some(
          (s) => Object.hasOwn(elevations, s.id) && Math.abs(wx - s.x) < 110,
        )
      )
        continue;
      const x = Math.round(wx - cam);
      if (x < -58 || x > w + 58) continue;
      c.drawImage(tree(ch, mod(j, 6)), x - 56, base - 110);
    }
  }
  if (!river)
    for (let k = 0; k < 15; k++) {
      const f = mod(time * 0.14 + k * 0.127, 1),
        x = mod(k * 391 - cam + Math.sin(f * 9 + k) * 12 + f * 43, w + 53) - 24;
      const y = base - 108 + f * 121;
      if (mod(x + cam, 395) < 128 || mod(x + cam, 395) > 376) {
        r(c, x, y, 3, 1, k % 3 ? "#d9b341" : "#c05b33");
        r(
          c,
          x + Math.round(Math.sin(time * 6 + k)) + 1,
          y - 1,
          2,
          1,
          "#f7df71",
        );
      }
    }
  if (river) {
    for (let i = 0; i < 14; i++) {
      const a = mod(i * 83 - Math.round(cam * 0.32), w + 60) - 30;
      for (let m = 0; m < 9; m++) {
        const glint = hash(i * 31 + m);
        if (glint < 0.2) continue;
        r(
          c,
          a + Math.round(Math.sin(time * 3 + m + i) * 3),
          base - 11 + m * 2,
          2 + Math.round(glint * 7),
          1,
          i % 3 === 0 ? "#ffbe66" : ch === 2 ? "#86c8cd" : "#e9b0a3",
        );
      }
    }
    const bx = Math.floor(mod(75 + time * 14 - cam * 0.45, w + 150)) - 55,
      by = base - 7 + Math.round(Math.sin(time * 1.8));
    poly(
      c,
      [
        [bx - 30, by],
        [bx + 32, by],
        [bx + 25, by + 6],
        [bx - 27, by + 6],
      ],
      "#172634",
    );
    r(c, bx - 29, by + 1, 56, 2, "#f5ac33");
    r(c, bx - 24, by - 8, 45, 8, "#f6d689");
    r(c, bx - 26, by - 9, 45, 2, "#2b344a");
    for (let j = -22; j < 21; j += 6) r(c, bx + j, by - 6, 4, 5, "#325568");
    for (let j = 0; j < 7; j++)
      r(
        c,
        bx - 27 - ((j * 7 + Math.floor(time * 20)) % 39),
        by + 4 + (j % 3),
        5,
        1,
        "#b2d3cb",
      );
  }
  const fenceY = g - 8;
  r(c, 0, fenceY, w, 8, river ? "#898d86" : "#b1ab8b");
  r(c, 0, fenceY, w, 2, river ? "#c9c5ac" : "#d4c9a6");
  const rail = river ? "#687d7c" : "#667d63";
  for (let x = -mod(cam, 11); x < w; x += 11) {
    r(c, x, fenceY - 8, 1, 8, rail);
    if (!river) r(c, x, fenceY - 9, 1, 1, "#abc099");
  }
  r(c, 0, fenceY - 8, w, 1, rail);
  r(c, 0, fenceY - 4, w, 1, rail);
  for (let x = -mod(cam + 22, 88); x < w; x += 88) {
    r(c, x, fenceY - 12, 3, 13, "#9d9f85");
    r(c, x - 1, fenceY - 13, 5, 2, "#d0c6a3");
  }
  for (let x = 335 - mod(cam, 390); x < w; x += 390)
    light(c, x, g - 3, ch === 1 || ch === 2 || ch === 4);
  // Sidewalk lip shares its Y coordinate with the collision model.
  const sidewalk = 12,
    road = g + sidewalk;
  r(c, 0, g, w, sidewalk, p.street[0]);
  r(c, 0, g, w, 1, "#e4d1ad");
  for (let x = -mod(cam, 24); x < w + 12; x += 24) {
    line(c, x, g + 2, x - 4, g + 6, p.street[1]);
    line(c, x + 8, g + 7, x + 5, g + 10, p.street[1]);
  }
  r(c, 0, g + 6, w, 1, p.street[1]);
  r(c, 0, road - 2, w, 2, p.street[2]);
  r(c, 0, road, w, Math.max(0, h - road), p.street[3]);
  r(c, 0, road, w, 2, "#425352");
  for (let x = -mod(cam, 97); x < w; x += 97) {
    r(c, x, road + 3, 13, 3, "#344647");
    for (let i = 1; i < 12; i += 3) r(c, x + i, road + 3, 1, 2, "#7a8177");
  }
  for (let x = -mod(cam, 81); x < w; x += 81)
    r(c, x, road + 20, 33, 2, "#b7b099");
  if (!river) {
    const firstTree = Math.floor((cam - 100) / 395);
    for (let j = firstTree; j <= firstTree + w / 395 + 2; j++) {
      const wx = 37 + j * 395;
      if (
        wx - cam < -115 ||
        wx - cam > w ||
        spots.some(
          (s) => Object.hasOwn(elevations, s.id) && Math.abs(wx - s.x) < 110,
        )
      )
        continue;
      pavementShadow(c, wx - cam, g);
    }
  }
  c.restore();
}
