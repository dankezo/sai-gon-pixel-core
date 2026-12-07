import { drawScene, loadScene, lightAt, loadPainting } from "./art";
import type { Hero, Spot } from "./world";

export function framingArrows(
  canvas: HTMLCanvasElement,
  shift: (amount: number) => void,
) {
  const frame = document.createElement("div");
  frame.className = "camera-frame";
  canvas.before(frame);
  frame.append(canvas);
  for (const sign of [-1, 1]) {
    const arrow = document.createElement("button");
    arrow.type = "button";
    arrow.className = "camera-arrow";
    arrow.textContent = "";
    arrow.dataset.side = sign < 0 ? "left" : "right";
    arrow.setAttribute(
      "aria-label",
      sign < 0 ? "Căn sang trái" : "Căn sang phải",
    );
    arrow.onclick = () => shift(sign * 0.25);
    frame.append(arrow);
  }
  const veil = document.createElement("div");
  veil.className = "camera-progress";
  veil.setAttribute("role", "status");
  veil.hidden = true;
  frame.append(veil);
  return (message: string) => {
    veil.textContent = message;
    veil.hidden = !message;
    frame.setAttribute("aria-busy", String(Boolean(message)));
  };
}
export function showPrint(
  host: HTMLElement,
  source: HTMLCanvasElement,
  target?: HTMLElement | null,
  motion = true,
) {
  host.querySelector(".fresh-print")?.remove();
  const photo = document.createElement("figure");
  photo.className = "fresh-print";
  const copy = document.createElement("canvas");
  copy.width = source.width;
  copy.height = source.height;
  copy.getContext("2d")?.drawImage(source, 0, 0);
  const caption = document.createElement("figcaption");
  caption.setAttribute("role","status");
  caption.textContent = "Đang in ảnh…";
  photo.classList.add("printing");
  photo.append(copy, caption);
  host.append(photo);
  const dismiss = document.createElement("button");
  dismiss.type = "button";
  dismiss.setAttribute("aria-label", "Cất ảnh");
  dismiss.textContent = "Cất ảnh";
  let filing = false;
  const file = () => {
    if (filing || !photo.isConnected) return;
    filing = true;
    const dest =
      target ??
      host.querySelector<HTMLElement>(
        "#camera:not([hidden]),.lake-camera,.sg-intro-task-button button",
      );
    if (
      !dest ||
      !dest.offsetWidth ||
      !motion ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      photo.remove();
      return;
    }
    for (const reveal of photo.getAnimations()) reveal.finish();
    const a = photo.getBoundingClientRect(),
      b = dest.getBoundingClientRect();
    const dx = b.left + b.width / 2 - a.left - a.width / 2,
      dy = b.top + b.height / 2 - a.top - a.height / 2;
    const flight = photo.animate(
      [
        { transform: "translateX(-50%) rotate(-3deg) scale(1)", opacity: 1 },
        {
          transform:
            "translate(calc(-50% + " +
            dx +
            "px)," +
            dy +
            "px) rotate(0deg) scale(.055)",
          opacity: 0.88,
        },
      ],
      {
        duration: 440,
        easing: "cubic-bezier(.52,.04,.8,.47)",
        fill: "forwards",
      },
    );
    flight.onfinish = () => {
      photo.remove();
      dest.animate(
        [{ filter: "brightness(1.8)" }, { filter: "brightness(1)" }],
        240,
      );
    };
  };
  dismiss.onclick = file;
  const save = document.createElement("button");
  save.type = "button";
  save.textContent = "Lưu ảnh";
  save.onclick = () => copy.toBlob(blob => {
    if (!blob) return;
    const link = document.createElement("a"), url = URL.createObjectURL(blob);
    link.href = url; link.download = "sai-gon-pixel.png"; link.click();
    setTimeout(() => URL.revokeObjectURL(url),3000);
  },"image/png");
  const controls = document.createElement("div");
  controls.className = "print-actions"; controls.hidden = true;
  controls.append(save,dismiss); photo.append(controls);
  setTimeout(() => {
    photo.classList.remove("printing"); caption.textContent = "Ảnh vừa chụp"; controls.hidden = false;
  }, motion && !matchMedia("(prefers-reduced-motion: reduce)").matches ? 520 : 0);
}
export function shutterFlash(parent: HTMLElement, motion: boolean) {
  const flash = document.createElement("div");
  flash.className = "shutter-flash";
  flash.setAttribute("aria-hidden", "true");
  if (!motion) flash.classList.add("still");
  parent.append(flash);
  setTimeout(() => flash.remove(), 230);
}

