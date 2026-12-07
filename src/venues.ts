import { lightLandmark } from "./landmark-glow";
import { lightPass } from "./light-pass";
import type { LocationMap } from "./locations";
import { loadPainting, lookup } from "./assets";

const proportions: Record<string, number> = {
  nguyenhue: 2.2,
  duongsach: 1.22,
  buivien: 1.27,
  bachdang: 1.68,
  haosiphuong: 1.03,
  hoconrua: 1.18,
  caphe42: 0.94,
};
export const isVenue = (id: string) => Object.hasOwn(proportions, id);
const cast = [
  "toast",
  "guitar",
  "bartender",
  "football",
  "phone",
  "audience",
  "gold0",
  "gold1",
  "gold2",
  "gold3",
  "buffalo",
  "photo",
  "pose",
  "table0",
  "table1",
  "dance0",
  "dance1",
  "dance2",
  "dance3",
];
export function loadVenue(id: string) {
  return Promise.all(
    (id === "buivien" ? cast : [id, "photo", "pose"]).map((name) =>
      loadPainting("venue-" + name),
    ),
  );
}
export function venueSize(id: string, available: number) {
  const height = Math.round(
    available *
      (id === "nguyenhue"
        ? 0.66
        : id === "bachdang"
          ? 0.66
          : id === "duongsach"
            ? 0.75
            : 0.91),
  );
  return { height, width: Math.round(height * proportions[id]) };
}
type Context = CanvasRenderingContext2D;
function figure(
  c: Context,
  id: string,
  x: number,
  feet: number,
  height: number,
  mirror = false,
) {
  const image = lookup("venue-" + id);
  if (!image) return;
  const w = Math.round((height * image.width) / image.height);
  c.fillStyle = "#271c3a59";
  c.fillRect(
    Math.round(x - w * 0.27),
    Math.round(feet - 1),
    Math.round(w * 0.54),
    2,
  );
  c.save();
  c.translate(Math.round(x), Math.round(feet));
  if (mirror) c.scale(-1, 1);
  c.drawImage(image, -Math.round(w / 2), -height, w, height);
  c.restore();
}
export function venueFront(
  c: Context,
  id: string,
  x: number,
  base: number,
  width: number,
  height: number,
  t: number,
  camera: number,
  player: number,
  chapter: number,
  exposure: number,
  emphasis = 0,
) {
  const image = lookup("venue-" + (id === "buivien" ? "buffalo" : id));
  if (
    image &&
    !lightPass(
      c,
      image,
      undefined,
      x,
      base - height,
      width,
      height,
      x + camera,
      player - camera,
      base,
      id === "buivien" ? 2 : chapter,
      t,
      exposure,
    )
  )
    c.drawImage(image, x, base - height, width, height);
  if (image) lightLandmark(c, image, x, base - height, width, height, emphasis, t);
  if (id !== "buivien") return;
  c.save();
  const stageX = x + width * 0.49,
    deck = base - 2;
  c.beginPath();
  c.rect(x, base - height, width, height);
  c.clip();
  // Stage lights sweep across the recessed doorway, behind the dancers.
  for (let i = 0; i < 3; i++) {
    const topX = stageX + (i - 1) * width * 0.092,
      topY = deck - height * 0.34;
    const end = topX + Math.sin((t * Math.PI) / 2 + i * 1.8) * width * 0.1;
    const glow = c.createLinearGradient(topX, topY, end, deck);
    glow.addColorStop(0, ["#a7fff47a", "#ff71bf80", "#c690ff80"][i]);
    glow.addColorStop(1, "#eb7fff0c");
    c.fillStyle = glow;
    c.beginPath();
    c.moveTo(topX - 1, topY);
    c.lineTo(end + 11, deck);
    c.lineTo(end - 11, deck);
    c.closePath();
    c.fill();
    c.fillStyle = "#fff0d5";
    c.fillRect(topX - 1, topY, 2, 1);
  }
  const rhythm = [0, 1, 2, 3, 2, 1, 0, 3];
  for (let i = 0; i < 2; i++) {
    const tick = Math.floor(Math.max(0, Number.isFinite(t) ? t : 0) * 4);
    const frame = rhythm[(tick + i * 2) % rhythm.length];
    figure(
      c,
      (i ? "gold" : "dance") + frame,
      stageX + (i - 0.5) * width * 0.115,
      deck,
      Math.round(height * 0.23),
      i === 1,
    );
  }
  c.restore();
}
export function venuePeople(
  c: Context,
  id: string,
  x: number,
  width: number,
  ground: number,
  t: number,
) {
  if (id === "buivien") {
    const acts = ["toast", "bartender", "audience"];
    const marks = [0.09, 0.27, 0.91];
    for (let i = 0; i < acts.length; i++) {
      const feet = ground - 12 - (i === 1 ? 5 : 0);
      const sway = Math.round(Math.sin(t * (i === 1 ? 1.3 : 2.1) + i) * 0.6);
      figure(c, acts[i], x + width * marks[i], feet, 32 + sway, i === 2);
    }
    c.fillStyle = "#c1579038";
    c.fillRect(x + width * 0.21, ground - 22, width * 0.33, 2);
  }
}

