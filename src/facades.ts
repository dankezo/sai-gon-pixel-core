import { lightLandmark } from "./landmark-glow";
import manifest from "./facades.json";
import { loadPainting } from "./assets";
import { lightPass } from "./light-pass";
type Context = CanvasRenderingContext2D;
type Plan = {
  width: number;
  height: number;
  display: number;
  parts: (string | number)[][];
};
const plans: Record<string, Plan> = manifest;
type Structure = {
  base: HTMLCanvasElement;
  material: HTMLImageElement;
  sunlight: HTMLCanvasElement;
  glass: HTMLCanvasElement;
  flag?: HTMLCanvasElement;
};
const buildings = new Map<string, Structure>();
const pending = new Map<string, Promise<void>>();
function surface(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
export function loadFacade(id: string) {
  const found = pending.get(id);
  if (found) return found;
  const name = "facade-" + id;
  const request = Promise.all([
    loadPainting(name),
    loadPainting(name + "-material"),
  ])
    .then(([atlas, material]) => {
      const { width, height, parts } = plans[id];
      const building: Structure = {
        base: surface(width, height),
        material,
        sunlight: surface(width, height),
        glass: surface(width, height),
      };
      const g = building.base.getContext("2d")!;
      for (const [name, ...coords] of parts) {
        const [x, y, w, h, dx, dy] = coords.map(Number);
        if (name === "flag") {
          building.flag = surface(w, h);
          building.flag
            .getContext("2d")!
            .drawImage(atlas, x, y, w, h, 0, 0, w, h);
        } else g.drawImage(atlas, x, y, w, h, dx, dy, w, h);
      }
      const shade = building.sunlight.getContext("2d")!;
      shade.drawImage(material, 0, 0);
      const mask = shade.getImageData(0, 0, width, height),
        lights = shade.createImageData(width, height);
      const m = mask.data;
      for (let i = 0; i < m.length; i += 4) {
        const exposure = m[i] - m[i + 2],
          alpha = m[i + 3] / 255;
        lights.data[i] = 255;
        lights.data[i + 1] = 196;
        lights.data[i + 2] = 99;
        lights.data[i + 3] = m[i + 1] * alpha;
        m[i] = exposure > 0 ? 255 : 32;
        m[i + 1] = exposure > 0 ? 231 : 46;
        m[i + 2] = exposure > 0 ? 158 : 85;
        m[i + 3] = Math.abs(exposure) * alpha;
      }
      shade.putImageData(mask, 0, 0);
      building.glass.getContext("2d")!.putImageData(lights, 0, 0);
      buildings.set(id, building);
    })
    .catch((error) => {
      pending.delete(id);
      throw error;
    });
  pending.set(id, request);
  return request;
}
export function dimensions(id: string, available: number) {
  const plan = plans[id];
  const scale = Math.min(
    ((plan.display / plan.width) * available) / 195,
    available / plan.height,
  );
  return {
    width: Math.round(plan.width * scale),
    height: Math.round(plan.height * scale),
  };
}
export function drawFacade(
  g: Context,
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
  ch: number,
  t: number,
  light: number,
  actorX = x + w * 0.5,
  streetX = x,
  emphasis = 0,
) {
  const b = buildings.get(id);
  if (!b) return;
  g.save();
  const gpu = lightPass(
    g,
    b.base,
    b.material,
    x,
    y,
    w,
    h,
    streetX,
    actorX,
    y + h,
    ch,
    t,
    light,
  );
  if (!gpu) g.drawImage(b.base, x, y, w, h);
  if (b.flag) {
    const [, , , , , dx, dy] = plans[id].parts[0].map(Number);
    const scale = w / b.base.width;
    for (let i = 0; i < b.flag.width; i++) {
      const left = Math.round((dx + i) * scale),
        right = Math.round((dx + i + 1) * scale);
      if (right > left)
        g.drawImage(
          b.flag,
          i,
          0,
          1,
          b.flag.height,
          x + left,
          y + Math.round(dy * scale + Math.sin(t * 5 - i * 0.18) * i * 0.05),
          right - left,
          Math.ceil(b.flag.height * scale),
        );
    }
  }
  if (!gpu) {
    g.globalAlpha = 0.19 + 0.65 * light;
    g.drawImage(b.sunlight, x, y, w, h);
    g.globalAlpha =
      (ch === 2 ? 0.36 : ch === 1 ? 0.24 : 0.075) *
      (0.73 + 0.27 * Math.sin(t * 0.87 + x * 0.004));
    g.drawImage(b.glass, x, y, w, h);
  }
  g.globalAlpha = 1;
  lightLandmark(g, b.base, x, y, w, h, emphasis, t);
  if (id === "dinh") {
    const fx = x + w * 0.5,
      fy = y + h * 0.985;
    for (let n = 0; n < 13; n++) {
      const u = (t * 0.89 + n / 7) % 1;
      const dx = (n % 2 ? 1 : -1) * u * w * 0.023;
      const dy = 4 * u * (1 - u) * h * (n % 3 ? 0.082 : 0.118);
      g.fillStyle = n % 3 ? "#e4efcf" : "#9bd9c6";
      g.fillRect(Math.round(fx + dx), Math.round(fy - dy), 1, 2);
    }
  } else if (id === "thienhau") {
    for (let i = 0; i < 11; i++) {
      const u = (t * 0.18 + i / 11) % 1;
      g.fillStyle = `rgba(231,209,187,${(1 - u) * 0.5})`;
      g.fillRect(
        Math.round(x + w * 0.5 + Math.sin(u * 8 + t) * 2 * u),
        Math.round(y + h * (0.88 - 0.28 * u)),
        1 + Math.round(u),
        2,
      );
    }
  } else if (id === "benthanh" || id === "binhtay") {
    const cx = x + w * (id === "benthanh" ? 0.5 : 0.501),
      cy = y + h * (id === "benthanh" ? 0.365 : 0.345);
    const radius = h * (id === "benthanh" ? 0.047 : 0.043),
      angle = t * 0.012 - 0.88;
    g.strokeStyle = "#58423c";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(Math.round(cx), Math.round(cy));
    g.lineTo(
      Math.round(cx + Math.sin(angle) * radius),
      Math.round(cy - Math.cos(angle) * radius),
    );
    g.stroke();
  } else if (id === "bitexco" || id === "landmark81" || id === "bason") {
    const pulse = Math.pow(Math.max(0, Math.sin(t * 2.2)), 8);
    g.fillStyle = `rgba(255,109,89,${0.19 + pulse * 0.81})`;
    g.fillRect(
      Math.round(
        x + w * (id === "landmark81" ? 0.51 : id === "bason" ? 0.706 : 0.28),
      ),
      Math.round(y + 1),
      2,
      1,
    );
  }
  g.restore();
}