type Eye = [number, number, number, number, number];
// Eye sockets are measured on the 256px portrait masters, including the tilt of the head.
const eyes: Record<Hero, Eye[]> = {
  Trang: [
    [122, 76, 10, 4, -0.19],
    [155, 67, 8.8, 3.9, -0.37],
  ],
  Dũng: [
    [114, 63, 9, 3.3, -0.09],
    [147, 60, 9, 3.1, -0.1],
  ],
};
export const portraitId = (hero: Hero) =>
  "portrait-" + (hero === "Trang" ? "trang" : "dung");

export const poses = ["Tự nhiên", "Vẫy tay", "Thả tim"] as const;
const suffixes = ["", "-wave", "-heart"] as const;
export const poseId = (hero: Hero, index: number) => portraitId(hero) + suffixes[index];
export const loadFaces = (hero: Hero) => Promise.all(poses.map((_, i) => loadPainting(poseId(hero, i))));
const gestureEyes: Record<Hero, Eye[][]> = {
  Dũng: [[[110,57,7,2.8,-.08],[139,54,7,2.8,-.08]], [[115,58,7,2.8,-.08],[143,55,7,2.8,-.08]]],
  Trang: [[[118,69,7,3,-.18],[147,60,6,3,-.3]], [[120,73,7,3,-.18],[150,64,6,3,-.3]]],
};
export function poseButton(change: (pose: number) => void) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "pose-choice";
  let index = 0;
  const label = () => {
    button.textContent = "Đổi dáng";
    button.title = poses[index];
    button.setAttribute("aria-label", "Đổi dáng chụp, hiện tại " + poses[index]);
  };
  label();
  button.onclick = () => { index = (index + 1) % poses.length; change(index); label(); };
  return button;
}

function eyelid(g: CanvasRenderingContext2D, eye: Eye, closure: number) {
  const [x, y, rx, ry, angle] = eye;
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  const edge = -ry + ry * 1.72 * closure;
  const skin = g.createLinearGradient(0, -ry * 1.6, 0, ry);
  skin.addColorStop(0, "#b66845");
  skin.addColorStop(0.6, "#e5a16e");
  skin.addColorStop(1, "#f0b27f");
  g.fillStyle = skin;
  g.beginPath();
  g.moveTo(-rx, 1);
  g.bezierCurveTo(-rx * 0.75, -ry * 1.9, rx * 0.55, -ry * 1.85, rx, 0.1);
  g.quadraticCurveTo(0, edge * 1.85, -rx, 1);
  g.fill();
  g.strokeStyle = "#623620";
  g.lineWidth = 1.15;
  g.beginPath();
  g.moveTo(-rx, 1);
  g.quadraticCurveTo(0, edge * 1.85, rx, 0.1);
  g.stroke();
  g.restore();
}

