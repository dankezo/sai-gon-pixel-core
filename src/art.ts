import blueprints from "./scene-planes.json";
import { castTreeShadows, streetCanopy } from "./canopy";
export { shadeEntities, lightAt } from "./canopy";
type Spot = { x: number; id: string };
type Context = CanvasRenderingContext2D;
type Plan = { width: number; height: number; planes: Record<string, number[]> };
const planes: Record<string, Plan> = blueprints;
const loaded = new Map<string, Promise<HTMLImageElement>>();
const images = new Map<string, HTMLImageElement>();
const embedded = (window as Window & { saigonArt?: Record<string, string> })
  .saigonArt;
export function loadPainting(id: string) {
  let pending = loaded.get(id);
  if (!pending) {
    const picture = new Image();
    pending = new Promise<HTMLImageElement>((resolve, reject) => {
      picture.onload = () => {
        images.set(id, picture);
        resolve(picture);
      };
      picture.onerror = () => {
        loaded.delete(id);
        reject(new Error("Không tải được tranh " + id));
      };
      picture.src =
        embedded?.[id] ?? new URL("art/" + id + ".webp", document.baseURI).href;
    });
    loaded.set(id, pending);
  }
  return pending;
}
const paths = new WeakMap<Spot[], Spot[]>();
function anchors(ch: number, spots: Spot[]) {
  const cached = paths.get(spots);
  if (cached) return cached;
  if (spots.length === 1) return spots;
  const result = spots.slice();
  if (ch === 0) result.push({ x: 625, id: "hem" }, { x: 1535, id: "hem" });
  if (ch === 3) result.push({ x: 980, id: "hemcho" });
  result.sort((a, b) => a.x - b.x);
  paths.set(spots, result);
  return result;
}
const previousImages = new WeakMap<Context, HTMLImageElement>();
const retries = new Map<string, number>();
function requestPainting(id: string) {
  if (images.has(id)) return;
  if ((retries.get(id) ?? 0) > performance.now()) return;
  void loadPainting(id).catch(() => retries.set(id, performance.now() + 3500));
}
function lookup(id: string) {
  const picture = images.get(id);
  if (!picture) requestPainting(id);
  return picture;
}
function requestScene(id: string) {
  const plan = planes[id];
  if (!plan) {
    requestPainting(id);
    return;
  }
  requestPainting(id + "-far");
  for (const name of Object.keys(plan.planes)) requestPainting(id + "-" + name);
}
function layer(
  c: Context,
  id: string,
  key: string,
  x: number,
  y: number,
  scale: number,
  dx = 0,
  dy = 0,
) {
  const bounds = planes[id]?.planes[key];
  if (!bounds) return;
  const im = images.get(id + "-" + key);
  if (!im) return;
  c.drawImage(
    im,
    Math.round(x + bounds[0] * scale + dx),
    Math.round(y + bounds[1] * scale + dy),
    Math.ceil(bounds[2] * scale),
    Math.ceil(bounds[3] * scale),
  );
}
function drawPlate(
  c: Context,
  p: HTMLImageElement,
  w: number,
  h: number,
  cam: number,
  ground: number,
  anchor: number,
  id: string,
  time: number,
) {
  // The scenery drifts behind the pavement. Overscan preserves the full viewport while panning.
  const scale = Math.max((w * 1.13) / p.width, (h * 1.04) / p.height);
  const width = Math.ceil(p.width * scale),
    height = Math.ceil(p.height * scale);
  const pan = Math.max(
    -(width - w) / 2,
    Math.min((width - w) / 2, (anchor - cam - w * 0.37) * 0.28),
  );
  const x = Math.round((w - width) / 2 + pan);
  const baseline = h * (h > w ? 0.85 : 0.9);
  const y = Math.round(
    Math.max(
      h - height,
      Math.min(0, (h - height) * 0.62 + (ground - baseline) * 0.32),
    ),
  );
  const plan = planes[id];
  const ready =
    plan && Object.keys(plan.planes).every((key) => images.has(id + "-" + key));
  const far = ready ? images.get(id + "-far") : undefined;
  c.drawImage(far ?? p, x, y, width, height);
  const drift =
    Math.max(-8, Math.min(8, (anchor - cam - w * 0.37) * 0.07)) * scale;
  if (far) {
    layer(c, id, "palace", x, y, scale, drift * 0.4);
    const flag = plan.planes.flag;
    if (flag) {
      const cloth = images.get(id + "-flag")!;
      for (let u = 0; u < flag[2]; u += 2) {
        const sw = Math.min(2, flag[2] - u);
        const dy = time
          ? ((Math.sin(time * 5.6 - u * 0.16) * u) / flag[2]) * 1.9
          : 0;
        const a = Math.round(x + (flag[0] + u) * scale + drift * 0.4);
        const b = Math.round(x + (flag[0] + u + sw) * scale + drift * 0.4);
        if (b > a)
          c.drawImage(
            cloth,
            u,
            0,
            sw,
            cloth.height,
            a,
            Math.round(y + flag[1] * scale + dy),
            b - a,
            Math.ceil(flag[3] * scale),
          );
      }
    }
    layer(c, id, "walk", x, y, scale, drift * 0.9);
    const wind = time ? Math.sin(time * 0.82 + anchor * 0.018) * 0.8 : 0;
    layer(c, id, "left", x, y, scale, drift + wind);
    layer(c, id, "right", x, y, scale, drift - wind * 0.68);
  }
  if (!time) return;
  if (["bitexco", "bason", "landmark81", "caumong", "nharong"].includes(id)) {
    // Refract only narrow water strips between the far bank and the quay.
    const upper = id === "caumong" ? 0.68 : 0.76,
      lower = id === "caumong" ? 0.81 : 0.835;
    const start = Math.ceil(p.height * upper),
      end = Math.floor(p.height * lower);
    for (let sy = start; sy < end; sy += 3) {
      const ripple = Math.sin(time * 1.8 + sy * 0.64) * 1.3;
      const sx = Math.floor(p.width * 0.22),
        sw = Math.ceil(p.width * 0.56);
      c.drawImage(
        p,
        sx,
        sy,
        sw,
        2,
        Math.round(x + sx * scale + ripple),
        Math.round(y + sy * scale),
        Math.ceil(sw * scale),
        Math.max(1, Math.round(2 * scale)),
      );
    }
  }
  if (id === "dinh") {
    // Water arcs and droplets, anchored to the fountain inside the painting.
    const fx = x + width * 0.506,
      fy = y + height * 0.732;
    c.save();
    c.globalAlpha = 0.68;
    c.fillStyle = "#e6fbec";
    for (let i = 0; i < 16; i++) {
      const u = (time * 1.15 + i / 8) % 1,
        side = i % 2 ? 1 : -1;
      const dx = width * 0.022 * u * side,
        dy = -height * 0.06 * 4 * u * (1 - u);
      c.fillRect(Math.round(fx + dx), Math.round(fy + dy), 1, 2);
    }
    c.restore();
  }
}
export function drawScene(
  c: Context,
  w: number,
  h: number,
  cam: number,
  ground: number,
  ch: number,
  time: number,
  spots: Spot[],
  focus = cam + w * 0.5,
) {
  const stops = anchors(ch, spots);
  let index = 0;
  while (
    index < stops.length - 1 &&
    focus > (stops[index].x + stops[index + 1].x) / 2
  )
    index++;
  const current = stops[index];
  if (!current) return;
  requestPainting(current.id);
  requestScene(current.id);
  const base = images.get(current.id);
  if (base) previousImages.set(c, base);
  const lastImage = previousImages.get(c);
  if (base || lastImage)
    drawPlate(
      c,
      (base ?? lastImage)!,
      w,
      h,
      cam,
      ground,
      current.x,
      current.id,
      time,
    );
  else {
    c.fillStyle = "#247e81";
    c.fillRect(0, 0, w, h);
  }
  for (const next of [stops[index - 1], stops[index + 1]]) {
    if (!next) continue;
    const boundary = (current.x + next.x) / 2;
    if (Math.abs(focus - boundary) < 230) {
      requestPainting(next.id);
      requestScene(next.id);
    }
    const amount = Math.max(0, 1 - Math.abs(focus - boundary) / 48) * 0.5;
    const other = images.get(next.id);
    if (amount && other && base) {
      c.save();
      c.globalAlpha = amount;
      drawPlate(c, other, w, h, cam, ground, next.x, next.id, time);
      c.restore();
    }
  }
  castTreeShadows(c, lookup, w, cam, ground, ch);
}
export function drawForeground(
  c: Context,
  w: number,
  _h: number,
  cam: number,
  ground: number,
  ch: number,
  time: number,
  playerX: number,
) {
  streetCanopy(c, lookup, w, cam, ground, ch, time, playerX);
}
export function drawAir(
  c: Context,
  w: number,
  h: number,
  ground: number,
  cam: number,
  ch: number,
  t: number,
) {
  c.save();
  const night = ch === 2,
    wind = night ? 3 : 6;
  for (let i = 0; i < 26; i++) {
    const span = w + 50;
    const x =
      ((((i * 173 + t * (wind + (i % 3)) - cam * (0.4 + (i % 4) * 0.24)) %
        span) +
        span) %
        span) -
      15;
    const y =
      (i * 61 + t * (1 + (i % 2)) + Math.sin(t * 0.9 + i) * 4) % (ground - 8);
    c.globalAlpha = 0.28 + 0.23 * (1 + Math.sin(t + i));
    c.fillStyle = night ? "#ffe1a1" : i % 4 ? "#fff3bd" : "#e8a66c";
    c.fillRect(Math.round(x), Math.round(y), i % 4 === 0 ? 2 : 1, 1);
  }
  for (let i = 0; i < 8; i++) {
    const x = ((((i * 149 - cam * 0.75) % (w + 13)) + (w + 13)) % (w + 13)) - 7,
      y = ground + (h - ground) * (0.25 + (i % 3) * 0.22);
    c.globalAlpha = Math.max(0, Math.sin(t * 1.3 + i * 3)) * 0.36;
    c.fillStyle = night ? "#ffd89a" : "#fff4d2";
    c.fillRect(Math.round(x), Math.round(y), 4 + (i % 4), 1);
  }
  c.restore();
}
