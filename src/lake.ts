import "./lake.css";
import { loadPainting } from "./assets";
import { portraitId } from "./selfie";
import type { LakeStep, Save } from "./save";
import { getPhoto, storePhoto } from "./save";
import { sealIcon } from "./seals";
import { musicCredit } from "./music-credit";

const albumKey = "lakeside#buoi-chieu";
const W = 1000,
  H = 400;
const cameraX = 438,
  hammockX = 735;
const steps: Record<LakeStep, [string, string, string]> = {
  arrival: [
    "Xế chiều",
    "Bọn mình hẹn nhau ở bãi cát ven hồ. Vừa qua hàng dừa đã nghe tiếng đàn lẫn trong tiếng chia bài.",
    "Ra bờ cát",
  ],
  camera: [
    "Bên tấm chiếu",
    "Máy ảnh vỏ đồng nằm cạnh bộ bài. Lại gần để nhặt.",
    "Đi tới máy ảnh",
  ],
  framing: [
    "Cả nhóm ở đây rồi",
    "Dịch khung để đứng cạnh mọi người.",
    "Chụp ảnh cả nhóm",
  ],
  hammock: [
    "Nắng vướng trên võng",
    "Ảnh đã chụp. Chiếc võng dưới hai cây dừa vừa đung đưa.",
    "Đi tới võng",
  ],
  sleep: [
    "Khép mắt một chút",
    "Có tiếng sóng vỗ vào chân cầu gỗ. Rồi tiếng chia bài cũng xa dần.",
    "Mở mắt",
  ],
  night: [
    "Bờ hồ lên đèn",
    "Trên chiếu chỉ còn mấy hạt cát. Từ cuối cầu gỗ, cậu bạn xách cần câu đi lại.",
    "Nghe bạn nói",
  ],
  certificate: [
    "Người con Sài thành",
    "Sáu người bạn, một buổi chiều và mười hai con dấu.",
    "Lật mặt sau",
  ],
  credits: [
    "Hết một vòng Sài Gòn",
    "Dành tặng những người từng ngồi lại bên nhau đến khi trời tối.",
    "Xem đoạn sau danh đề",
  ],
  complete: [
    "Mặt sau tấm ảnh",
    "Có ai đó đã viết bằng bút bi: “Bữa sau mình lại ra đây nghen.”",
    "Trở về phố",
  ],
};
// Bảng màu đêm giữ lại vùng sáng ấm quanh chiếc đèn trong lều.
function moonlitCamp(source: HTMLImageElement) {
  const layer = document.createElement("canvas");
  layer.width = W;
  layer.height = H;
  const g = layer.getContext("2d")!;
  g.drawImage(source, 0, 0, W, H);
  const pixels = g.getImageData(0, 0, W, H),
    data = pixels.data;
  const ramp = [
    [8, 16, 29],
    [19, 36, 55],
    [34, 53, 79],
    [51, 69, 100],
    [70, 86, 125],
    [93, 116, 153],
  ];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = 4 * (y * W + x),
        v = Math.min(
          4.999,
          (5 * (0.28 * data[i] + 0.59 * data[i + 1] + 0.13 * data[i + 2])) /
            255,
        );
      const j = Math.floor(v),
        mix = v - j;
      const lamp =
        Math.max(0, 1 - Math.hypot((x - 131) / 61, (y - 287) / 53)) ** 2 * 0.92;
      for (let c = 0; c < 3; c++) {
        const cool = ramp[j][c] + (ramp[j + 1][c] - ramp[j][c]) * mix;
        data[i + c] = cool + (data[i + c] - cool) * lamp;
      }
    }
  g.putImageData(pixels, 0, 0);
  return layer;
}
export function openLake(
  host: HTMLElement,
  save: Save,
  callbacks: {
    persist: () => void;
    leave: () => void;
    hum: () => void;
    chime: () => void;
  },
) {
  const root = document.createElement("section");
  root.className = "lake-stage";
  host.replaceChildren(root);
  root.innerHTML =
    '<canvas class="lake-canvas" aria-label="Bãi cát ven hồ, chạm để đi"></canvas><div class="lake-chapter">CHƯƠNG 06 · BỜ HỒ</div><button class="lake-back">Bản đồ</button><section class="lake-caption" aria-live="polite"><small></small><h2></h2><p></p><div class="lake-extra"></div><button class="lake-action"></button></section>';
  const canvas = root.querySelector("canvas")!,
    ctx = canvas.getContext("2d", { alpha: false })!;
  const box = root.querySelector<HTMLElement>(".lake-caption")!,
    extra = box.querySelector<HTMLElement>(".lake-extra")!;
  const action = box.querySelector<HTMLButtonElement>("button")!;
  const life = new AbortController(),
    opt = { signal: life.signal };
  root.querySelector<HTMLButtonElement>(".lake-back")!.onclick =
    callbacks.leave;
  let step = save.lakeStep,
    quiet = false,
    pos =
      step === "camera"
        ? 230
        : step === "hammock"
          ? cameraX
          : step === "arrival"
            ? 155
            : hammockX,
    dest = pos;
  let facing = 1,
    walking = false,
    t = 0,
    last = 0,
    frame = 0,
    cam = 0,
    viewW = W,
    active = true,
    ready = false,
    busy = false,
    since = 0;
  let faceShift = 0,
    night =
      step === "night" || ["certificate", "credits", "complete"].includes(step)
        ? 1
        : 0,
    lastHum = -10;
  let nightCamp: HTMLCanvasElement | undefined,
    nightFriends: HTMLCanvasElement | undefined,
    nightHero: HTMLCanvasElement | undefined;
  let nightSince = step === "night" ? 0 : -3;
  let keptPhoto: HTMLImageElement | HTMLCanvasElement | undefined;
  if (save.photos.includes(albumKey))
    void getPhoto(albumKey)
      .then(async (blob) => {
        if (!blob || !active) return;
        const image = new Image(),
          url = URL.createObjectURL(blob);
        try {
          image.src = url;
          await image.decode();
          if (active && !keptPhoto) keptPhoto = image;
        } finally {
          URL.revokeObjectURL(url);
        }
      })
      .catch(() => {});
  const pictures: Record<string, HTMLImageElement> = {},
    pressed = new Set<string>();
  function textUI() {
    root.dataset.step = step;
    const [title, body, label] = steps[step];
    box.querySelector("small")!.textContent =
      step === "certificate"
        ? "GIẤY CHỨNG NHẬN"
        : step === "credits"
          ? "DANH ĐỀ"
          : step === "complete"
            ? "SAU DANH ĐỀ"
            : step === "framing"
              ? "ỐNG KÍNH VỎ ĐỒNG"
              : "KÝ ỨC BÊN HỒ";
    box.querySelector("h2")!.textContent = quiet ? "Cậu bạn câu cá" : title;
    box.querySelector("p")!.textContent = quiet
      ? "“Về thôi. Ngày hôm nay rất vui đó.”"
      : step === "certificate"
        ? save.hero +
          " đã đóng đủ 12 dấu phố và giữ lại buổi chiều này trong album."
        : body;
    action.textContent = quiet ? "Cùng về" : label;
    action.disabled = !ready;
    extra.replaceChildren();
    if (step === "framing") {
      const l = document.createElement("label");
      l.textContent = "Căn góc ";
      const slider = document.createElement("input");
      slider.type = "range";
      slider.min = "-45";
      slider.max = "45";
      slider.value = String(faceShift);
      slider.oninput = () => (faceShift = +slider.value);
      l.append(slider);
      extra.append(l);
    }
    if (step === "certificate") {
      const strip = document.createElement("div");
      strip.className = "lake-seals";
      for (let chapter = 0; chapter < 6; chapter++)
        strip.append(sealIcon(chapter));
      extra.append(strip);
    }
    if (step === "credits") extra.append(musicCredit());
  }
  function change(next: LakeStep) {
    if (next === "night") nightSince = t;
    step = next;
    save.lakeStep = next;
    since = t;
    dest = pos;
    quiet = false;
    if (next === "certificate") {
      save.finished = true;
      callbacks.chime();
    }
    callbacks.persist();
    textUI();
    action.focus({ preventScroll: true });
  }
  function photoFrame(
    g: CanvasRenderingContext2D,
    w: number,
    h: number,
    moving: boolean,
  ) {
    g.imageSmoothingEnabled = false;
    g.drawImage(pictures.group, 0, 0, w, h);
    const size = h * 0.86,
      x = w * 0.105 + faceShift * (w / 700);
    g.drawImage(
      pictures.face,
      x - size * 0.45,
      h - size + (moving && save.motion ? Math.sin(t * 1.65) * 1.3 : 0),
      size,
      size,
    );
  }
  async function capture() {
    if (busy || !ready) return;
    busy = true;
    action.disabled = true;
    const image = document.createElement("canvas");
    image.width = 900;
    image.height = 600;
    photoFrame(image.getContext("2d")!, 900, 600, false);
    const blob = await new Promise<Blob | null>((done) =>
      image.toBlob(done, "image/jpeg", 0.94),
    );
    if (!active) return;
    try {
      if (!blob) throw Error();
      keptPhoto = image;
      await storePhoto(albumKey, blob);
      if (!active) return;
      if (!save.photos.includes(albumKey)) save.photos.push(albumKey);
      callbacks.chime();
      root.animate([{ opacity: 0.45 }, { opacity: 1 }], 260);
      change("hammock");
    } catch {
      if (active && blob) {
        const url = URL.createObjectURL(blob),
          link = document.createElement("a");
        link.href = url;
        link.download = "bua-ay-ben-ho.jpg";
        link.textContent = "Tải ảnh và đi tới võng";
        link.className = "download";
        link.onclick = () => {
          setTimeout(() => URL.revokeObjectURL(url), 3000);
          change("hammock");
        };
        extra.replaceChildren(
          document.createTextNode("Bộ nhớ ảnh bị hạn chế. "),
          link,
        );
        life.signal.addEventListener("abort", () => URL.revokeObjectURL(url), {
          once: true,
        });
      }
    } finally {
      busy = false;
      if (active) action.disabled = false;
    }
  }
  function advance() {
    if (!ready || busy) return;
    switch (step) {
      case "arrival":
        change("camera");
        break;
      case "camera":
        dest = cameraX;
        break;
      case "framing":
        void capture();
        break;
      case "hammock":
        dest = hammockX;
        break;
      case "sleep":
        change("night");
        break;
      case "night":
        if (quiet) change("certificate");
        else {
          quiet = true;
          textUI();
        }
        break;
      case "certificate":
        change("credits");
        break;
      case "credits":
        change("complete");
        break;
      case "complete":
        callbacks.leave();
        break;
    }
  }
  action.onclick = advance;
  function navigable() {
    return step === "camera" || step === "hammock";
  }
  canvas.onpointerdown = (e) => {
    if (!navigable()) return;
    const b = canvas.getBoundingClientRect();
    dest = Math.max(
      50,
      Math.min(955, cam + ((e.clientX - b.left) * viewW) / b.width),
    );
  };
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        !navigable() ||
        !["ArrowRight", "ArrowLeft", "KeyD", "KeyA"].includes(e.code)
      )
        return;
      e.preventDefault();
      pressed.add(e.code);
    },
    opt,
  );
  window.addEventListener("keyup", (e) => pressed.delete(e.code), opt);
  window.addEventListener("blur", () => pressed.clear(), opt);
  function friend(
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    x: number,
    y: number,
    w: number,
    h: number,
  ) {
    ctx.drawImage(
      night > 0.52 && nightFriends ? nightFriends : pictures.friends,
      sx,
      sy,
      sw,
      sh,
      Math.round(x),
      Math.round(y),
      Math.round(w),
      Math.round(h),
    );
  }
  function draw(now: number) {
    if (!active) return;
    const dt = Math.min(0.06, (now - (last || now)) / 1000);
    last = now;
    if (!document.hidden) t += dt;
    const anim = save.motion ? t : 0;
    const aspect = root.clientWidth / Math.max(1, root.clientHeight);
    viewW = Math.min(W, Math.max(170, Math.round(H * aspect)));
    const visibleH = Math.min(H, Math.round(viewW / aspect));
    if (canvas.width !== viewW || canvas.height !== visibleH) {
      canvas.width = viewW;
      canvas.height = visibleH;
    }
    if (ready) {
      if (navigable()) {
        const dir =
          Number(pressed.has("ArrowRight") || pressed.has("KeyD")) -
          Number(pressed.has("ArrowLeft") || pressed.has("KeyA"));
        if (dir) dest = Math.max(50, Math.min(955, pos + dir * 30));
        const dx = dest - pos;
        walking = Math.abs(dx) > 1;
        if (walking) {
          facing = Math.sign(dx);
          pos += facing * Math.min(Math.abs(dx), dt * 150);
        }
        if (step === "camera" && Math.abs(pos - cameraX) < 13) {
          callbacks.chime();
          change("framing");
        }
        if (step === "hammock" && Math.abs(pos - hammockX) < 15)
          change("sleep");
      } else walking = false;
      const focal = step === "arrival" ? 390 : step === "night" ? 785 : pos;
      cam = Math.max(0, Math.min(W - viewW, focal - viewW * 0.49));
      ctx.imageSmoothingEnabled = false;
      ctx.save();
      ctx.translate(-Math.round(cam), -(H - visibleH) * 0.72);
      const afterSleep = [
        "night",
        "certificate",
        "credits",
        "complete",
      ].includes(step);
      night += ((afterSleep ? 1 : 0) - night) * Math.min(1, dt * 1.6);
      ctx.drawImage(pictures.camp, 0, 0, W, H);
      if (night > 0.001 && nightCamp) {
        ctx.globalAlpha = night;
        ctx.drawImage(nightCamp, 0, 0, W, H);
        ctx.fillStyle = "#dce0c8";
        ctx.beginPath();
        ctx.arc(523, 80, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#bbc9c0";
        ctx.fillRect(520, 78, 3, 3);
        ctx.fillRect(525, 82, 2, 2);
        for (let i = 0; i < 15; i++) {
          const spread = 2 + i * 0.85,
            xx = 523 + Math.sin(i * 2.73 + anim * 0.7) * spread;
          ctx.fillStyle = i % 3 ? "#6d879f" : "#a5b5be";
          ctx.fillRect(xx - spread * 0.5, 229 + i * 2, spread, 1);
        }
        ctx.globalAlpha = 1;
      }
      // The sunset reflection breaks across little moving strips of lake water.
      ctx.save();
      ctx.beginPath();
      ctx.rect(267, 231, 351, 57);
      ctx.clip();
      for (let i = 0; i < 14; i++) {
        const x = 295 + ((i * 71) % 268) + Math.sin(anim * 0.48 + i) * 8,
          y = 236 + ((i * 13) % 45);
        ctx.fillStyle =
          "rgba(255,220,145," + (0.15 + 0.12 * Math.sin(anim * 1.3 + i)) + ")";
        ctx.fillRect(x, y, 5 + (i % 13), 1);
      }
      ctx.restore();
      if (!afterSleep) {
        const sway = Math.sin(anim * 1.28) * 2;
        friend(0, 0, 360, 457, 211 + sway, 201 + Math.abs(sway) * 0.3, 59, 82);
        const lean = Math.round(Math.sin(anim * 2.1));
        friend(370, 33, 503, 382, 340, 271 - lean, 111, 83 + lean);
        friend(872, 35, 476, 377, 440, 271 + lean, 105, 83 - lean);
        if (save.motion) {
          for (let i = 0; i < 3; i++) {
            const x = ((anim * 11 + i * 22) % 1100) - 50,
              y = 125 + Math.sin(anim * 0.4 + i) * 4 + i * 3;
            ctx.fillStyle = "#695362";
            ctx.fillRect(x, y, 2, 1);
            ctx.fillRect(x - 2, y - Math.round(Math.sin(anim * 4 + i)), 2, 1);
          }
        }
        if (save.motion) {
          ctx.font = "14px serif";
          ctx.fillStyle = "#ffdf96";
          ctx.fillText("♪", 258 + Math.sin(t) * 4, 229 - ((t * 9) % 19));
          const hand = (Math.sin(t * 1.8) + 1) / 2;
          ctx.fillStyle = "#ffefbd";
          ctx.fillRect(
            420 + hand * 24,
            328 - Math.sin(hand * Math.PI) * 7,
            6,
            4,
          );
        }
        if (t - lastHum > 8 && Math.abs(pos - 230) < 120 && save.sound) {
          callbacks.hum();
          lastHum = t;
        }
      }
      const fishX = afterSleep
        ? 876 - Math.min(1, (t - nightSince) / 2.3) * 91
        : 890;
      if (afterSleep) {
        const gait = Math.min(1, (t - nightSince) / 2.3),
          stride = gait < 1 ? Math.sin(gait * 28) * 1.8 : 0;
        friend(470, 459, 375, 436, fishX, 266 + stride, 61, 82);
        ctx.strokeStyle = "#604a41";
        ctx.beginPath();
        ctx.moveTo(fishX + 24, 310);
        ctx.lineTo(fishX - 24, 272);
        ctx.stroke();
      } else friend(0, 472, 445, 416, fishX, 226, 75, 69);
      if (step === "sleep") {
        ctx.save();
        ctx.translate(733, 273);
        ctx.rotate(-1.13);
        ctx.drawImage(
          night > 0.52 && nightHero ? nightHero : pictures.hero,
          0,
          save.outfit ? 96 : 0,
          96,
          95,
          -21,
          -35,
          45,
          45,
        );
        ctx.restore();
      }
      if (
        (!afterSleep && step !== "sleep" && step !== "framing") ||
        step === "night"
      ) {
        ctx.save();
        ctx.translate(Math.round(pos), 353);
        ctx.scale(facing, 1);
        ctx.fillStyle = "#4e364962";
        ctx.beginPath();
        ctx.ellipse(-2, -1, 20, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        const cell = walking ? 1 + (Math.floor(t * 9) % 4) : 0,
          b = save.motion && !walking ? Math.sin(t * 1.4) * 0.7 : 0;
        ctx.drawImage(
          night > 0.52 && nightHero ? nightHero : pictures.hero,
          cell * 96,
          save.outfit ? 96 : 0,
          96,
          95,
          -48,
          -96 + b,
          96,
          96 - b,
        );
        ctx.restore();
      }
      if (step === "camera") {
        const y = 338 + Math.round(Math.sin(anim * 2) * 2);
        const x = cameraX;
        ctx.shadowColor = "#ffcb4a";
        ctx.shadowBlur = 6;
        ctx.fillStyle = "#482f32";
        ctx.fillRect(x - 12, y - 3, 24, 14);
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ffd47a";
        ctx.fillRect(x - 11, y - 2, 22, 3);
        ctx.fillRect(x - 7, y - 5, 7, 3);
        ctx.fillStyle = "#c89146";
        ctx.fillRect(x - 11, y + 1, 22, 8);
        ctx.fillStyle = "#473938";
        ctx.fillRect(x - 2, y, 8, 8);
        ctx.fillStyle = "#fbe9a6";
        ctx.fillRect(x - 1, y + 1, 6, 6);
        ctx.fillStyle = "#28464e";
        ctx.fillRect(x, y + 2, 4, 4);
        ctx.fillStyle = "#fff3c1";
        ctx.fillRect(x, y + 2, 2, 2);
        ctx.fillRect(x + 7, y, 3, 2);
        for (let i = 0; i < 3; i++) {
          const phase = (anim * 0.65 + i / 3) % 1,
            xx = x + Math.cos(i * 2.3) * (13 + phase * 5),
            yy = y - 2 + Math.sin(i * 2.3) * (9 + phase * 4) - phase * 4;
          ctx.globalAlpha = Math.sin(phase * Math.PI);
          ctx.fillStyle = "#ffdf80";
          ctx.fillRect(xx - 2, yy, 5, 1);
          ctx.fillRect(xx, yy - 2, 1, 5);
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#1c493d";
        ctx.fillRect(x - 5, y - 23, 11, 15);
        ctx.fillStyle = "#b4f29b";
        ctx.fillRect(x - 1, y - 21, 3, 7);
        ctx.fillRect(x - 1, y - 12, 3, 2);
      }
      if (step === "hammock") {
        ctx.fillStyle = "#ffe4a2";
        ctx.font = "bold 16px monospace";
        ctx.fillText("↓", 728, 235 + Math.sin(anim * 2) * 2);
      }
      if (night > 0.001) {
        ctx.fillStyle = "rgba(19,27,74," + night * 0.13 + ")";
        ctx.fillRect(0, 0, W, H);
        for (let i = 0; i < 45; i++) {
          ctx.fillStyle =
            "rgba(255,232,173," +
            night * (0.45 + 0.32 * Math.cos(anim + i)) +
            ")";
          ctx.fillRect(
            280 + ((i * 47) % 480),
            8 + ((i * 29) % 104),
            i % 5 === 0 ? 2 : 1,
            1,
          );
        }
        ctx.fillStyle = "rgba(255,233,179," + night * 0.8 + ")";
        ctx.fillRect(947, 206, 4, 3);
        for (let i = 0; i < 12; i++) {
          ctx.fillStyle =
            "rgba(255,218,127," +
            night * (0.42 + 0.36 * Math.sin(anim * 1.5 + i)) +
            ")";
          ctx.fillRect(
            105 + i * 67 + Math.sin(anim + i) * 3,
            286 + Math.cos(anim * 0.8 + i) * 11,
            2,
            2,
          );
        }
      }
      if (step === "certificate" && save.motion)
        for (let i = 0; i < 54; i++) {
          ctx.fillStyle = ["#ffcb67", "#ffa291", "#94d9c4"][i % 3];
          ctx.fillRect(
            cam + ((i * 71) % viewW),
            ((t - since) * 35 + i * 23) % H,
            3,
            4,
          );
        }
      ctx.restore();
      if (step === "framing" || step === "complete") {
        const pw = Math.min(
            viewW * 0.94,
            visibleH * (aspect < 1 ? 0.6 : 0.69) * 1.5,
          ),
          ph = pw / 1.5,
          left = (viewW - pw) / 2,
          top = aspect < 1 ? visibleH * 0.17 : 8;
        ctx.fillStyle = "#10242aa8";
        ctx.fillRect(0, 0, viewW, visibleH);
        ctx.save();
        ctx.translate(left, top);
        ctx.fillStyle = "#ffe8b7";
        ctx.fillRect(-3, -3, pw + 6, ph + 7);
        ctx.beginPath();
        ctx.rect(0, 0, pw, ph);
        ctx.clip();
        if (step === "complete" && keptPhoto)
          ctx.drawImage(keptPhoto, 0, 0, pw, ph);
        else photoFrame(ctx, pw, ph, step === "framing");
        ctx.restore();
      }
    }
    frame = requestAnimationFrame(draw);
  }
  function moonlitActor(source: HTMLImageElement) {
    const c = document.createElement("canvas");
    c.width = source.width;
    c.height = source.height;
    const g = c.getContext("2d")!;
    g.drawImage(source, 0, 0);
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = "rgba(28,43,78,.49)";
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }
  function fetchArt() {
    const ids = {
      camp: "lake-camp",
      friends: "lake-friends",
      group: "lake-selfie",
      hero: save.hero === "Trang" ? "actors-trang" : "actors-dung",
      face: portraitId(save.hero),
    };
    void Promise.all(
      Object.entries(ids).map(async ([k, id]) => {
        pictures[k] = await loadPainting(id);
      }),
    )
      .then(() => {
        if (active) {
          nightCamp = moonlitCamp(pictures.camp);
          nightFriends = moonlitActor(pictures.friends);
          nightHero = moonlitActor(pictures.hero);
          ready = true;
          textUI();
          action.onclick = advance;
        }
      })
      .catch(() => {
        if (active) {
          box.querySelector("p")!.textContent = "Chưa tải được cảnh bờ hồ.";
          action.disabled = false;
          action.textContent = "Tải lại cảnh";
          action.onclick = fetchArt;
        }
      });
  }
  textUI();
  fetchArt();
  frame = requestAnimationFrame(draw);
  return () => {
    active = false;
    cancelAnimationFrame(frame);
    life.abort();
    root.remove();
  };
}