export async function viewfinder(
  output: HTMLCanvasElement,
  hero: Hero,
  site: Spot,
  chapter: number,
  worldX: number,
  motion: boolean,
) {
  const [, faces] = await Promise.all([
    loadScene(site.id),
    loadFaces(hero),
  ]);
  const portraits = faces.map((face, pose) => [0, 0.5, 1].map((closed) => {
    const c = document.createElement("canvas");
    c.width = face.width;
    c.height = face.height;
    const g = c.getContext("2d")!;
    g.drawImage(face, 0, 0);
    if (closed) for (const eye of (pose ? gestureEyes[hero][pose - 1] : eyes[hero])) eyelid(g, eye, closed);
    const shade = 1 - lightAt(worldX, chapter);
    g.globalCompositeOperation = "source-atop";
    g.fillStyle =
      chapter === 2
        ? "rgba(66,96,161,.34)"
        : "rgba(67,80,109," + (0.04 + shade * 0.23) + ")";
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }));
  let personal: HTMLCanvasElement | null = null;
  let pose = 0;
  let pan = 0,
    tilt = 0,
    side = -1,
    size = 1;
  const g = output.getContext("2d")!;
  const stops = [site],
    start = performance.now();
  let nextBlink = 1.8 + Math.random() * 1.8,
    blinkStart = -2;
  const scenery = document.createElement("canvas");
  let lastComposition = "", lastPaint = -100;
  function draw(now: number) {
    lastPaint = now;
    const tall = window.innerHeight > window.innerWidth;
    const w = tall ? 336 : 600,
      h = tall ? 432 : 352;
    if (output.width !== w) {
      output.width = w;
      output.height = h;
    }
    const t = motion ? (now - start) / 1000 : 0;
    if (t >= nextBlink) {
      blinkStart = t;
      nextBlink = t + 2.6 + Math.random() * 3.1;
    }
    const age = t - blinkStart;
    const frame = age < 0.045 ? 1 : age < 0.115 ? 2 : age < 0.175 ? 1 : 0;
    const breath = Math.sin(t * 1.65) + 0.22 * Math.sin(t * 3.3 - 0.8);
    g.imageSmoothingEnabled = false;
    const composition = [w,h,pan,tilt,side].join("/");
    if (composition !== lastComposition) {
      scenery.width = w;
      scenery.height = h;
      const bg = scenery.getContext("2d")!;
      bg.imageSmoothingEnabled = false;
      const border = 24;
      bg.translate(-border, -border + tilt * 14);
      drawScene(bg, w + border * 2, h + border * 2,
        site.x - (w + border * 2) * (side < 0 ? .63 : .37) + pan * 12,
        h * .9, chapter, 0, stops);
      lastComposition = composition;
    }
    g.drawImage(scenery, 0, 0);
    const height = Math.round(
      Math.min(h * (tall ? 0.49 : 0.72), w * (tall ? 0.69 : 0.44)) * size,
    );
    const face = personal ?? faces[pose];
    const width = Math.min(Math.round((height * face.width) / face.height),personal ? w*.48 : w);
    const drawHeight = Math.round(width * face.height / face.width);
    // The painted forearm exits at the left edge of the portrait master.
    const travel = w * 0.065,
      bleed = travel + 3;
    const y = h - height + 4 + (tilt + 1) * h * 0.024;
    g.save();
    const inset = personal ? w*.045 : -bleed;
    g.translate((side < 0 ? inset : w - inset) + pan * travel, 0);
    if (side > 0) g.scale(-1, 1);
    g.drawImage(
      personal ?? portraits[pose][frame],
      0,
      Math.round(y + height - drawHeight - breath),
      width,
      drawHeight + Math.round(breath),
    );
    g.restore();
  }
  const clamp = (n: number) => Math.max(-1, Math.min(1, n));
  const move = (x: number, y: number) => {
    pan = clamp(pan + x);
    tilt = clamp(tilt + y);
    draw(performance.now());
  };
  let pointer: { id: number; x: number; y: number } | undefined;
  output.onpointerdown = (e) => {
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
    output.setPointerCapture(e.pointerId);
  };
  output.onpointermove = (e) => {
    if (!pointer || e.pointerId !== pointer.id) return;
    move(
      ((e.clientX - pointer.x) * 3) / output.clientWidth,
      ((e.clientY - pointer.y) * 3) / output.clientHeight,
    );
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  };
  output.onpointerup = output.onpointercancel = () => {
    pointer = undefined;
  };
  const host = output.closest("dialog");
  const onDirection = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement) return;
    const offsets: Record<string, [number, number]> = {
      ArrowLeft: [-0.25, 0],
      ArrowRight: [0.25, 0],
      ArrowUp: [0, -0.15],
      ArrowDown: [0, 0.15],
    };
    if (offsets[e.key]) {
      e.preventDefault();
      e.stopPropagation();
      move(...offsets[e.key]);
    }
  };
  host?.addEventListener("keydown", onDirection, true);
  const detach = () => host?.removeEventListener("keydown", onDirection, true);
  host?.addEventListener("close", detach, { once: true });
  draw(performance.now());
  function animate(now: number) {
    if (!output.isConnected || !host?.open) { detach(); return; }
    if (motion && !document.hidden && now-lastPaint >= 32) draw(now);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
  return {
    setPersonal(value: HTMLCanvasElement | null) { personal = value; draw(performance.now()); },
    setPose(index: number) { pose = index; draw(performance.now()); },
    shift: (amount: number) => move(amount, 0),
    flip() {
      side *= -1;
      draw(performance.now());
    },
    zoom(value: number) {
      size = value;
      draw(performance.now());
    },
    framed() {
      return Math.abs(pan) > 0.18 && size <= 1.06;
    },
  };
}
