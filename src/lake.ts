import { fishingLine } from "./fishing-line";
import { bindHudFold } from "./hud-fold";
import { personalPortrait } from "./personal-portrait";
import { brandPhoto } from "./photo-brand";
import { runActivity, activityOpen, jobNames } from "./activities";
import { lakeWeather } from "./lake-weather";
import "./lake.css";
import { loadPainting } from "./assets";
import { framingArrows, showPrint, portraitId, poseId, poseButton, shutterFlash } from "./selfie";
import type { LakeStep, Save } from "./save";
import { getPhoto, storePhoto } from "./save";
import { icon } from "./graphics";
import { sealIcon } from "./seals";
import { musicCredit } from "./music-credit";

const albumKey = "lakeside#buoi-chieu";
const W = 1000,
  H = 400;
const cameraX = 336,
  groupX = 451,
  hammockX = 735;
const steps: Record<LakeStep, [string, string, string]> = {
  arrival: [
    "Xế chiều",
    "Bọn mình hẹn nhau ở bãi cát ven hồ. Vừa qua hàng dừa đã nghe tiếng đàn lẫn trong tiếng chia bài.",
    "Ra bờ cát",
  ],
  welcome: [
    "Trích",
    "Tới rồi hả! Tụi này chừa cho một góc chiếu, còn bánh tráng thì… hên xui.",
    "Tiếp",
  ],
  hello: [
    "",
    "Chừa miếng nào chưa? Tui chạy từ ngoài đường vô mà nghe tiếng chia bài tới đây luôn á!",
    "Ra bờ cát",
  ],
  friends: ["Mi và Trích", "Chơi đàn với Mi và câu cá cùng Trích.", ""],
  roam: ["", "", ""],
  camera: [
    "Bên tấm chiếu",
    "Máy ảnh vỏ đồng nằm cạnh bộ bài. Lại gần để nhặt.",
    "Đi tới máy ảnh",
  ],
  group: ["Góc ảnh cả nhóm", "Đứng cạnh chiếu bài rồi bấm chụp.", "Căn ảnh cả nhóm"],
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
    "",
  ],
  night: ["Trích", "Về thôi. Ngày hôm nay rất vui đó.", "Nghe bạn nói"],
  awake: ["", "Ủa, tối rồi hả Trích? Mới nằm nghe hết có một bài mà…", "Tiếp"],
  question: ["Trích", "Bạn thấy thế nào về Sài Gòn?", ""],
  reply: ["", "", "Tiếp"],
  goodnight: [
    "Trích",
    "Haha, vậy tốt rồi. Ngủ thôi, mai còn ra sân bay…",
    "Vào lều",
  ],
  walk: ["", "", "Tới lều"],
  tent: ["", "", "Sang trang"],
  certificate: [
    "Người con Sài thành",
    "Sáu người bạn và một buổi chiều bên bờ cát.",
    "Lật mặt sau",
  ],
  credits: [
    "Âm nhạc bên hồ",
    "Dành tặng những người từng ngồi lại bên nhau đến khi trời tối.",
    "Xem đoạn sau danh đề",
  ],
  complete: [
    "Lời cảm ơn",
    "Cảm ơn bạn đã đi hết hành trình vừa rồi :) Đó chính là những tình cảm của mình dành cho Sài Gòn và những người bạn ở đây, mong một ngày có thể quay lại nơi đây! Cheers!",
    "Trở về phố",
  ],
};
// Bảng màu đêm giữ lại vùng sáng ấm quanh chiếc đèn trong lều.
function moonlitCamp(source: HTMLCanvasElement) {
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
      const moonlight = Math.max(0, 1 - Math.hypot((x - 395) / 16, (y - 175) / 15)) * Math.max(0, v - 3);
      for (let c = 0; c < 3; c++) {
        const cool = ramp[j][c] + (ramp[j + 1][c] - ramp[j][c]) * mix;
        data[i + c] = cool + (data[i + c] - cool) * lamp + moonlight * [23, 21, 12][c];
      }
    }
  g.putImageData(pixels, 0, 0);
  return layer;
}
let lighting: { day: HTMLCanvasElement; night: HTMLCanvasElement; water: ReturnType<typeof lakeWeather> } | undefined;
function shoreLighting(camp: HTMLImageElement) {
  if (!lighting) {
    const day = document.createElement("canvas");
    day.width = W; day.height = H;
    const g = day.getContext("2d")!;
    g.drawImage(camp, 0, 0, W, H);
    // Keep the mat, its woven border and the card players on the same projection.
    // Remap only the strip of sand around the mat once when the scene is loaded.
    const xs = [279,318,549,586], ys = [309,317,350,360];
    const dx = [279,330,537,586], dy = [309,319,348,360];
    for (let r=0;r<3;r++) for (let c=0;c<3;c++) {
      const sx = camp.naturalWidth/W, sy = camp.naturalHeight/H;
      g.drawImage(camp, xs[c]*sx,ys[r]*sy,(xs[c+1]-xs[c])*sx,(ys[r+1]-ys[r])*sy,
        dx[c],dy[r],dx[c+1]-dx[c],dy[r+1]-dy[r]);
    }
    const night = moonlitCamp(day);
    lighting = {day, night, water: lakeWeather(camp, night)};
  }
  return lighting;
}
export function preloadLake() {
  for (const id of ["lake-company","lake-friends","lake-lantern","lake-selfie"])
    void loadPainting(id).catch(()=>{});
  void loadPainting("lake-camp").then(camp => {
    if (lighting) return;
    const prepare = () => shoreLighting(camp);
    if ("requestIdleCallback" in window) window.requestIdleCallback(prepare,{timeout:900});
    else setTimeout(prepare,30);
  }).catch(()=>{});
}
export function openLake(
  host: HTMLElement,
  save: Save,
  callbacks: {
    firstFrame: () => void;
    previousStreet: () => void;
    loadFailed: (retry: () => void) => void;
    nightMix: (dark: boolean) => void;
    persist: () => void;
    leave: () => void;
    home: () => void;
    duskSound: () => void;
    map: () => void;
    book: () => void;
    settings: () => void;
    pause: () => void;
    photos: () => void;
    hum: () => void;
    voices: (volume: number) => void;
    activityAudio: (active: boolean) => void;
    chime: () => void;
    shutter: () => void;
  },
) {
  const root = document.createElement("section");
  root.className = "lake-stage";
  root.classList.toggle("motion-off", !save.motion);
  const bundled = (window as Window & {saigonArt?: Record<string,string>}).saigonArt;
  root.style.backgroundImage = 'url("' + (bundled?.["lake-camp"] ?? new URL("art/lake-camp.webp",document.baseURI).href) + '")';
  host.replaceChildren(root);
  root.innerHTML =
    '<canvas class="lake-canvas" aria-label="Bãi cát ven hồ, chạm để đi"></canvas><div class="lake-chapter"><span>CHƯƠNG 06 · BỜ HỒ</span></div><section class="lake-caption" aria-live="polite"><small></small><h2></h2><p></p><div class="lake-extra"></div><button class="lake-action"></button></section>';
  const canvas = root.querySelector("canvas")!,
    ctx = canvas.getContext("2d", { alpha: false })!;
  const chapter = root.querySelector<HTMLElement>(".lake-chapter")!;
  bindHudFold(chapter, chapter);
  const box = root.querySelector<HTMLElement>(".lake-caption")!,
    extra = box.querySelector<HTMLElement>(".lake-extra")!;
  const action = box.querySelector<HTMLButtonElement>("button")!;
  const life = new AbortController(),
    opt = { signal: life.signal };
  let jumpAt = -Infinity, lastChirp = -10;
  let roamNight = false,
    napUntil = 0;
  let returnEntry = ["roam", "friends", "camera", "group", "hammock"].includes(save.lakeStep);
  let entryDestination: number | undefined;
  let walkToPierAt = -Infinity,
    fishingWalk: HTMLCanvasElement | undefined;
  let nightWalk: HTMLCanvasElement | undefined;
  let step = save.lakeStep,
    pos =
      step === "camera"
        ? 230
        : step === "hammock"
          ? cameraX
          : step === "arrival"
            ? -30
            : ["welcome", "hello", "roam"].includes(step)
              ? 232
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
    presented = false,
    busy = false,
    since = 0;
  let personal: HTMLCanvasElement | null = null, developing = false;
  let groupPose = 0;
  let faceShift = 0,
    night = [
      "night",
      "awake",
      "question",
      "reply",
      "goodnight",
      "walk",
      "tent",
      "certificate",
      "credits",
      "complete",
    ].includes(step)
      ? 1
      : 0,
    lastHum = -10;
  let weather: ReturnType<typeof lakeWeather> | undefined;
  let nightCamp: HTMLCanvasElement | undefined,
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
          if (active && !keptPhoto) {keptPhoto=image;drawShot();}
        } finally {
          URL.revokeObjectURL(url);
        }
      })
      .catch(() => {});
  const pictures: Record<string, HTMLImageElement> = {},
    pressed = new Set<string>();
  const portraits = document.createElement("div");
  portraits.className = "lake-duet";
  box.prepend(portraits);
  const headshots = [
    document.createElement("canvas"),
    document.createElement("canvas"),
  ];
  for (const el of headshots) {
    el.width = 96;
    el.height = 100;
    portraits.append(el);
  }
  const toolbar = document.createElement("nav");
  toolbar.className = "lake-toolbar";
  toolbar.setAttribute("aria-label", "Dụng cụ bờ hồ");
  root.append(toolbar);
  function tool(
    label: string,
    key: string,
    image: string,
    act: () => void,
  ) {
    const b = document.createElement("button");
    b.className = "lake-tool";
    b.type = "button";
    b.replaceChildren(icon(image));
    b.title = label + " [" + key + "]";
    b.setAttribute("aria-label", label);
    b.onclick = act;
    toolbar.append(b);
    return b;
  }
  const cameraTool = tool("Máy ảnh", "C", "camera", () => {
    if (step === "group" && Math.abs(pos-groupX)<=34 && !returnEntry) change("framing");
    else if (step === "framing") void capture();
    else callbacks.photos();
  });
  cameraTool.classList.add("lake-camera");
  const bookTool = tool("Sổ dấu", "B", "mail", callbacks.book);
  tool(
    "Bản đồ",
    "M",
    "map",
    callbacks.map,
  );
  const settingsTool = tool("Cài đặt", "I", "gear", callbacks.settings);
  tool("Tạm dừng", "P", "pause", callbacks.pause);
  const touch = matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
  root.classList.toggle("touch-layout", touch);
  if (touch) {
    toolbar.classList.add("touch-tools");
    settingsTool.hidden = true;
    const counts = document.createElement("div");
    counts.className = "lake-inventory";
    cameraTool.append(String(save.film));
    bookTool.append(String(save.stamps.length));
    counts.append(cameraTool, bookTool);
    chapter.append(counts);
    const tips = document.createElement("details");
    const toggle = document.createElement("summary");
    toggle.textContent = "?";
    toggle.setAttribute("aria-label", "Hướng dẫn ở bờ hồ");
    const note = document.createElement("p");
    note.textContent = "Giữ nút trái hoặc phải để đi. Chạm vào Mi hoặc Trích để chơi. Đi hết mép trái để về phố.";
    tips.append(toggle, note);
    toolbar.prepend(tips);
    root.addEventListener("pointerdown", e => {
      if (tips.open && !tips.contains(e.target as Node)) tips.open = false;
    }, opt);
  }
  const streets = document.createElement("button");
  streets.className="lake-street-exit";
  streets.textContent="‹ Về phố";
  streets.onclick=callbacks.previousStreet;
  root.append(streets);
  const shot = document.createElement("div");
  shot.className = "lake-shot";
  shot.hidden = true;
  const sheet = document.createElement("canvas");
  sheet.width = 720;
  sheet.height = 480;
  sheet.setAttribute("aria-label", "Ảnh nhóm bên hồ");
  shot.append(sheet);
  root.append(shot);
  const albumPage = document.createElement("section");
  albumPage.className = "lake-album-page";
  root.append(albumPage);
  function shiftGroup(delta: number) {
    faceShift = Math.max(-45, Math.min(45, faceShift + delta * 48));
    drawShot();
  }
  const progressPhoto = framingArrows(sheet, shiftGroup);
  const changePose = poseButton(index => { groupPose = index; drawShot(); });
  const picker = personalPortrait(image => { personal=image; changePose.hidden=Boolean(image); drawShot(); },
    value => { developing=value; action.disabled=value || busy; progressPhoto(value ? "Đang tách nền…" : ""); }, callbacks.shutter);
  life.signal.addEventListener("abort",picker.cancel,{once:true});
  let lastShot = -100;
  function drawShot() {
    if (!ready || shot.hidden) return;
    const g = sheet.getContext("2d")!;
    g.imageSmoothingEnabled = false;
    if (step === "complete" && keptPhoto)
      g.drawImage(keptPhoto, 0, 0, 720, 480);
    else photoFrame(g, 720, 480, step === "framing");
    lastShot = t;
  }
  const timeToggle = document.createElement("button");
  timeToggle.className = "lake-time";
  const restNote = document.createElement("p");
  restNote.className = "lake-rest-note";
  restNote.setAttribute("role", "status");
  restNote.hidden = true;
  root.append(timeToggle, restNote);
  let hammockReplyUntil = 0;
  function useHammock() {
    if (
      !navigable() ||
      returnEntry ||
      Math.abs(pos - hammockX) > 40 ||
      t < napUntil
    )
      return;
    if (requiredAtLake()) {
      const remaining = [
        !save.photos.includes(albumKey) && !save.exportedLakePhoto && "chụp ảnh nhóm",
        !save.jobs.includes("guitar") && "chơi đàn",
        !save.jobs.includes("fish") && "câu cá"
      ].filter(Boolean);
      restNote.hidden = false;
      restNote.textContent = "Còn " + remaining.join(", ") + ".";
      hammockReplyUntil = t+3.2;
      return;
    }
    if (step === "hammock") {
      change("sleep");
      return;
    }
    if (step === "roam") {
      roamNight = !roamNight;
      napUntil = t + 1.0;
      dest = pos;
      textUI();
    }
  }
  timeToggle.onclick = useHammock;
  const jump = document.createElement("button");
  jump.className = "lake-jump";
  jump.textContent = "↑ Nhảy";
  root.append(jump);
  function leap() {
    if (navigable() && !returnEntry && t-jumpAt > 0.64) jumpAt = t;
  }
  jump.onclick = leap;
  const pad = document.createElement("div");
  pad.className = "lake-pad";
  const fingers = new Map<number, number>();
  let padDirection = 0;
  function releasePad() {
    if (fingers.size) dest = pos;
    fingers.clear();
    padDirection = 0;
  }
  if (touch) {
    for (const direction of [-1, 1]) {
      const key = document.createElement("button");
      key.type = "button";
      key.setAttribute("aria-label", direction < 0 ? "Đi sang trái" : "Đi sang phải");
      key.append(icon(direction < 0 ? "left" : "right"));
      key.onpointerdown = event => {
        if (!navigable() || activityOpen()) return;
        event.preventDefault();
        key.setPointerCapture(event.pointerId);
        pendingStation = entryDestination = undefined;
        fingers.set(event.pointerId, direction);
        padDirection = direction;
      };
      key.onlostpointercapture = key.onpointercancel = key.onpointerup = event => {
        if (!fingers.delete(event.pointerId)) return;
        padDirection = Array.from(fingers.values()).pop() ?? 0;
        if (!padDirection) dest = pos;
      };
      pad.append(key);
    }
    root.append(pad);
    window.addEventListener("blur", releasePad, opt);
  }
  const waypoint = document.createElement("button");
  waypoint.type = "button";
  waypoint.className = "lake-waypoint lake-station";
  root.append(waypoint);
  function waypointAt() {
    return step === "camera" ? cameraX : step === "group" ? groupX : hammockX;
  }
  waypoint.onclick = () => {
    if (step === "group" && Math.abs(pos-groupX) <= 34 && !returnEntry) {
      change("framing");
    } else if (step === "hammock" || step === "roam") {
      if (Math.abs(pos-hammockX)<=40) useHammock();
      else dest = hammockX;
    } else dest = waypointAt();
    pendingStation = undefined;
    if (returnEntry) entryDestination = dest;
  };
  function portraitsFor(heroSpeaking: boolean) {
    portraits.dataset.speaker = heroSpeaking ? "hero" : "trich";
    if (!ready) return;
    headshots.forEach((el, i) => {
      const g = el.getContext("2d")!;
      g.clearRect(0, 0, 96, 100);
      g.imageSmoothingEnabled = false;
      if (!i) {
        const img = pictures.face;
        g.drawImage(
          img,
          img.width * 0.2,
          0,
          img.width * 0.62,
          img.height * 0.77,
          0,
          1,
          96,
          101,
        );
      } else if (step === "night" || step === "question")
        g.drawImage(pictures.friends, 79, 486, 142, 155, 0, 0, 96, 102);
      else g.drawImage(pictures.friends, 568, 436, 158, 166, 0, 0, 96, 102);
    });
  }

  let pendingStation: "guitar" | "fish" | undefined;
  function trichPosition() {
    const greeting = ["arrival","welcome","hello"].includes(step);
    const progress = greeting ? 0 : Math.min(1,Math.max(0,(t-walkToPierAt)/6.2));
    const casts = progress === 1 && save.jobs.includes("fish");
    // Follow the sand in front of the mat, then head toward the dock.
    const turn = Math.max(0,(progress-.53)/.47);
    return {
      progress, casts,
      x: casts ? 913 : 280 + (852-280)*progress,
      y: casts ? 270 : 351 - 24*turn*turn*(3-2*turn),
      size: casts ? 62 : Math.round(92-10*progress)
    };
  }
  function stationApproach(id: "fish" | "guitar") {
    return id === "fish" ? trichPosition().x - 28 : 265;
  }
  const stations = (["guitar", "fish"] as const).map((id, i) => {
    const pin = document.createElement("button");
    pin.type = "button";
    pin.className = "lake-station friend-marker";
    const name = document.createElement("span");
    name.textContent = (touch ? "" : "[E] ") + (i ? "Câu cá" : "Chơi đàn");
    pin.append(name);
    pin.setAttribute("aria-label", jobNames[id]);
    root.append(pin);
    pin.onclick = () => {
      pendingStation = id;
      dest = stationApproach(id);
      if (returnEntry) entryDestination = dest;
    };
    return { id, pin };
  });
  const arrows = { left: icon("left"), right: icon("right") };
  function drawDirection() {
    if (returnEntry || step === "roam" || !navigable()) return;
    let target = waypointAt();
    let reach = step === "camera" ? 13 : step === "group" ? 34 : 40;
    if (step === "friends") {
      let nearest = Infinity;
      for (const station of stations) {
        if (save.jobs.includes(station.id)) continue;
        const x = stationApproach(station.id);
        if (Math.abs(x - pos) < nearest) {
          nearest = Math.abs(x - pos);
          target = x;
        }
      }
      if (!Number.isFinite(nearest)) return;
      reach = 36;
    }
    if (Math.abs(target - pos) <= reach) return;
    const right = target > pos;
    const jumpPhase = Math.min(1, Math.max(0, (t - jumpAt) / .64));
    const y = Math.round(262 - 144 * jumpPhase * (1 - jumpPhase));
    ctx.drawImage(right ? arrows.right : arrows.left, Math.round(pos) + (right ? 14 : -28), y, 14, 14);
  }
  const friendsDone = () => ["guitar","fish"].every(id => save.jobs.includes(id));
  const requiredAtLake = () =>
    (!save.photos.includes(albumKey) && !save.exportedLakePhoto) || !friendsDone();
  async function atStation(id: "guitar" | "fish") {
    pressed.clear();
    releasePad();
    dest = pos;
    walking = false;
    callbacks.activityAudio(true);
    await runActivity(id, {
      hero: save.hero,
      replay: save.jobs.includes(id),
      motion: save.motion,
      audio: save.sound,
      fish: save.fishCaught === 3 ? 0 : save.fishCaught,
      signal: life.signal,
      onWin: () => {
        if (!save.jobs.includes(id)) {
          save.jobs.push(id);
          callbacks.persist();
        }
      },
      onFish: (n) => {
        save.fishCaught = Math.max(save.fishCaught, n);
        callbacks.persist();
      },
    });
    if (!active) return;
    callbacks.activityAudio(false);
    pressed.clear();
    last = 0;
    if (step === "friends" && friendsDone()) change("camera");
    else textUI();
  }
  function textUI() {
    root.dataset.step = step;
    streets.hidden = touch || step === "complete";
    pad.hidden = !navigable();
    releasePad();
    restNote.hidden = true;
    hammockReplyUntil = 0;
    streets.classList.toggle("during-scene", !navigable());
    albumPage.hidden = step !== "framing" && step !== "complete";
    if (!albumPage.hidden && shot.parentElement !== albumPage)
      albumPage.append(shot, box);
    if (albumPage.hidden && box.parentElement === albumPage)
      root.append(shot, box);
    if (step === "framing" && !save.lakeFilm && !save.photos.includes(albumKey))
      save.lakeFilm = 1;
    for (const station of stations) {
      station.pin.hidden = !navigable() || roamNight || (step !== "roam" && save.jobs.includes(station.id));
      station.pin.classList.toggle("done", save.jobs.includes(station.id));
    }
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
    const spoken = [
      "welcome",
      "hello",
      "night",
      "awake",
      "question",
      "reply",
      "goodnight",
    ].includes(step);
    portraits.hidden = !spoken;
    if (spoken)
      portraitsFor(step === "reply" || step === "hello" || step === "awake");
    box.hidden = navigable() || step === "arrival" || step === "sleep";
    jump.hidden = !navigable();
    waypoint.hidden = step === "friends" || !navigable() || ((step === "hammock" || step === "roam") && requiredAtLake());
    const destination = step === "camera" ? "Đi tới máy ảnh" : step === "group" ? "Đến chiếu bài" : "Đi tới võng";
    waypoint.setAttribute("aria-label",destination);
    waypoint.classList.toggle("group-lens",step==="group");
    if (step==="group") waypoint.replaceChildren(document.createTextNode(touch ? "" : "[C] "), icon("camera"));
    else waypoint.textContent=destination;
    timeToggle.hidden = true;
    shot.hidden = step !== "framing" && step !== "complete";
    shot.classList.toggle("kept", step === "complete");
    drawShot();
    timeToggle.setAttribute(
      "aria-label",
      step === "hammock"
        ? "Ngủ võng"
        : roamNight
          ? "Xem xế chiều"
          : "Xem buổi tối",
    );
    timeToggle.textContent = roamNight ? "☀ Dậy" : "↓ Ngủ";
    timeToggle.setAttribute("aria-pressed", String(roamNight));

    box.classList.toggle("speech", spoken);
    box.classList.toggle("scene-skip", step === "walk" || step === "tent");
    if (!spoken) {
      box.style.removeProperty("left");
      box.style.removeProperty("top");
    }
    box.querySelector("h2")!.textContent =
      step === "reply" || step === "hello" || step === "awake" ? "Bạn" : title;
    box.querySelector("p")!.textContent =
      step === "reply"
        ? (save.lakeReply ?? "Quá oke!")
        : step === "certificate"
          ? "Bạn" +
            " đã giữ lại những con dấu Sài Gòn và tấm ảnh buổi chiều bên hồ."
          : body;
    action.textContent = label;
    action.hidden = step === "question";
    action.disabled = !ready;
    box.append(action);
    box.querySelector(".lake-end-actions")?.remove();
    extra.replaceChildren();
    if (step === "framing") extra.append(changePose,picker.box);
    if (step === "question") {
      for (const answer of ["Quá oke!", "Cũng được đấy chứ..."] as const) {
        const b = document.createElement("button");
        b.textContent = answer;
        b.onclick = () => {
          save.lakeReply = answer;
          change("reply");
        };
        extra.append(b);
      }
    }
    if (step === "complete") {
      const link = document.createElement("a");
      link.href = "https://dankezo.github.io/nep-giay/";
      link.textContent = "Thăm Hà Nội · Nếp Giấy ↗";
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      const repo = document.createElement("a");
      repo.href = "https://github.com/dankezo/sai-gon-pixel-core";
      repo.target = "_blank";
      repo.rel = "noopener noreferrer";
      repo.textContent = "GitHub ↗";
      const home = document.createElement("button");
      home.textContent = "Về trang chủ";
      home.onclick = callbacks.home;
      const author = document.createElement("a");
      author.href = "https://dannyphan.me/";
      author.target = "_blank";
      author.rel = "noopener noreferrer";
      author.textContent = "Tác giả ↗";
      extra.append(link, repo, author);
      const exits=document.createElement("div");
      exits.className="lake-end-actions";
      exits.append(action,home);
      box.append(exits);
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
    if (step === "hello" && (next === "friends" || next === "camera")) walkToPierAt = t;
    if (next === "welcome" || next === "hello") pos = 232;
    step = next;
    save.lakeStep = next;
    since = t;
    dest = pos;
    callbacks.voices(0);
    if (next === "certificate") {
      save.finished = true;
      callbacks.chime();
    }
    callbacks.persist();
    textUI();
    (step === "question" ? extra.querySelector("button") : action)?.focus({
      preventScroll: true,
    });
  }
  function photoFrame(
    g: CanvasRenderingContext2D,
    w: number,
    h: number,
    moving: boolean,
  ) {
    g.imageSmoothingEnabled = false;
    g.drawImage(pictures.group, 0, 0, w, h);
    const portrait = personal ?? pictures[groupPose ? "face"+groupPose : "face"];
    const size = personal ? Math.min(h*.62,w*.36*portrait.height/portrait.width) : h * 0.64,
      faceWidth = (size * portrait.width) / portrait.height,
      x = (personal ? w*.045 : -w*.043) + (faceShift * w) / 1200;
    g.drawImage(
      portrait,
      x,
      h - size + 3 + (moving && save.motion ? Math.sin(t * 1.65) * 1.3 : 0),
      faceWidth,
      size,
    );
    brandPhoto(g,w,h);
  }
  async function capture() {
    if (busy || developing || !ready || !save.lakeFilm) return;
    busy = true;
    action.disabled = true;
    callbacks.shutter();
    progressPhoto("Đang in ảnh…");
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
      save.lakeFilm = 0;
      if (!save.photos.includes(albumKey)) save.photos.push(albumKey);
      showPrint(root, image, cameraTool, save.motion);
      shutterFlash(root, save.motion);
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
          save.exportedLakePhoto=true;
          save.lakeFilm = 0;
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
      if (active) { action.disabled = false; progressPhoto(""); }
    }
  }
  function advance() {
    if (!ready || busy) return;
    switch (step) {
      case "arrival":
        change("welcome");
        break;
      case "welcome":
        change("hello");
        break;
      case "hello":
        change(friendsDone() ? "camera" : "friends");
        break;
      case "framing":
        void capture();
        break;
      case "camera":
      case "group":
      case "roam":
      case "hammock":
        return;
      case "sleep":
        return;
      case "night":
        change("awake");
        break;
      case "awake":
        change("question");
        break;
      case "question":
        break;
      case "reply":
        change("goodnight");
        break;
      case "goodnight":
        change("walk");
        break;
      case "walk":
        change("tent");
        break;
      case "tent":
        change("certificate");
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
  box.addEventListener(
    "click",
    (event) => {
      if (
        box.classList.contains("speech") &&
        !(event.target as HTMLElement).closest("button,input") &&
        step !== "question"
      )
        advance();
    },
    opt,
  );
  function navigable() {
    return ["friends","camera","group","hammock","roam"].includes(step);
  }
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) { callbacks.voices(0); releasePad(); }
      last = 0;
    },
    opt,
  );
  canvas.onpointerdown = (e) => {
    if (!navigable()) {
      if (step !== "question") advance();
      return;
    }
    pendingStation = undefined;
    const b = canvas.getBoundingClientRect();
    dest = Math.max(
      50,
      Math.min(955, cam + ((e.clientX - b.left) * viewW) / b.width),
    );
    if (returnEntry) entryDestination = dest;
  };
  window.addEventListener(
    "keydown",
    (e) => {
      if (activityOpen() || document.querySelector("dialog[open]")) return;
      if (e.code === "KeyE" && step === "framing") {
        e.preventDefault();
        if (!e.repeat) void capture();
        return;
      }
      const shortcuts: Record<string, () => void> = {
        KeyB: callbacks.book,
        KeyI: callbacks.settings,
        KeyM: callbacks.map,
        KeyP: callbacks.pause,
        KeyC: () => cameraTool.click(),
      };
      if (shortcuts[e.code] && !e.repeat) {
        e.preventDefault();
        shortcuts[e.code]();
        return;
      }
      if (step === "framing" && ["ArrowLeft", "ArrowRight"].includes(e.code)) {
        e.preventDefault();
        shiftGroup(e.code === "ArrowLeft" ? -0.25 : 0.25);
        return;
      }
      if (
        e.code === "KeyE" &&
        !e.repeat &&
        navigable() &&
        Math.abs(pos - hammockX) <= 40
      ) {
        e.preventDefault();
        useHammock();
        return;
      }
      if (step === "group" && ["KeyC","KeyE"].includes(e.code) && !returnEntry && !e.repeat && Math.abs(pos-groupX) <= 34) {
        e.preventDefault(); change("framing"); return;
      }
      if (navigable() && (e.code === "Space" || e.code === "ArrowUp") && !(e.target instanceof HTMLButtonElement && e.code === "Space" && e.target.matches(":focus-visible"))) {
        e.preventDefault(); if (!e.repeat) leap(); return;
      }
      if (e.code === "KeyE" && !e.repeat && navigable() && !roamNight) {
        const station = stations.find((v) => !v.pin.hidden && Math.abs(stationApproach(v.id) - pos) < 38);
        if (station) {
          e.preventDefault();
          void atStation(station.id);
          return;
        }
      }
      if (e.code === "KeyE" && step === "roam" && !e.repeat) {
        advance();
        return;
      }
      if (e.repeat && (e.code === "Space" || e.code === "Enter")) return;
      if (e.code === "Space" || e.code === "Enter") {
        if (
          step === "question" ||
          (e.target as HTMLElement)?.closest(
            ".lake-toolbar,.lake-inventory,.hud-fold,.lake-pad,.lake-shot,.lake-extra a,.lake-extra button,.lake-street-exit,.lake-end-actions",
          ) ||
          e.target === timeToggle ||
          (e.target as HTMLElement)?.closest(".lake-station") ||
          (e.target as HTMLElement)?.tagName === "INPUT"
        )
          return;
        e.preventDefault();
        advance();
        return;
      }
      if (
        !navigable() ||
        !["ArrowRight", "ArrowLeft", "KeyD", "KeyA"].includes(e.code)
      )
        return;
      e.preventDefault();
      pendingStation = undefined;
      pressed.add(e.code);
    },
    opt,
  );
  window.addEventListener("keyup", (e) => pressed.delete(e.code), opt);
  window.addEventListener("blur", () => pressed.clear(), opt);
  // Fixed dimensions and a shared foot anchor keep the cast on the same ground plane.
  function companion(
    row: number,
    pose: number,
    x: number,
    feet: number,
    size: number,
  ) {
    if (row >= 1 && row <= 4) size = Math.round(size * 1.32);
    ctx.save();
    ctx.translate(Math.round(x),Math.round(feet));
    if (row === 3 || row === 4) ctx.scale(-1,1);
    ctx.drawImage(
      pictures.company,
      pose * 112,
      row * 112,
      112,
      112,
      -Math.round(size / 2),
      -size,
      size,
      size,
    );
    ctx.restore();
  }
  function lineAt(line: string, x: number, y: number) {
    ctx.save();
    ctx.font = "10px sans-serif";
    ctx.textAlign = "center";
    const width = Math.ceil(ctx.measureText(line).width) + 10;
    const cx = Math.max(
      cam + width / 2 + 5,
      Math.min(cam + viewW - width / 2 - 5, x),
    );
    ctx.fillStyle = "#2f3038";
    ctx.fillRect(cx - width / 2 - 1, y - 12, width + 2, 16);
    ctx.fillStyle = "#fff0c9";
    ctx.fillRect(cx - width / 2, y - 11, width, 14);
    ctx.fillStyle = "#44343a";
    ctx.fillText(line, cx, y);
    ctx.restore();
  }
  const streetModal = document.querySelector<HTMLDialogElement>("#modal");
  const coarse = touch;
  let screenW = Math.max(1,root.clientWidth), screenH = Math.max(1,root.clientHeight);
  const viewport = new ResizeObserver(([entry]) => {
    screenW = Math.max(1,entry.contentRect.width);
    screenH = Math.max(1,entry.contentRect.height);
  });
  viewport.observe(root);
  function draw(now: number) {
    if (!active) return;
    if (document.hidden || activityOpen() || streetModal?.open) {
      if (fingers.size) releasePad();
      last = 0;
      frame = requestAnimationFrame(draw);
      return;
    }
    const elapsed = (now - (last || now)) / 1000;
    const dt = Math.min(0.06, elapsed);
    last = now;
    if (!document.hidden) t += elapsed;
    const anim = save.motion ? t : 0;
    const aspect = screenW / Math.max(1, screenH);
    viewW = Math.min(W, Math.max(170, Math.round(H * aspect)));
    const visibleH = Math.min(H, Math.round(viewW / aspect));
    if (canvas.width !== viewW || canvas.height !== visibleH) {
      canvas.width = viewW;
      canvas.height = visibleH;
    }
    if (ready) {
      if (returnEntry) {
        const p = Math.min(1, (t - since) / 1.65);
        pos = -40 + 208 * p;
        walking = true;
        facing = 1;
        if (p === 1) {
          returnEntry = false;
          dest = entryDestination ?? pos;
        }
      } else if (navigable()) {
        const dir = padDirection || (Number(pressed.has("ArrowRight") || pressed.has("KeyD")) -
          Number(pressed.has("ArrowLeft") || pressed.has("KeyA")));
        if (dir < 0 && pos <= 51) {
          callbacks.previousStreet();
          return;
        }
        if (dir) dest = Math.max(50, Math.min(955, pos + dir * 30));
        const dx = dest - pos;
        walking = Math.abs(dx) > 1;
        if (walking) {
          facing = Math.sign(dx);
          pos += facing * Math.min(Math.abs(dx), dt * 150);
        }
        if (pendingStation) {
          const station = stations.find((v) => v.id === pendingStation)!;
          dest = stationApproach(station.id);
          if (Math.abs(pos - dest) < 10) {
            pendingStation = undefined;
            void atStation(station.id);
          }
        }
        if (
          !pendingStation &&
          step === "camera" && friendsDone() &&
          Math.abs(pos - cameraX) < 13
        ) {
          if (!save.cameraStops.includes("may-anh-vang")) {
            save.cameraStops.push("may-anh-vang");
            // One exposure goes in the street camera, the second is reserved for the group.
            save.film += 1;
          }
          save.lakeFilm = 1;
          callbacks.chime();
          change("group");
        }
      } else if (step === "arrival") {
        const pct = Math.min(1, (t - since) / 2.9);
        pos = -38 + 270 * (pct * (2 - pct));
        walking = pct < 1;
        facing = 1;
        if (pct >= 1) {
          change("welcome");
        }
      } else walking = false;
      const dialogue = [
        "night",
        "awake",
        "question",
        "reply",
        "goodnight",
      ].includes(step);
      const atTent = ["tent", "certificate", "credits", "complete"].includes(
        step,
      );
      const progress =
        step === "walk" ? Math.min(1, (t - since) / 4.4) : atTent ? 1 : 0;
      if (step === "walk") {
        pos = hammockX + (131 - hammockX) * progress;
        walking = true;
        facing = -1;
      }
      const focal = atTent
        ? 146
        : step === "walk"
          ? pos + 15
          : ["arrival", "welcome", "hello"].includes(step)
            ? Math.max(viewW * 0.5, pos + 18)
            : dialogue
              ? 772
              : pos;
      cam = Math.max(0, Math.min(W - viewW, focal - viewW * 0.49));
      ctx.imageSmoothingEnabled = false;
      ctx.save();
      ctx.translate(-Math.round(cam), -(H - visibleH) * 0.72);
      const afterSleep =
        [
          "night",
          "awake",
          "question",
          "reply",
          "goodnight",
          "walk",
          "tent",
          "certificate",
          "credits",
          "complete",
        ].includes(step) ||
        (step === "roam" && roamNight);
      callbacks.nightMix(afterSleep);
      night += ((afterSleep ? 1 : 0) - night) * Math.min(1, dt * 1.6);
      ctx.drawImage(lighting?.day ?? pictures.camp, 0, 0, W, H);
      if (night > 0.001 && nightCamp) {
        ctx.globalAlpha = night;
        ctx.drawImage(nightCamp, 0, 0, W, H);
        for (let i = 0; i < 13; i++) {
          const spread = 2 + i * 0.8;
          const xx = 395 + Math.sin(i * 2.73 + anim * 0.7) * spread;
          ctx.globalAlpha = night * (0.12 + 0.07 * Math.sin(i + anim));
          ctx.fillStyle = "#c2cbd0";
          ctx.fillRect(Math.round(xx - spread * 0.5), 231 + i * 2, spread, 1);
        }
        ctx.globalAlpha = 1;
      }
      if (save.motion && cam < 636 && cam + viewW > 260)
        weather?.(ctx, anim, night);
      if (!afterSleep) {
        const swing = Math.round(Math.sin(anim * 1.3) * 3);
        const sequence = [0, 1, 2, 1, 3, 1];
        companion(0, sequence[Math.floor(anim * 4) % 6], 245 + swing, 290, 61);
        ctx.save();
        ctx.translate(434,333); ctx.scale(.90,.90); ctx.translate(-434,-333);
        // Shadows and the discard pile share the same patch of woven mat in every pose.
        ctx.fillStyle = "#51374453";
        for (const [x, y] of [
          [407, 328],
          [454, 327],
          [366, 340],
          [495, 343],
        ]) {
          ctx.beginPath();
          ctx.ellipse(x, y, 13, 2, 0.03, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#61444c";
        ctx.fillRect(432, 336, 9, 5);
        ctx.fillStyle = "#f1d9aa";
        ctx.fillRect(432, 335, 8, 4);
        ctx.fillStyle = "#ac574f";
        ctx.fillRect(435, 336, 2, 2);
        const deal = Math.floor(anim * 1.65) % 12;
        companion(
          2,
          [0, 1, 2, 3, 2, 1][Math.floor(anim * 1.4) % 6],
          407,
          329,
          46,
        );
        companion(
          4,
          [0, 1, 2, 3, 3, 2][Math.floor(anim * 1.8) % 6],
          454,
          328,
          46,
        );
        companion(1, deal < 4 ? deal : 0, 366, 341, 49);
        companion(
          3,
          [0, 1, 2, 3, 2, 1][Math.floor(anim * 1.2 + 2) % 6],
          495,
          344,
          49,
        );
        if (deal === 2 || deal === 3) {
          const u = ((anim * 1.65 - 2) % 12) / 2;
          ctx.fillStyle = "#f9e8c8";
          ctx.fillRect(
            383 + u * 49,
            329 + u * 6 - Math.sin(u * Math.PI) * 4,
            5,
            3,
          );
        }
        ctx.restore();
        if (step === "camera" || step === "roam" || step === "hammock") {
          const chatter = Math.floor(t / 4.8) % 4;
          if (Math.abs(pos - 430) < 105 && t % 4.8 < 2.9) {
            const remarks = [
              "Tới bà kìa!",
              "Tui còn đúng một lá.",
              "Khoan, cho tui nghĩ xíu.",
              "Ê, đừng có dòm bài nha!",
            ];
            lineAt(remarks[chatter], [366, 407, 495, 454][chatter], 277);
          } else if (step !== "roam" && Math.abs(pos - 245) < 64 && t % 7 < 2.7)
            lineAt("Hát theo tui nè…", 245, 217);
        }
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
        }
        if (t - lastHum > 8 && Math.abs(pos - 230) < 120 && save.sound) {
          callbacks.hum();
          lastHum = t;
        }
      }
      const fishX = afterSleep
        ? (876 - Math.min(1, (t - nightSince) / 2.3) * 91) * (1 - progress) +
          116 * progress
        : 890;
      if (afterSleep && !atTent) {
        const moving = t - nightSince < 2.3 || step === "walk";
        const stride = moving && save.motion ? 1 + (Math.floor(t * 8) % 4) : 0;
        const size = Math.round(94 * (1 - progress * 0.5));
        ctx.save();
        ctx.translate(Math.round(fishX + 23), Math.round(349 - progress * 33));
        ctx.scale(-1, 1);
        ctx.drawImage(
          nightWalk ?? pictures.walk,
          stride * 96,
          0,
          96,
          95,
          -size / 2,
          -size,
          size,
          size,
        );
        ctx.restore();
      } else if (!afterSleep) {
        const trich = trichPosition();
        const pose = save.motion
          ? (Math.sin(anim * .84) > .9 ? 2 : 3)
          : 0;
        const { progress, casts, size, x:footX, y:footY } = trich;
        if (casts) {
          companion(5,pose,footX,footY,size);
        } else if (fishingWalk) {
          const moving = progress > 0 && progress < 1;
          const stride = moving && save.motion ? 1 + Math.floor(t*8)%4 : 0;
          ctx.fillStyle = "#593e433e";
          ctx.beginPath(); ctx.ellipse(footX,footY-2,10,2.5,0,0,Math.PI*2); ctx.fill();
          ctx.save(); ctx.translate(Math.round(footX),Math.round(footY));
          if (!moving) ctx.scale(-1,1);
          ctx.drawImage(fishingWalk,stride*96,0,96,95,-size/2,-size+2,size,size);
          ctx.restore();
        }
        if (casts) {
          const r = (anim * 0.45) % 1;
          const floatX = 962, floatTop = 240 + Math.sin(anim * 1.8);
          fishingLine(ctx, pose, footX, footY, size, floatX, floatTop, 3);
          ctx.fillStyle = "#a34f42";
          ctx.fillRect(floatX - 1, floatTop, 3, 4);
          ctx.fillStyle = "#ffdfaa";
          ctx.fillRect(floatX - 1, floatTop + 3, 3, 2);
          ctx.strokeStyle = "rgba(248,219,157," + (1 - r) * 0.48 + ")";
          ctx.beginPath();
          ctx.ellipse(floatX, floatTop + 5, 2 + r * 7, 1 + r * 2, 0, 0, Math.PI * 2);
          ctx.stroke();
          if (step !== "roam" && Math.abs(pos - 890) < 58 && t % 7 < 2.4)
            lineAt("Suỵt… phao động kìa.", 895, 217);
        }
      }
      if (step === "sleep" || (step === "roam" && napUntil > t)) {
        ctx.save();
        ctx.translate(733, 273);
        ctx.rotate(-1.13);
        ctx.drawImage(
          night > 0.52 && nightHero ? nightHero : pictures.hero,
          0,
          save.outfit ? 96 : 0,
          96,
          95,
          -27,
          -48,
          65,
          65,
        );
        ctx.restore();
      }
      if (
        !(step === "roam" && napUntil > t) &&
        ((!afterSleep && step !== "sleep" && step !== "framing") ||
          dialogue ||
          step === "roam" ||
          step === "walk")
      ) {
        ctx.save();
        ctx.translate(Math.round(pos), 361 - progress * 47);
        ctx.scale(facing * (1 - 0.5 * progress), 1 - 0.5 * progress);
        ctx.fillStyle = "#4e364962";
        ctx.beginPath();
        ctx.ellipse(-2, -1, 20, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        const uJump = Math.min(1,Math.max(0,(t-jumpAt)/0.64));
        const lift = Math.round(144*uJump*(1-uJump));
        ctx.translate(0,-lift);
        const cell = lift>0 ? 5 : walking ? 1 + (Math.floor(t * 9) % 4) : 0,
          b = save.motion && !walking ? Math.sin(t * 1.4) * 0.7 : 0;
        ctx.drawImage(
          night > 0.52 && nightHero ? nightHero : pictures.hero,
          cell * 96,
          save.outfit ? 96 : 0,
          96,
          95,
          -47,
          -94 + Math.round(b),
          94,
          94,
        );
        ctx.restore();
      }
      drawDirection();
      if (!waypoint.hidden) {
        const wx = waypointAt();
        const near = !returnEntry && Math.abs(pos-wx) <= (step==="group"?34:40);
        waypoint.classList.toggle("at-target",near);
        if (step==="group") {
          const label = near && !returnEntry ? "Căn ảnh cả nhóm" : "Đến chiếu bài";
          if (waypoint.getAttribute("aria-label") !== label) {
            waypoint.setAttribute("aria-label", label);
            waypoint.replaceChildren(document.createTextNode(touch ? "" : near ? "[E] " : "[C] "), icon("camera"));
            if (near) waypoint.append("Chụp");
          }
        }
        const px = (wx-cam)*screenW/viewW;
        waypoint.style.left = near ? "" : Math.max(34,Math.min(screenW-34,px))+"px";
        const markerY = step==="camera" ? 307 : step==="group" ? 260 : 225;
        const top = ((touch && near ? Math.min(markerY, 251) : markerY)-(H-visibleH)*.72)*screenH/visibleH;
        waypoint.style.top = near ? "" : Math.max(touch ? 51 : 96, top)+"px";
        waypoint.dataset.edge = px<24 ? "left" : px>screenW-24 ? "right" : "here";
        if ((step==="roam" || step==="hammock") && near) waypoint.style.visibility = "hidden";
        else waypoint.style.visibility = "visible";
      }
      for (const station of stations) {
        if (station.pin.hidden) continue;
        const distance = Math.abs(stationApproach(station.id) - pos);
        const near = !returnEntry && distance <= 36 && Math.abs(pos - hammockX) > 40 &&
          !stations.some(other => other !== station && !other.pin.hidden &&
            (Math.abs(stationApproach(other.id) - pos) < distance ||
             (Math.abs(stationApproach(other.id) - pos) === distance && other.id === "guitar")));
        station.pin.classList.toggle("at-target", near);
        const trich = trichPosition();
        const headX = station.id === "guitar" ? 239 + Math.round(Math.sin(anim*1.3)*3) : trich.x - (trich.casts ? 10 : 0);
        const headY = station.id === "guitar" ? 230 : trich.y - trich.size + 2;
        const x = ((headX - cam) * screenW) / viewW;
        const edge =
          x < 38 ? "left" : x > screenW - 38 ? "right" : "here";
        if (station.pin.dataset.edge !== edge) station.pin.dataset.edge = edge;
        station.pin.style.visibility = "visible";
        station.pin.style.left = near ? "" :
          Math.round(Math.max(40, Math.min(screenW - 40, x))) + "px";
        station.pin.style.top = near ? "" :
          Math.round(
            edge === "here"
              ? ((headY -
                  (H - visibleH) * 0.72) *
                  screenH) /
                  visibleH
              : screenH * .51 + (station.id === "guitar" ? -1 : 1) * Math.max(26, screenH * .055),
          ) + "px";
      }
      if (step === "camera" && friendsDone()) {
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
      }
      if (navigable()) {
        const atRest = Math.abs(pos - hammockX) <= 40 && !returnEntry,
          unlocked = !requiredAtLake();
        timeToggle.hidden = !atRest;
        timeToggle.disabled = false;
        const restLabel = (coarse ? "" : "[E] ") + (roamNight ? "Dậy" : unlocked ? "Ngủ võng" : "Ghé võng");
        if(timeToggle.textContent !== restLabel){
          timeToggle.textContent = restLabel;
          timeToggle.setAttribute("aria-label",!unlocked ? "Ghé võng" : step==="roam" ? (roamNight ? "Xem xế chiều" : "Xem buổi tối") : "Ngủ võng");
        }
        restNote.hidden = !atRest || t >= hammockReplyUntil;
      }
      if (night > .6 && t-lastChirp > 4.8 && save.sound) { callbacks.duskSound(); lastChirp=t; }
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
      if (night > 0.05) {
        const lantern = pictures.lantern;
        const pose = save.motion ? Math.floor(anim * 8) % 48 : 5;
        const cw = lantern.naturalWidth / 8,
          ch = lantern.naturalHeight / 6;
        ctx.globalAlpha = night;
        ctx.drawImage(
          lantern,
          (pose % 8) * cw,
          Math.floor(pose / 8) * ch,
          cw,
          ch,
          44,
          216,
          156,
          110,
        );
        ctx.globalAlpha = 1;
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
      if (step === "tent") {
        const fade = Math.max(0, Math.min(1, (t - since - 6.3) / 2.1));
        callbacks.voices(0.25 * (1 - fade));
        if (fade > 0) {
          ctx.fillStyle = "rgba(8,14,24," + fade + ")";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
      }
      if (step === "certificate" && t - since < 0.8) {
        ctx.fillStyle = "rgba(8,14,24," + (1 - (t - since) / 0.8) + ")";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      if (!presented) { presented=true; root.classList.add("lake-ready"); callbacks.firstFrame(); }
      if (step==="framing" && save.motion && t-lastShot>.1) drawShot();
    }
    if (ready && step === "sleep" && t - since >= 2.4) change("night");
    else if (ready && step === "walk" && t - since >= 4.4) change("tent");
    else if (ready && step === "tent" && t - since >= 8.4)
      change("certificate");
    frame = requestAnimationFrame(draw);
  }
  function actorPalette(
    source: HTMLImageElement | HTMLCanvasElement,
    moonlit: boolean,
    fishingShirt = false,
  ) {
    const c = document.createElement("canvas");
    c.width = source.width;
    c.height = source.height;
    const g = c.getContext("2d")!;
    g.drawImage(source, 0, 0);
    if (fishingShirt) {
      const image = g.getImageData(0, 0, c.width, c.height);
      const pixels = image.data;
      for (let y = 28; y < Math.min(60, c.height); y++) {
        for (let x = 0; x < c.width; x++) {
          const i = (y * c.width + x) * 4;
          const r=pixels[i], green=pixels[i+1], b=pixels[i+2];
          if (pixels[i + 3] && r > green * 1.18 && green > b * 1.9) {
            pixels[i] = green * 0.76;
            pixels[i + 1] = green * 0.88;
            pixels[i + 2] = green * 0.57;
          }
        }
      }
      g.putImageData(image, 0, 0);
    }
    if (!moonlit) return c;
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = "rgba(28,43,78,.49)";
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }
  function fetchArt() {
    const ids = {
      camp: "lake-camp",
      friends: "lake-friends",
      company: "lake-company",
      walk: "actors-dung",
      group: "lake-selfie",
      hero: save.hero === "Trang" ? "actors-trang" : "actors-dung",
      face: portraitId(save.hero),
      face1: poseId(save.hero, 1), face2: poseId(save.hero, 2),
      lantern: "lake-lantern",
    };
    void Promise.all(
      Object.entries(ids).map(async ([k, id]) => {
        pictures[k] = await loadPainting(id);
      }),
    )
      .then(() => {
        if (active) {
          const light = shoreLighting(pictures.camp);
          nightCamp = light.night;
          weather = light.water;
          fishingWalk = actorPalette(pictures.walk, false, true);
          nightWalk = actorPalette(fishingWalk, true);
          nightHero = actorPalette(pictures.hero, true);
          ready = true;

          since = t;
          textUI();
          action.onclick = advance;
        }
      })
      .catch(() => {
        if (active) {
          callbacks.loadFailed(fetchArt);
          box.hidden = false;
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
    callbacks.voices(0);
    viewport.disconnect();
    life.abort();
    root.remove();
  };
}
