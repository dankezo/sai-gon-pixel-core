import { useCanvasLighting } from "./light-pass";
import { prepareFrontage, frontage } from "./streetwall";
import {
  isVenue,
  loadVenue,
  venueSize,
  venueFront,
  venuePeople,
} from "./venues";
import { streetLight, castTreeShadows, streetCanopy, lightAt } from "./canopy";
import { loadPainting, lookup } from "./assets";
import { loadFacade, dimensions, drawFacade } from "./facades";
import { street } from "./street";
export { loadPainting, lightAt };
export { shadeEntities } from "./canopy";
type Context = CanvasRenderingContext2D;
type Spot = { id: string; x: number };
const palettes = [
  ["#3d9cd8", "#9bdde5", "#ffe3ae", "#85adbb", "#5c8d99", "#365e56"],
  ["#645894", "#e69190", "#ffcc88", "#ac7183", "#795872", "#413c56"],
  ["#13204a", "#354780", "#bc748b", "#484071", "#262e58", "#151e3a"],
  ["#50a1b3", "#b6dacd", "#ffd695", "#92999c", "#708480", "#465849"],
  ["#7267a9", "#ec9089", "#ffcf8a", "#ad7785", "#6a587b", "#463c60"],
];
const layers = ["cloud-0", "cloud-1", "cloud-2", "cloud-3"];
export function loadScene(id: string) {
  const background = ["bitexco", "bason", "landmark81"].includes(id)
    ? ["skyline-night"]
    : ["garden-0", "garden-1", "garden-2"];
  return Promise.all([
    isVenue(id) ? loadVenue(id) : loadFacade(id),
    prepareFrontage(id),
    ...layers.map(loadPainting),
    ...background.map(loadPainting),
  ]);
}
const skies: Record<string, [string, string, string]> = {
  ducba: ["#4faaca", "#acdfe1", "#ffe7bc"],
  buudien: ["#54a3c1", "#abdbda", "#fde2b2"],
  duongsach: ["#7fbbc0", "#cae3be", "#fce6a9"],
  nguyenhue: ["#535986", "#c98796", "#ffd197"],
  caphe42: ["#423d76", "#ac7198", "#f9af86"],
  benthanh: ["#302f5a", "#976584", "#ec9b70"],
  bachdang: ["#101e3e", "#304e70", "#b1788c"],
  landmark81: ["#121e43", "#3a4276", "#8e7294"],
  haosiphuong: ["#88b9b4", "#d2d9ae", "#f6d197"],
  thienhau: ["#699fa6", "#b9cdb6", "#efc594"],
  caumong: ["#717995", "#dea096", "#f9d4aa"],
  tandinh: ["#8585ae", "#efabab", "#ffcc94"],
  hoconrua: ["#57578c", "#d4889b", "#f9b991"],
};
function sky(
  c: Context,
  w: number,
  base: number,
  cam: number,
  ch: number,
  t: number,
  id: string,
) {
  const colors = skies[id] ?? palettes[ch];
  const grad = c.createLinearGradient(0, 0, 0, base);
  grad.addColorStop(0, colors[0]);
  grad.addColorStop(0.55, colors[1]);
  grad.addColorStop(1, colors[2]);
  c.fillStyle = grad;
  c.fillRect(0, 0, w, base + 1);
  const sun = Math.round(w * 0.74 - cam * 0.043),
    sy = Math.round(base * 0.31);
  const halo = c.createRadialGradient(sun, sy, 9, sun, sy, 82);
  halo.addColorStop(0, ch === 2 ? "#bdd6ff59" : "#fff4bfaa");
  halo.addColorStop(1, "#fff7be00");
  c.fillStyle = halo;
  c.fillRect(sun - 83, sy - 83, 166, 166);
  c.fillStyle = ch === 2 ? "#fff4ce" : "#fffbd8";
  for (let y = -11; y <= 11; y++) {
    const r = Math.round(Math.sqrt(128 - y * y));
    c.fillRect(sun - r, sy + y, r * 2, 1);
  }
  for (let layer = 0; layer < 2; layer++) {
    const offset =
      Math.round(cam * (0.08 + 0.1 * layer) - t * (1.6 + layer * 1.7)) +
      layer * 113;
    const step = layer ? 227 : 158;
    c.globalAlpha =
      ch === 2 ? 0.12 : ch === 1 || ch === 4 ? 0.54 : layer ? 0.91 : 0.6;
    for (
      let i = Math.floor(offset / step) - 1;
      i < (offset + w) / step + 1;
      i++
    ) {
      const index = (((i + layer * 2) % 4) + 4) % 4,
        cloud = lookup("cloud-" + index);
      if (!cloud) continue;
      const width = step + index * 14,
        height = Math.round((width * cloud.height) / cloud.width);
      c.drawImage(
        cloud,
        i * step - offset,
        Math.round(base * (layer ? 0.62 : 0.39)) - height + index * 12,
        width,
        height,
      );
    }
  }
  c.globalAlpha = 1;
  if (ch === 2) {
    const strip = lookup("skyline-night");
    if (strip) {
      for (let layer = 0; layer < 2; layer++) {
        const width = layer ? 518 : 710,
          height = Math.round((width * strip.height) / strip.width);
        c.globalAlpha = layer ? 0.86 : 0.48;
        for (
          let x =
            -Math.round(cam * (layer ? 0.45 : 0.29) + layer * 210) % width;
          x < w;
          x += width
        )
          c.drawImage(strip, x, base - height, width, height);
      }
      c.globalAlpha = 1;
      return;
    }
  }
  for (let layer = 0; layer < 2; layer++) {
    const strip = skylineStrip(ch,layer);
    const offset = Math.round(cam*(.29+.16*layer));
    for (let x = -((offset % strip.width + strip.width) % strip.width); x < w; x += strip.width)
      c.drawImage(strip,x,base-strip.height);
  }
}
const skylineStrips = new Map<number, HTMLCanvasElement>();
function skylineStrip(ch: number, layer: number) {
  const key=ch*2+layer;
  const existing=skylineStrips.get(key);
  if(existing) return existing;
  const strip=document.createElement("canvas"), step=layer ? 23 : 16;
  strip.width=step*32;
  strip.height=140;
  const g=strip.getContext("2d")!;
  for(let i=0;i<32;i++){
    const x=i*step, seed=Math.abs(Math.round(Math.sin(i*73+layer*12)*773));
    const height=(layer?23:44)+seed%48, y=strip.height-height;
    g.fillStyle=palettes[ch][3+layer];
    g.fillRect(x,y,step,height);
    g.fillRect(x+3,y-4,step-9,4);
    if(seed%3===0) g.fillRect(x+5,y-11,1,8);
    g.fillStyle="#ffe5c52e";
    g.fillRect(x,y,2,height);
    for(let row=3;row<height;row+=6) if((row+seed)%4!==0)
      g.fillRect(x+5,y+row,seed%2?step-8:4,1);
  }
  skylineStrips.set(key,strip);
  return strip;
}
const reflections = new WeakMap<Context, { strip: HTMLCanvasElement; cam: number; t: number; bank: number; id: string }>();
function river(
  c: Context,
  w: number,
  y: number,
  cam: number,
  t: number,
  ch: number,
  id: string,
) {
  const grad = c.createLinearGradient(0, y, 0, y + 37);
  grad.addColorStop(0, ch === 2 ? "#544576" : "#d68b89");
  grad.addColorStop(1, ch === 2 ? "#182e55" : "#585b81");
  c.fillStyle = grad;
  c.fillRect(0, y, w, 37);
  // Reflect the actual waterfront in short strips displaced by ripples.
  const { e, f } = c.getTransform();
  let frame = reflections.get(c);
  if (!frame) {
    const strip = document.createElement("canvas");
    strip.height = 72;
    frame = { strip, t: -Infinity, cam, bank: y, id };
    reflections.set(c, frame);
  }
  const strip = frame.strip;
  // Water ripples move every frame. Refresh their distant source only as it changes.
  if (!useCanvasLighting || strip.width !== c.canvas.width || frame.bank !== y || frame.id !== id ||
      Math.abs(t - frame.t) >= .12 || Math.abs(cam - frame.cam) >= 14) {
    if (strip.width !== c.canvas.width) strip.width = c.canvas.width;
    strip.getContext("2d")!.drawImage(c.canvas, 0, Math.round(y + f) - 72, strip.width, 72, 0, 0, strip.width, 72);
    Object.assign(frame, { cam, t, bank: y, id });
  }
  c.globalAlpha = 0.61;
  for (let row = 0; row < 35; row += 2) {
    const shift = Math.round(Math.sin(t * 1.9 + row * 2.34) * (1 + row * 0.1));
    c.drawImage(
      strip,
      0,
      70 - row * 2,
      strip.width,
      2,
      shift - e + Math.round((frame.cam - cam) * .86),
      y + row,
      strip.width,
      Math.min(2, 35 - row),
    );
  }
  c.globalAlpha = 1;
  for (let i = 0; i < w / 3; i++) {
    const x =
      Math.round(
        (((i * 73 + Math.sin(i + t * 1.6) * 3 - cam * 0.52) % (w + 24)) +
          w +
          24) %
          (w + 24),
      ) - 12;
    c.fillStyle = i % 3 ? "#ffc87977" : "#acf0ff66";
    c.fillRect(x, y + ((i * 13) % 35), 2 + (i % 9), 1);
  }
}
// Both approaches share the facade's projection. The deck enters a masonry
// abutment, then descends into the continuous quay road on each bank.
function channelUnderSpan(
  c: Context,
  x: number,
  w: number,
  h: number,
  water: number,
  id: string,
  t: number,
) {
  const depth = Math.max(9, Math.round(h * (id === "bason" ? 0.21 : 0.4)));
  const far = water - depth;
  c.fillStyle = id === "bason" ? "#4c506e" : "#ab8597";
  c.fillRect(x, far, w, depth);
  c.fillStyle = id === "bason" ? "#a9a2a0" : "#ebc5ab";
  c.fillRect(x, far, w, 1);
  for (let i = 0; i < Math.ceil(w / 3); i++) {
    const y = 1 + ((i * 13) % (depth - 1));
    const offset = Math.round(Math.sin(t * 1.5 + y) * 2);
    c.fillStyle = i % 3 ? "#e0bfd155" : "#b1cfd75c";
    c.fillRect(x + ((i * 67 + offset + w) % w), far + y, 2 + (i % 7), 1);
  }
}
function bridgeBanks(
  c: Context,
  id: string,
  left: number,
  width: number,
  height: number,
  water: number,
  viewport: number,
) {
  const steel = id === "caumong";
  const top = water - height;
  const stone = steel
    ? ["#ab8879", "#6d6267", "#574f5a", "#d5ac8b"]
    : ["#676079", "#45465d", "#36364e", "#a29899"];
  for (const side of [-1, 1]) {
    const end = side < 0 ? left : left + width;
    const deck =
      top + Math.round(height * (steel ? 0.73 : side < 0 ? 0.807 : 0.858));
    const rise = water - deck;
    const run = Math.max(34, rise * 4);
    const roadEnd = end + side * run;
    const outer = side < 0 ? 0 : viewport;
    if ((side < 0 && end < -4) || (side > 0 && end > viewport + 4)) continue;
    c.fillStyle = stone[1];
    const first = Math.min(outer, roadEnd),
      last = Math.max(outer, roadEnd);
    if ((side < 0 && roadEnd > 0) || (side > 0 && roadEnd < viewport)) {
      c.fillRect(first, water - 3, last - first, 3);
      c.fillStyle = stone[3];
      c.fillRect(first, water - 4, last - first, 1);
    }
    // Stepped retaining wall, coping, handrail and small mooring lamps.
    for (let d = -3; d <= run; d++) {
      const x = end + side * d;
      if (x < 0 || x >= viewport) continue;
      const y = deck + Math.round((Math.max(0, d) / run) * (rise - 4));
      c.fillStyle = stone[1];
      c.fillRect(x, y, 1, water - y);
      for (let row = y + 4; row < water; row += 4) {
        c.fillStyle = stone[2];
        c.fillRect(x, row, 1, 1);
        if ((d + Math.floor(row / 4) * 5) % 11 === 0)
          c.fillRect(x, row - 3, 1, 3);
      }
      c.fillStyle = stone[0];
      c.fillRect(x, y, 1, 2);
      c.fillStyle = stone[3];
      c.fillRect(x, y - 1, 1, 1);
      c.fillStyle = steel ? "#477378" : "#73758a";
      c.fillRect(x, y - 4, 1, 1);
      if (d % 9 === 0) c.fillRect(x, y - 4, 1, 4);
      if (d > 0 && d % 31 === 0) {
        c.fillRect(x, y - 10, 1, 10);
        c.fillStyle = "#ffd68c";
        c.fillRect(x - 1, y - 11, 3, 2);
      }
    }
    c.fillStyle = stone[2];
    c.fillRect(end - 3, deck + 1, 7, water - deck);
    c.fillStyle = stone[0];
    c.fillRect(end - 4, deck, 9, 3);
    c.fillStyle = stone[3];
    c.fillRect(end - 4, deck, 9, 1);
  }
}
function quayFootings(
  c: Context,
  id: string,
  x: number,
  width: number,
  h: number,
  water: number,
) {
  const historic = id === "caumong";
  const top = water - h;
  for (const side of [-1, 1]) {
    const end = side < 0 ? x : x + width;
    const deck =
      top + Math.round(h * (historic ? 0.73 : side < 0 ? 0.807 : 0.858));
    c.save();
    c.translate(end, water);
    c.scale(side, 1);
    // The cap carries the end girder. Its footing projects into the channel.
    c.fillStyle = historic ? "#715f63" : "#47465c";
    c.beginPath();
    c.moveTo(-4, deck - water + 3);
    c.lineTo(11, deck - water + 5);
    c.lineTo(23, 4);
    c.lineTo(16, 10);
    c.lineTo(-6, 7);
    c.closePath();
    c.fill();
    c.fillStyle = historic ? "#ab8b75" : "#706b80";
    for (let row = deck - water + 5; row <= 4; row += 4)
      c.fillRect(-4, row, 11, 1);
    c.fillStyle = historic ? "#d4af86" : "#9391a2";
    c.fillRect(-6, deck - water + 1, 18, 3);
    c.fillStyle = historic ? "#aa8a79" : "#696478";
    c.fillRect(-7, 6, 24, 2);
    c.fillStyle = historic ? "#f5bd9e" : "#b7b3c7";
    c.fillRect(-8, 9, 19, 1);
    c.restore();
  }
}
function theatrePlinth(
  c: Context,
  x: number,
  w: number,
  h: number,
  bottom: number,
) {
  // The wings terminate one storey above the bottom of the entrance stair.
  // Extend their stone footing down to the forecourt. A silhouette shadow
  // alone leaves a visible gap beneath both pilasters.
  const rise = Math.max(6, Math.round(h * 0.14));
  const top = bottom - rise;
  const bands = ["#a47b78", "#97726e", "#b38c7d", "#856765"];
  for (const [a, b] of [
    [0.015, 0.195],
    [0.808, 0.988],
  ]) {
    const left = Math.round(x + a * w),
      width = Math.ceil((b - a) * w);
    c.fillStyle = "#99716d";
    c.fillRect(left, top, width, rise);
    for (let row = 0; row < rise; row += 4) {
      c.fillStyle = bands[Math.floor(row / 4) % 4];
      c.fillRect(left, top + row, width, 1);
      c.fillStyle = "#745c60";
      for (let i = 5 + (row % 8 ? 8 : 0); i < width; i += 17)
        c.fillRect(left + i, top + row, 1, 3);
    }
    c.fillStyle = "#d6ae95";
    c.fillRect(left - 1, bottom - 4, width + 2, 2);
    c.fillStyle = "#64555a";
    c.fillRect(left - 2, bottom - 2, width + 4, 2);
  }
}
function forecourt(
  c: Context,
  id: string,
  x: number,
  w: number,
  base: number,
  ch: number,
) {
  const colors = [
    ["#c09e85", "#e3c09a", "#967c70", "#756d64"],
    ["#af8183", "#dcaa93", "#8d686d", "#6b515a"],
    ["#615d79", "#94849a", "#514c68", "#383750"],
    ["#c39a77", "#e0b68e", "#a37c6a", "#7f6055"],
    ["#ae8892", "#d9aa9d", "#866572", "#644e5c"],
  ][ch];
  const theater = id === "nhahat";
  const height = theater ? 13 : 7;
  const pad = theater ? 12 : 5;
  c.save();
  for (let j = 0; j < height; j++) {
    const near = (j + 1) / height,
      left = Math.round(x - near * pad),
      width = Math.ceil(w + near * pad * 2);
    c.fillStyle =
      j === 0 ? colors[3] : j === height - 1 ? colors[2] : colors[0];
    c.fillRect(left, base + j, width, 1);
    if (j === Math.floor(height * 0.4) || j === height - 2) {
      c.fillStyle = colors[1];
      c.fillRect(left, base + j, width, 1);
    } else if (j > 0) {
      const slabs = Math.max(2, Math.round(w / 23));
      for (let i = 1; i < slabs; i++) {
        c.fillStyle = colors[2];
        c.fillRect(left + Math.round((width * i) / slabs), base + j, 1, 1);
      }
    }
  }
  // The entrance has a sloped approach which meets the paving where the
  // final riser lands. The step edges recede toward the double doors.
  if (theater) {
    for (let j = 0; j < 8; j++) {
      const stepX = x + w * 0.188 - j * 0.9,
        span = w * 0.625 + j * 1.8;
      c.fillStyle =
        j % 3 === 0 ? colors[3] : j % 3 === 1 ? colors[1] : colors[0];
      c.fillRect(Math.round(stepX), base + j, Math.ceil(span), 1);
    }
  }
  c.restore();
}
// Tỷ lệ dãy nhà lân cận so với địa danh và người đi bộ.
const wallHeight: Record<string, number> = {
  dinh: 0.28, ducba: 0.29, buudien: 0.31, duongsach: 0.33,
  nhahat: 0.57, nguyenhue: 0.37, caphe42: 0.48, benthanh: 0.43, buivien: 0.88,
  bitexco: 0.29, bason: 0.25, landmark81: 0.27, bachdang: 0.29,
  binhtay: 0.38, thienhau: 0.37, haosiphuong: 0.61,
  nharong: 0.37, caumong: 0.31, tandinh: 0.37, hoconrua: 0.37,
};
export function drawScene(
  c: Context,
  w: number,
  h: number,
  cam: number,
  ground: number,
  ch: number,
  t: number,
  spots: Spot[],
  playerX = cam + w * 0.37,
  focusX?: number,
  showTree?: (x:number)=>boolean,
  mark?: (x:number, y:number, height:number)=>void,
) {
  cam = Math.round(cam);
  ground = Math.round(ground);
  const locationId = spots.length === 1 ? spots[0].id : "";
  const waterDepth = ch === 2 || locationId === "nharong" || locationId === "caumong" ? 35 : 0;
  const quay = waterDepth >= 1,
    base = ground - 32,
    bank = base - Math.round(waterDepth);
  const available = Math.min(bank - 10, Math.min(bank * 0.93, 222, w * 1.25));
  const sites = spots.map((s) => {
    const size = isVenue(s.id)
      ? venueSize(s.id, available)
      : dimensions(s.id, available);
    const center = isVenue(s.id)
      ? Math.round(s.x - cam)
      : Math.round(s.x * 0.86) - Math.round(cam * 0.86 - w * 0.07);
    return {
      ...size,
      id: s.id,
      center,
      left: center - Math.floor(size.width / 2),
    };
  });
  c.save();
  const nightlife = spots.find((s) => s.id === "buivien");
  const twilight = nightlife ? 1 : 0;
  sky(c, w, bank, cam, ch, t, locationId);
  if (locationId === "nguyenhue" || locationId === "hoconrua") {
    for (let i=0;i<4;i++) {
      const anchor = (spots[0].x-cam)*.42+w*.48+(i-1.5)*83;
      const x=Math.round(anchor+Math.sin(t*.51+i)*5);
      const y=Math.round(bank*(.15+(i%3)*.11)+Math.sin(t*.61+i*1.8)*3);
      if(x< -22 || x>w+22) continue;
      c.strokeStyle="#846f7d80"; c.lineWidth=1; c.beginPath();
      c.moveTo(x,y+5);c.quadraticCurveTo(x-4,y+20,anchor-28,bank-12);c.stroke();
      c.fillStyle=["#e88465","#58aaa4","#f4bd6c","#9e8bb6"][i];
      c.beginPath();c.moveTo(x,y-4);c.lineTo(x+5,y);c.lineTo(x,y+6);c.lineTo(x-5,y);c.fill();
      c.fillStyle="#f2dcb4";c.fillRect(x,y-3,1,7);
      for(let j=0;j<3;j++) c.fillRect(Math.round(x+Math.sin(t*2+i+j)*(j+1)),y+7+j*3,2,1);
    }
  }
  if (twilight) {
    c.save();
    c.globalAlpha = twilight;
    // Night comes in along the route. Rooftops retain a violet rim against the cool sky.
    const night = c.createLinearGradient(0, 0, 0, bank);
    night.addColorStop(0, "#102041f9");
    night.addColorStop(0.6, "#27294ddf");
    night.addColorStop(1, "#4d3966b8");
    c.fillStyle = night;
    c.fillRect(0, 0, w, bank);
    c.fillStyle = "#e9caadb0";
    for (let i = 0; i < 17; i++)
      c.fillRect(
        (((i * 103 - Math.round(cam * 0.04)) % w) + w) % w,
        8 + ((i * 27) % Math.max(24, bank * 0.45)),
        1,
        1,
      );
    c.restore();
  }
  if (!quay && !twilight) {
    c.save();
    c.beginPath();
    c.rect(0, 0, w, base);
    c.clip();
    for (
      let i = Math.floor((cam * 0.62) / 34) - 2;
      i < (w + cam * 0.62) / 34 + 1;
      i++
    ) {
      const img = lookup("tree" + ch + "-top");
      if (img)
        c.drawImage(
          img,
          i * 34 - Math.round(cam * 0.62),
          base - 53 + (Math.abs(i * 17) % 22),
          56,
          65,
        );
    }
    c.restore();
  }
  if (locationId) {
    const main = sites[0];
    const wall = lookup("streetwall-" + locationId);
    if (wall) {
      const quietSpace =
        locationId === "dinh" ||
        locationId === "hoconrua" ||
        locationId === "nguyenhue";
      const height = Math.max(28, Math.round(available * (wallHeight[locationId] ?? 0.43)));
      const width = Math.max(
        115,
        Math.round((height * wall.width) / wall.height),
      );
      const apron =
        locationId === "caphe42" ? -Math.round(main.width * .135) : locationId === "buivien"
          ? -Math.round(main.width * 0.065)
          : quietSpace
            ? 12
            : 0;
      // Butt each side up against the landmark's parcel. The first and last
      // pixels meet the neighbouring wall on the same elevation.
      const left = Math.round(main.left - apron + 2);
      const right = Math.round(main.left + main.width + apron - 2);
      for (const [origin, dir] of [
        [left, -1],
        [right, 1],
      ]) {
        const start =
          dir < 0
            ? Math.max(0, Math.floor((origin - w) / width))
            : Math.max(0, Math.floor(-origin / width));
        for (let i = start; ; i++) {
          const x = dir < 0 ? origin - (i + 1) * width : origin + i * width;
          if (dir < 0 ? x + width < 0 : x > w) break;
          if (x + width >= 0 && x <= w) {
            const roof = frontage(locationId);
            const extension = roof ? Math.round(roof.added * height / wall.height) : 0;
            c.drawImage(roof?.image ?? wall, x, bank-height-extension, width, height+extension);
            if (locationId === "buivien") {
              for (const [u, colour] of [
                [0.206, "#ea66bc"],
                [0.746, "#6e91ff"],
              ] as const) {
                const centre = Math.round(x + width * u),
                  foot = Math.round(bank - height * 0.59),
                  roof = Math.round(bank - height * 0.83);
                if (centre < -18 || centre > w + 18) continue;
                const swing = Math.cos(t * Math.PI * 2 + u * 4);
                c.save();
                c.globalAlpha = 0.17 + 0.08 * swing;
                c.fillStyle = colour;
                c.beginPath();
                c.moveTo(centre - 8, roof);
                c.lineTo(centre + 7 + swing * 8, foot);
                c.lineTo(centre - 6 + swing * 8, foot);
                c.fill();
                c.restore();
              }
            }
          }
        }
      }
    }
  } else {
    const offset = Math.round(cam * 0.86 - w * 0.07);
    for (let i = Math.floor(offset / 88) - 1; i < (offset + w) / 88; i++) {
      const x = i * 88 - offset;
      if (sites.some((s) => x < s.left + s.width + 8 && x + 88 > s.left - 8))
        continue;
      if (quay && ch === 2) continue;
      const house = lookup("house-" + (Math.abs(i * 5 + ch) % 6));
      if (!house) continue;
      const height = Math.round(
        (111 + (Math.abs(i * 37) % 38)) * Math.min(1, available / 175),
      );
      c.drawImage(house, x, bank - height, 98, height);
    }
  }
  for (const s of sites) {
    if (s.left > w + 100 || s.left + s.width < -100) continue;
    if (s.id === "bason" || s.id === "caumong") {
      channelUnderSpan(c, s.left, s.width, s.height, bank, s.id, t);
      bridgeBanks(c, s.id, s.left, s.width, s.height, bank, w);
    }
    if (s.left > w || s.left + s.width < 0) continue;
    const emphasis = focusX === undefined ? 0 : Math.max(0, 1 - Math.abs(playerX-focusX)/68);
    if (isVenue(s.id)) {
      venueFront(
        c,
        s.id,
        s.left,
        bank,
        s.width,
        s.height,
        t,
        cam,
        playerX,
        ch,
        lightAt(s.center + cam, ch, t,showTree),
        emphasis,
      );
      continue;
    }
    if (s.id === "nhahat") theatrePlinth(c, s.left, s.width, s.height, bank);
    const exposure = lightAt(s.center + cam, ch, t,showTree);
    drawFacade(
      c,
      s.id,
      s.left,
      bank - s.height,
      s.width,
      s.height,
      ch,
      t,
      exposure,
      playerX - cam,
      s.left + cam,
      emphasis,
    );
  }
  if (quay) {
    // A firm strip of the far shore continues behind the water. Bridges
    // already have their own open channel, deck and structural abutments.
    for (const s of sites) {
      if (
        s.id === "bason" ||
        s.id === "caumong" ||
        s.left > w ||
        s.left + s.width < 0
      )
        continue;
      c.fillStyle = ch === 2 ? "#3d4359" : "#8b6c74";
      c.fillRect(s.left - 12, bank - 3, s.width + 24, 3);
      c.fillStyle = ch === 2 ? "#a49a96" : "#d4a28b";
      c.fillRect(s.left - 12, bank - 3, s.width + 24, 1);
    }
    c.save();
    c.beginPath();
    c.rect(0, bank, w, base - bank);
    c.clip();
    river(c, w, bank, cam, t, ch, locationId);
    c.restore();
    for (const s of sites) {
      if (s.id === "bason" || s.id === "caumong")
        quayFootings(c, s.id, s.left, s.width, s.height, bank);
    }
  }
  const haze = c.createLinearGradient(0, base - 110, 0, base);
  haze.addColorStop(0, ch === 2 ? "#131c4000" : "#fff0bd00");
  haze.addColorStop(
    1,
    ["#ffdda64f", "#d8888859", "#37558748", "#ffc68c42", "#a16b905a"][ch],
  );
  c.fillStyle = haze;
  c.fillRect(0, 0, w, base);
  c.fillStyle = palettes[ch][5];
  c.fillRect(0, base - 3, w, 4);
  if (quay) {
    c.save();
    c.globalAlpha = Math.min(1, waterDepth / 12);
    c.fillRect(0, base - 16, w, 2);
    for (let x = -(cam % 22); x < w; x += 22) c.fillRect(x, base - 16, 2, 16);
    c.restore();
  }
  if (!quay && !twilight) {
    for (let i = Math.floor((cam - 125) / 151); i * 151 < cam + w; i++) {
      const x = i * 151 + 32 - cam;
      if (
        sites.some(
          (s) =>
            x + 105 > s.center - s.width * 0.26 &&
            x < s.center + s.width * 0.26,
        )
      )
        continue;
      const bed = lookup("garden-" + (Math.abs(i + ch) % 3));
      if (bed) c.drawImage(bed, x, base - 11, 105, 13);
    }
  }
  street(c, w, h, cam, ground, ch, t, locationId);
  if (twilight) {
    c.save();
    c.globalAlpha = twilight * 0.67;
    c.fillStyle = "#252342";
    c.fillRect(0, base, w, h - base);
    const sign = sites.find((s) => s.id === "buivien")!;
    for (let n = 0; n < 3; n++) {
      const px = sign.left + sign.width * (0.17 + 0.3 * n),
        g = c.createRadialGradient(px, base, 2, px, base, sign.width * 0.23);
      g.addColorStop(0, ["#eb5096a1", "#8590ff80", "#ff906d80"][n]);
      g.addColorStop(1, "#aa498800");
      c.fillStyle = g;
      c.fillRect(px - sign.width * 0.23, base, sign.width * 0.46, h - base);
    }
    c.restore();
  }
  for (const s of sites) {
    if (s.left > w + 16 || s.left + s.width < -16) continue;
    if (isVenue(s.id)) {
      venuePeople(c, s.id, s.left, s.width, ground, t);
      continue;
    }
    if (!quay) forecourt(c, s.id, s.left, s.width, base, ch);
    const reach =
      7 + Math.round(Math.sin(t * 0.37 + s.center * 0.008 + cam * 0.00688) * 2);
    c.fillStyle = "#3d2b5329";
    if (!quay)
      for (let k = 0; k < reach / 2; k++)
        c.fillRect(s.left + k * 2, base + k, s.width, 1);
  }
  if (!twilight) {
    castTreeShadows(c, lookup, w, cam, ground, ch,showTree);
    streetLight(c, w, h, cam, ground, ch, t);
  }
  c.restore();
  if (mark && sites.length === 1) {
    const site = sites[0];
    mark(site.center, bank - site.height * .48, site.height);
  }
}
export function drawAir(
  c: Context,
  w: number,
  h: number,
  _ground: number,
  cam: number,
  ch: number,
  t: number,
) {
  c.fillStyle = palettes[ch][5];
  for (let i = 0; i < 5; i++) {
    const x =
      Math.floor(
        (((t * 17 + i * 13 - cam * 0.32) % (w + 135)) + w + 135) % (w + 135),
      ) - 65;
    const y = Math.round(h * 0.17 + Math.sin(i * 7 + t * 0.6) * 7 + i * 2),
      flap = Math.round(Math.sin(t * 8 + i) * 1.25);
    c.fillRect(x, y, 3, 1);
    c.fillRect(x - 2, y + flap, 2, 1);
    c.fillRect(x + 3, y + flap, 2, 1);
  }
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
  showTree?: (x: number) => boolean,
) {
  streetCanopy(c, lookup, w, cam, ground, ch, time, playerX, showTree);
}