const roles = ["reader", "vendor", "snap", "aodai", "pose", "photo"];
export function photoVisitors(
  c: Context,
  id: string,
  x: number,
  ground: number,
  t: number,
  guests: readonly number[],
  distance: number,
) {
  if (x < -75 || x > c.canvas.width + 75) return;
  const pick = Array.from(id).reduce((seed, ch) => seed + ch.charCodeAt(0), 0);
  c.save();
  c.globalAlpha = .25 + .75 * Math.max(0, 1 - Math.max(0,distance - 30) / 95);
  for (const side of [-1,1]) for (const top of [0,1]) {
    const left = Math.round(x + side*16), y = ground-(top ? 53 : 4);
    c.fillStyle = "#34444bd9";
    c.fillRect(left-(side>0?5:1), y-1, 7, 3);
    c.fillRect(left-1, y-(top?0:5), 3, 6);
    c.fillStyle = "#ffe5a5";
    c.fillRect(left-(side>0?4:0), y, 5, 1);
    c.fillRect(left, y-(top?0:4), 1, 5);
  }
  c.restore();
  guests.forEach((offset, i) => {
    if (i === 1 && pick % 5 === 0) return;
    const role =
      i === 0
        ? ["snap", "photo", "snap", "phone"][pick % 4]
        : ["pose", "aodai", "reader", "phone", "guitar"][pick % 5];
    figure(
      c,
      role,
      x + offset,
      ground - (i ? 17 : 14),
      33 + Math.round(Math.sin(t * 1.25 + i) * 0.55),
      offset > 0,
    );
    if (!i && t > 0 && (t + pick * 0.01) % 5.4 < 0.09) {
      const flash = x + offset + (offset < 0 ? 5 : -5);
      c.fillStyle = "#fff3c5";
      c.fillRect(flash - 2, ground - 42, 5, 1);
      c.fillRect(flash, ground - 44, 1, 5);
    }
  });
}
function stall(c: Context, id: string, x: number, y: number, w: number) {
  const im = lookup("venue-" + id);
  if (!im) return;
  const h = Math.round((w * im.height) / im.width);
  c.drawImage(im, Math.round(x - w / 2), y - h, w, h);
}
function lantern(c: Context, hook: number, roof: number, t: number) {
  const x = hook + Math.round(Math.sin(t * 1.4 + hook * 0.05) * 0.8),
    y = roof + 7;
  c.fillStyle = "#4d3940";
  c.fillRect(hook, roof, 1, 6);
  c.fillStyle = "#a56c43";
  c.fillRect(x - 2, y - 2, 5, 2);
  c.fillStyle = "#8a3637";
  c.fillRect(x - 4, y, 9, 7);
  c.fillRect(x - 3, y - 1, 7, 9);
  c.fillStyle = "#df694b";
  c.fillRect(x - 3, y, 6, 6);
  c.fillStyle = "#f8b66d";
  c.fillRect(x - 1, y, 1, 6);
  c.fillRect(x - 2, y + 7, 5, 1);
  c.fillStyle = "#bf713b";
  c.fillRect(x, y + 8, 1, 3);
}
export function streetDetails(
  c: Context,
  m: LocationMap,
  cam: number,
  ground: number,
  w: number,
  t: number,
  shopfronts: readonly number[],
  clear: (x: number, radius: number) => boolean,
) {
  const id = m.site.id,
    theme = m.theme;
  const near = (x: number, r: number) => x + r >= cam && x - r < cam + w;
  const left = m.start,
    right = m.end,
    center = m.site.x,
    base = ground - 31;
  if (theme === "neon") {
    // The counters and spectators occupy the pavement in front of the continuous bar frontage.
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 5; i++) {
        const at = center + side * (263 + i * 155);
        if (!near(at, 96) || !clear(at, 25)) continue;
        const x = Math.round(at - cam);
        const crowd =
          side < 0
            ? ["guitar", "table1", "football", "phone", "table0"]
            : ["phone", "football", "table0", "guitar", "table1"];
        const px = x + (side < 0 ? -8 : 7);
        figure(
          c,
          crowd[i],
          px,
          ground - 10 - (i % 2) * 3,
          31 + Math.round(Math.sin(t * 1.25 + i) * 0.65),
          side > 0,
        );
        const beat = (1 + Math.cos(t * Math.PI * 4 - i * 0.56)) / 2;
        c.fillStyle = "rgba(248,95,173," + (0.15 + beat * 0.26) + ")";
        c.fillRect(x - 58, base + 3, 55, 2);
      }
    }
    // Sagging strings join balconies across the gaps between the low tube houses.
    for (
      let span = Math.floor((cam - left) / 82) - 1;
      left + span * 82 < cam + w + 15;
      span++
    ) {
      const at = left + span * 82,
        px = Math.round(at - cam);
      if (Math.abs(at + 41 - center) < 148) continue;
      const y = base - 69 - (Math.abs(span) % 3) * 5;
      c.strokeStyle = "#282336";
      c.beginPath();
      c.moveTo(px, y);
      c.quadraticCurveTo(px + 40, y + 14, px + 82, y + 4);
      c.stroke();
      for (let j = 1; j < 7; j++) {
        const u = j / 7,
          k = Math.round(y + 28 * u * (1 - u) + 4 * u * u);
        c.fillStyle = ["#f9b97b", "#7ddad9", "#f18abc"][
          (j + Math.abs(span)) % 3
        ];
        c.fillRect(px + Math.round(82 * u), k, 2, 2);
      }
    }
    return;
  }
  // Surface accents share the kerb plane with the actors and vary with the street.
  if (id === "nguyenhue") {
    for (let n = 0; n < 7; n++) {
      const x = Math.round(center - 98 + n * 10 - cam),
        jet = Math.round(4 + 9 * (0.5 + 0.5 * Math.sin(t * 2.3 + n * 0.8)));
      if (x < 0 || x > w) continue;
      c.fillStyle = "#847b91";
      c.fillRect(x - 3, base + 7, 7, 1);
      c.fillStyle = "#ace1db";
      c.fillRect(x, base + 6 - jet, 1, jet);
      c.fillStyle = "#ffe9c4";
      c.fillRect(x, base + 4 - jet, 1, 2);
    }
  }
  if (theme === "garden" || id === "ducba") {
    for (let i = 0; i < 9; i++) {
      const at = left + 42 + ((i * 103) % (right - left - 40)),
        px = Math.round(at - cam);
      if (!near(at, 5)) continue;
      c.fillStyle = i % 2 ? "#ad8159" : "#a0a46b";
      c.fillRect(px, ground - 6 + (i % 3) * 3, 3, 1);
    }
  }
  if (theme === "theatre") {
    for (const d of [-1, 1]) {
      const px = Math.round(center + 106 * d - cam);
      if (px < -8 || px > w + 8 || !clear(center + 106 * d, 14)) continue;
      c.fillStyle = "#403d4b";
      c.fillRect(px - 2, base - 29, 3, 35);
      c.fillRect(px - 4, base + 4, 7, 2);
      c.fillStyle = "#735749";
      c.fillRect(px - 4, base - 34, 7, 7);
      c.fillStyle = "#ffd48d";
      c.fillRect(px - 3, base - 33, 5, 5);
    }
  }
  if (id === "hoconrua" || id === "bachdang") {
    for (let i = 0; i < 10; i++) {
      const x = Math.round(
        center - cam + (i - 5) * 9 + Math.sin(t * 0.85 + i) * 3,
      );
      c.fillStyle = i % 2 ? "#97c1bb" : "#c6b4a2";
      c.fillRect(x, base - 5 + (i % 3), 3 + (i % 4), 1);
    }
  }
  const accessories: Record<string, string[]> = {
    books: ["bookshelf", "bookshelf"],
    market: ["spices", "snack"],
    shrine: ["spices", "spices"],
    alley: ["spices", "snack"],
    garden: [],
    cafe: [],
    quay: [],
  };
  const props = accessories[theme] ?? [];
  for (let i = 0; i < shopfronts.length; i++) {
    const at = shopfronts[i],
      x = Math.round(at - cam);
    if (!near(at, 75) || Math.abs(at - center) < 87) continue;
    if (props.length) {
      const name = props[(i + id.length) % props.length],
        width = theme === "books" ? 83 : theme === "market" ? 72 : 54;
      stall(c, name, x, ground - 22, width);
      const awning = lookup("venue-" + name);
      if (awning && (theme === "shrine" || theme === "alley")) {
        const roof =
          ground - 22 - Math.round((width * awning.height) / awning.width) + 6;
        lantern(c, x + 18, roof, t);
      }
    }
    const actor =
      theme === "books"
        ? "reader"
        : theme === "market" || theme === "alley"
          ? (i ? "phone" : id === "binhtay" ? "vendor" : "reader")
          : theme === "shrine"
            ? "aodai"
            : ["snap","phone","reader","pose","aodai","guitar"][(id.length + i * 3) % 6];
    figure(c, actor, x + (i ? 20 : -18), ground - 13, 31 + i * 3);
  }
  if (theme === "quay")
    for (let x = left + 24; x < right; x += 63) {
      if (!near(x, 12) || Math.abs(x - center) < 68) continue;
      const px = Math.round(x - cam);
      c.fillStyle = "#434558";
      c.fillRect(px - 3, base + 1, 6, 5);
      c.fillRect(px - 4, base, 8, 2);
      c.fillStyle = "#d3b7a4";
      c.fillRect(px - 3, base, 5, 1);
    }
}
export function loadStreetCast(theme: string) {
  const props =
    theme === "neon"
      ? ["buffalo", "table0", "table1"]
      : ["bookshelf", "spices", "snack"];
  return Promise.all(
    [...roles, "phone", "guitar", ...props].map((id) => loadPainting("venue-" + id)),
  );
}
