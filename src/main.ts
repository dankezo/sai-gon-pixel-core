import { personalPortrait } from "./personal-portrait";
import {
  runActivity,
  activityOpen,
  jobNames,
  type Activity,
} from "./activities";
import { objectives, checklist, addStreetStops } from "./objectives";
import { useCanvasLighting } from "./light-pass";
import { holdScene } from "./scene-load";
import { lookup } from "./assets";
import { restartSave } from "./save";
import { passport, documentaryPhoto } from "./passport";
import { bindHudFold } from "./hud-fold";
import { MuopDisco } from "./muop";
import { openIntro, type WalkingInput } from "./intro";
import { openDining } from "./dining";
import { openLake, preloadLake } from "./lake";
import { musicCredit } from "./music-credit";
import "./style.css";
import "./pixel.css";
import "./hud.css";
import "./booth-route.css";
import { boothDirection } from "./booth-direction";
import { BOOTH_LENGTH, BOOTH_MAP, boothFinish, boothSeconds, createBoothRun, isStreetBooth, type BoothResult } from "./booth-route";
import { locationMaps, type LocationMap } from "./locations";
import { streetDetails, photoVisitors, loadStreetCast } from "./venues";
import { drawStreetLife, installTraffic, lightWheelsNear } from "./streetlife";
import { cardPicture, sourceLink, sources, history } from "./postcards";
import {
  drawScene,
  loadScene,
  drawAir,
  drawForeground,
  shadeEntities,
  loadPainting,
} from "./art";
import {
  World,
  foodOrder,
  setStreetPortrait,
  streetChallenges,
  streetTrees,
  type Spot,
} from "./world";
import {
  framingArrows,
  showPrint,
  portraitId,
  shutterFlash,
  viewfinder, poseButton, loadFaces,
} from "./selfie";
import { sealIcon, makeImprint } from "./seals";
import { chapters } from "./chapters";
import { decorate, icon } from "./graphics";
import { load, persist, getPhoto, storePhoto } from "./save";
import { CityAudio } from "./audio";
const by = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const canvas = by<HTMLCanvasElement>("game"),
  ctx = canvas.getContext("2d", { alpha: false })!;
const figures = document.createElement("canvas");
const figureCtx = figures.getContext("2d")!;
if (useCanvasLighting) {
  figures.id = "street-actors";
  figures.setAttribute("aria-hidden", "true");
  canvas.after(figures);
}
function sharedStreetArt() {
  const traffic = (["flowers","scooter","bus","cargo","taxi"] as const).map(type =>
    loadPainting("traffic-" + type).then(image => installTraffic(type, image)));
  const actors = (["Dũng","Trang"] as const).map(hero =>
    loadPainting(hero === "Dũng" ? "actors-dung" : "actors-trang").then(sheet => setStreetPortrait(hero,sheet)));
  return Promise.all([...traffic,...actors]);
}
const dialog = by<HTMLDialogElement>("modal"),
  panel = by("modal-inner"),
  stage = by("stage");
const rideControl = by("ride-button"),
  rideText = by("ride-label"),
  rideShortcut = by("ride-key"),
  staminaBar = by<HTMLProgressElement>("stamina");
const boothMode = isStreetBooth(location.search);
const save = load(boothMode),
  audio = new CityAudio();
let boothRun = createBoothRun();
let boothPhoto: HTMLCanvasElement | undefined;
let boothBadge: HTMLElement | undefined;
let boothBadgeState = "";
let boothLanguage: "vi" | "en" = "vi";
const catalogue = chapters.map((_, i) => new World(i, "Dũng").spots);
const maps = locationMaps(
  catalogue,
  chapters.map((_, i) => new World(i, "Dũng").length),
);
const itinerary = maps.flat();
const landmarks = (chapter: number) => maps[chapter].map((m) => m.site);
const hasView = (id: string) => save.viewpoints.includes(id);
const mapAt = (n: number, x: number) =>
  maps[n].find((m) => x < m.end) ?? maps[n][maps[n].length - 1];
let locationMap = mapAt(save.chapter, save.x);
save.visited ??= save.started
  ? itinerary
      .filter(
        (m) =>
          m.chapter < save.unlocked ||
          (m.chapter === save.chapter && m.start <= save.x) ||
          save.stamps.includes(m.site.id),
      )
      .map((m) => m.site.id)
  : [];
let bannerTimer = 0,
  runGeneration = 0;
let visibleTrees = new Set<number>();
const showTree = (x: number) => visibleTrees.has(x);
let entryGeneration = 0,
  waitingForScene = false;
function titleCard(m: LocationMap) {
  const banner = by("map-banner");
  clearTimeout(bannerTimer);
  banner.querySelector("small")!.textContent = m.street + " · " + m.time;
  banner.querySelector("strong")!.textContent = m.site.name;
  banner.hidden = false;
  stage.classList.add("arriving");
  if (save.motion)
    banner.animate(
      [
        { opacity: 0, translate: "0 -5px" },
        { opacity: 1, translate: "0 0" },
      ],
      { duration: 270 },
    );
  bannerTimer = window.setTimeout(() => {
    banner.hidden = true;
    stage.classList.remove("arriving");
  }, 2450);
}
const totalStamps = () =>
  itinerary.filter((m) => save.stamps.includes(m.site.id)).length;
let world = new World(save.chapter, save.hero, save.x),
  cam = 0,
  t = 0,
  accum = 0,
  last = 0,
  tab = "Dấu phố",
  bookPage: number | undefined,
  lastNear = "",
  toastUntil = 0,
  storageWarning = false;
let objectUrls: string[] = [];
const held = new Set<string>();
const special = by("special");
let stopSpecial: (() => void) | undefined, stopDining: (() => void) | undefined;
let streetStarted = false;
let pressed = false;
function clearInput() {
  held.clear();
  pressed = false;
  accum = 0;
}
function saveNow() {
  if (!streetStarted || boothMode) return;
  save.x = world.x;
  save.mapId = locationMap.site.id;
  save.hearts = world.hearts;
  save.camera = world.hasCamera;
  save.rideLeft = world.rideLeft;
  save.fuelReadyAt = world.fuelReadyAt;
  if (!persist(save) && !storageWarning) {
    storageWarning = true;
    say("Bộ nhớ bị hạn chế. Tiến độ hiện nằm trong phiên chơi này.", 5);
  }
}
function say(msg: string, seconds = 2.4) {
  by("toast").textContent = msg;
  toastUntil = performance.now() + seconds * 1000;
}
function awardChallenge(chapter: number) {
  const { id, name } = streetChallenges[chapter];
  if (save.challenges.includes(id)) return;
  save.challenges.push(id);
  saveNow();
  say("Đã hoàn thành · " + name, 4);
}
const actionIcons: Record<string, string> = {
  "Tiếp tục": "play",
  "Đi tiếp": "play",
  "Mở sổ dấu": "mail",
  "Bản đồ": "map",
  "Cài đặt": "gear",
  "Bản đồ · về phố đã ghé": "map",
  "Dấu phố": "stamp",
  "Món ăn": "food",
  "Bưu thiếp": "mail",
  "Ảnh chụp": "camera",
  "Chụp ảnh": "camera",
  "×": "close",
};
function button(label: string, cb: () => void, style = "secondary") {
  const b = document.createElement("button");
  if (label !== "×") b.textContent = label;
  if (actionIcons[label]) b.prepend(icon(actionIcons[label]));
  b.className = style;
  b.onclick = () => {
    cb();
  };
  return b;
}
document.addEventListener("contextmenu", event => {
  const target = event.target;
  if (target instanceof Element && matchMedia("(any-pointer:coarse)").matches &&
      target.closest("#stage,#special,#modal,.activity") && !target.closest("a,input,textarea"))
    event.preventDefault();
});
document.addEventListener("keydown", (e) => {
  if (!["ArrowLeft","ArrowRight"].includes(e.key) || e.altKey || e.ctrlKey || e.metaKey) return;
  const current = e.target;
  if (!(current instanceof HTMLButtonElement)) return;
  const group = current.closest(".sg-intro-heroes,.restart-modes,.chat-choices,.lake-extra,#modal-inner .actions");
  if (!group || current.closest("dialog")?.querySelector(".camera-frame")) return;
  const buttons = Array.from(group.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")).filter(b=>b.offsetWidth);
  if (buttons.length < 2) return;
  e.preventDefault(); e.stopPropagation();
  const next = buttons[(buttons.indexOf(current)+(e.key==="ArrowRight"?1:-1)+buttons.length)%buttons.length];
  next.focus({preventScroll:true});
  if (next.hasAttribute("aria-pressed")) next.click();
},true);
document.addEventListener(
  "click",
  (e) => {
    const el =
      e.target instanceof Element
        ? e.target.closest("button,a,summary,input")
        : null;
    if (
      !el ||
      el.matches(":disabled,[aria-disabled=true]") ||
      !save.sound ||
      el.closest(".activity[data-state=playing] .activity-controls")
    )
      return;
    audio.effect("touch", 0.23);
  },
  { capture: true },
);
function stopMeal() {
  stopDining?.();
  stopDining = undefined;
  if (!save.atLake) audio.duck(false);
}
let readingLandmark: LocationMap | undefined;
let imprint: { image: HTMLCanvasElement; start: number; still: boolean; next?: () => void } | undefined;

function close() {
  stopMeal();
  dialog.inert = true;
  dialog.close();
  clearInput();
  const focusTarget = special.querySelector<HTMLButtonElement>(
    ".lake-toolbar button",
  );
  (focusTarget ?? special.querySelector<HTMLButtonElement>(".sg-intro-actions button") ?? canvas).focus({ preventScroll: true });
  dialog.setAttribute("aria-hidden","true");
  if (readingLandmark) {
    const map = readingLandmark;
    readingLandmark = undefined;
    if (map === locationMap) stampLandmark(map);
  }
}
function modal(kicker: string, title: string, body = "") {
  imprint = undefined;
  if (disco) {
    stopDisco();
    render();
  }
  by("stage").querySelector(".fresh-print")?.remove();
  audio.crowd(0);
  audio.nightlife(0);
  stopMeal();
  clearInput();
  objectUrls.forEach(URL.revokeObjectURL);
  objectUrls = [];
  panel.replaceChildren();
  dialog.scrollTop = 0;
  dialog.setAttribute("aria-label", title);
  panel.dataset.page = title;
  dialog.removeAttribute("aria-hidden");
  dialog.inert = false;
  dialog.classList.remove("viewfinder");
  const top = document.createElement("div");
  top.className = "kicker";
  top.textContent = kicker;
  const h = document.createElement("h2");
  h.textContent = title;
  if (actionIcons[title]) h.prepend(icon(actionIcons[title]));
  panel.append(top, h, button("×", close, "close"));
  panel.querySelector(".close")!.setAttribute("aria-label", "Đóng");
  if (body) {
    const p = document.createElement("p");
    p.textContent = body;
    panel.append(p);
  }
  if (!dialog.open) dialog.showModal();
  return panel;
}
dialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  if (!boothMode || (boothRun.deadline && !boothRun.result)) close();
});
dialog.addEventListener("click", (e) => {
  if (e.target === dialog && (!boothMode || (boothRun.deadline && !boothRun.result))) close();
});
function actions(...buttons: HTMLElement[]) {
  const a = document.createElement("div");
  a.className = "actions";
  a.append(...buttons);
  panel.append(a);
}
function sync() {
  const n = world.chapter;
  stage.classList.toggle("motion-off", !save.motion);
  by("camera").hidden = !world.hasCamera;
  by("hearts").replaceChildren(
    ...Array.from({ length: 3 }, (_, i) =>
      icon(i < world.hearts ? "heart" : "heartEmpty"),
    ),
  );
  by("hearts").setAttribute("aria-label", world.hearts + " trên 3 tim");
  updateQuest();
  by("chapter-seal").replaceChildren(sealIcon(n, locationMap.site.id));
  by("chapter-no").textContent =
    "CHƯƠNG 0" + (n + 1) + "   ·   " + locationMap.time;
  by("scene-label").textContent = locationMap.site.name;
  const required = landmarks(n);
  by("stamp-count").textContent = totalStamps() + "/" + itinerary.length;
  by("album").setAttribute(
    "aria-label",
    "Sổ đóng dấu · " + totalStamps() + " trên " + itinerary.length + " dấu phố",
  );
  by("fill").style.width =
    (100 * required.filter((s) => save.stamps.includes(s.id)).length) /
      required.length +
    "%";
  decorate();
  fit();
  lastNear = "?";
}
let stageWidth = 0,
  stageHeight = 0;
function fit() {
  const width = stage.clientWidth,
    height = stage.clientHeight;
  if (!width || !height) return;
  stageWidth = width;
  stageHeight = height;
  const portrait = height > width;
  const h = portrait ? 420 : 304;
  const w = Math.max(1, Math.round((width * h) / height));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const touch =
    matchMedia("(pointer:coarse)").matches || navigator.maxTouchPoints > 0;
  if (stage.classList.contains("touch-layout") !== touch) {
    stage.classList.toggle("touch-layout", touch);
    const toolbar = stage.querySelector<HTMLElement>(".hud-actions")!;
    const keys = by("keys") as HTMLDetailsElement;
    keys.open = false;
    if (touch) {
      by("travel-counts").append(by("camera"), by("album"));
      toolbar.insertBefore(keys, by("map-open"));
      by("touch").append(by("context"));
      by("touch").querySelector('[data-key="jump"]')!.before(rideControl);
    } else {
      toolbar.prepend(by("camera"), by("album"));
      by("touch").before(keys);
      by("street-actions").append(by("context"), rideControl);
    }
  }
  by("touch").hidden = !touch;
  by("keys").hidden = false;
}
new ResizeObserver(fit).observe(stage);
let strokes = 0;
const catSpeech = document.createElement("output");
catSpeech.className = "cat-speech";
catSpeech.hidden = true;
stage.append(catSpeech);
let petSpeechUntil = 0;
let disco: MuopDisco | undefined;
function stopDisco() {
  if (!disco) return;
  disco.stop();
  disco = undefined;
  delete stage.dataset.disco;
  audio.setMusic(save.music);
}
function placeMuop() {
  const granny = world.spots.find(s=>s.id === "cat");
  if (granny && save.jobs.includes("cat") && !world.spots.some(s=>s.kind==="pet"))
    world.spots.push({kind:"pet",id:"muop",name:"Vuốt Mướp",x:granny.x+16,y:0,note:""});
}
const streetAssets = new Map<string, Promise<void>>();
function prepareStreet(m: LocationMap) {
  const cached = streetAssets.get(m.site.id);
  if (cached) return cached;
  const n = m.chapter;
  const treeArt = ["tree", "tamarind"].flatMap((tree) =>
    ["east", "west", "top", "wood"].map((part) =>
      loadPainting(tree + n + "-" + part),
    ),
  );
  const request = Promise.all([
    sharedStreetArt(),
    loadScene(m.site.id),
    loadStreetCast(m.theme),
    ...treeArt,
    loadPainting("tree-grove"),
    loadPainting("tree-shadow"),
    loadPainting("scene-helpers"),
    loadPainting("scene-props"),
  ]).then(() => {}).catch(error => {
    streetAssets.delete(m.site.id);
    throw error;
  });
  streetAssets.set(m.site.id, request);
  return request;
}

function layoutStreet(m: LocationMap, x: number) {
  world = new World(m.chapter, save.hero, x);
  world.useMap(m.site.id, m.start, m.end, m.site.x);
  addStreetStops(world, m);
  visibleTrees = new Set(streetTrees[m.chapter].map(tree => tree.x).filter(x => world.showStreetTree(x)));
}

function enter(
  n: number,
  x = 116,
  hearts = n === world.chapter && mapAt(n, x).site.id === world.mapId
    ? world.hearts
    : 3,
  transition = holdScene(mapAt(n,x).site.name),
) {
  imprint = undefined;
  const fromLake = save.atLake && !special.hidden;
  if (fromLake) {
    leaveSpecial();
    save.atLake = false;
  }
  by("stage").querySelector(".fresh-print")?.remove();
  const next = mapAt(n,x);
  if (streetStarted && (next !== locationMap || fromLake) && save.sound) audio.effect("paper", 0.26);
  streetStarted = true;
  locationMap = next;
  const m = locationMap;
  if (!save.visited!.includes(m.site.id)) save.visited!.push(m.site.id);
  layoutStreet(m, x);
  stopDisco();
  strokes = 0;
  placeMuop();
  if (m.site.id === "duongsach") void loadPainting("scene-oiia").catch(() => {});
  cachedQuest = "";
  heardShutter = false;
  stage.dataset.location = m.site.id;
  stage.dataset.theme = m.theme;
  const generation = ++entryGeneration;
  waitingForScene = true;
  delete stage.dataset.ready;
  by("context").hidden = true;
  lastNear = "";
  world.hearts = Math.max(1, Math.min(3, hearts));
  world.collectedCameras = new Set(save.cameraStops);
  world.hasCamera = save.camera;
  world.collectedSecrets = new Set(save.secrets);
  world.rideLeft = save.rideLeft;
  world.fuelReadyAt = save.fuelReadyAt;
  world.outfit = Number(save.outfit);
  save.unlocked = Math.max(save.unlocked, n);
  save.chapter = n;
  save.x = world.x;
  save.started = true;
  cam = cameraTarget();
  world.stamped = save.stamps;
  const ready = prepareStreet(m).then(() => {
    if (generation !== entryGeneration) return;
    waitingForScene = false;
    render();
    stage.dataset.ready = m.site.id;
    titleCard(m);
    if (boothMode && !boothRun.deadline) {
      boothRun.deadline = performance.now() + BOOTH_LENGTH;
      updateBoothBadge(performance.now());
      transition.reveal();
      return;
    }
    if (boothMode) { transition.reveal(); return; }
    audio.streetScore(itinerary.indexOf(m), save.music);
    transition.reveal();
    const index = itinerary.indexOf(m);
    const ahead = () => {
      if (entryGeneration !== generation) return;
      void loadFaces(save.hero).catch(() => {});
      for (const next of itinerary.slice(index + 1, index + 3))
        void Promise.all([loadScene(next.site.id),loadStreetCast(next.theme)]).catch(() => {});
      if (index === itinerary.length-1) preloadLake();
    };
    const prefetch = () => {
      if ("requestIdleCallback" in window) window.requestIdleCallback(ahead, {timeout:1400});
      else setTimeout(ahead,450);
    };
    if (world.entryTime > 0) setTimeout(prefetch, 900);
    else prefetch();
  }).catch(() => {
    if (generation === entryGeneration) transition.failed(() => { void enter(n,x,hearts); });
  });
  clearInput();
  close();
  sync();
  saveNow();
  return ready;
}
function confirmRestart() {
  modal(
    "HÀNH TRÌNH MỚI",
    "Chơi lại từ đầu?",
    "Dấu phố và album của lượt này sẽ được làm mới.",
  );
  let nextMode = save.mode;
  const modes = document.createElement("div");
  modes.className = "restart-modes";
  for (const [id, title] of [
    ["explore", "Khám phá"],
    ["challenge", "Phiêu lưu"],
  ] as const) {
    const choice = button(title, () => {
      nextMode = id;
      for (const b of modes.querySelectorAll("button"))
        b.setAttribute("aria-pressed", String(b === choice));
    });
    choice.setAttribute("aria-pressed", String(id === nextMode));
    modes.append(choice);
  }
  panel.append(modes);
  actions(
    button("Quay lại", close),
    button(
      "Chơi lại từ đầu",
      () => {
        const prefs = {
          hero: save.hero,
          music: save.music,
          sound: save.sound,
          motion: save.motion,
          mode: nextMode,
        };
        streetStarted = false;
        runGeneration++;
        restartSave();
        Object.assign(save, load(), prefs, {
          visited: [],
          mapId: undefined,
          lakeReply: undefined,
        });
        close();
        leaveSpecial();
        openLanding(true);
      },
      "primary",
    ),
  );
}
function pause() {
  modal(
    "SỔ TAY DU HÀNH",
    "Tạm dừng",
    chapters[world.chapter].name +
      " · " +
      totalStamps() +
      "/" +
      itinerary.length +
      " dấu phố",
  );
  const author = button("Về tác giả", aboutAuthor, "author-inline");
  panel.querySelector("p")?.append(" · ",author);
  actions(
    button("Tiếp tục", close, "primary"),
    button("Mở sổ dấu", album),
    button("Bản đồ", map),
    button("Cài đặt", options),
    button("Chơi lại từ đầu", confirmRestart),
    ...(document.fullscreenEnabled
      ? [
          button(
            document.fullscreenElement ? "Thu nhỏ" : "Toàn màn hình",
            () => {
              close();
              const op = document.fullscreenElement
                ? document.exitFullscreen()
                : document.documentElement.requestFullscreen();
              void op.catch(() =>
                say("Trình duyệt đang hiển thị ở chế độ cửa sổ."),
              );
            },
          ),
        ]
      : []),
  );
}
function aboutAuthor() {
  modal("SAIGON PIXEL CORE", "Về tác giả");
  const article = document.createElement("div");
  article.className = "author-note";
  const portrait = document.createElement("img");
  portrait.src = (window as Window & {saigonArt?:Record<string,string>}).saigonArt?.["portrait-danny"] ?? new URL("art/portrait-danny.webp",document.baseURI).href;
  portrait.alt = "Danny Phan, chân dung pixel";
  const text = document.createElement("div");
  const name = document.createElement("h3");
  name.textContent = "Danny Phan";
  const message = document.createElement("p");
  message.textContent = "Cảm ơn bạn đã đi hết hành trình vừa rồi :) Đó chính là những tình cảm của mình dành cho Sài Gòn và những người bạn ở đây, mong một ngày có thể quay lại nơi đây! Cheers!";
  text.append(name,message);
  article.append(portrait,text);
  const links = document.createElement("nav");
  links.className = "author-links";
  for (const [label,url] of [["Thăm Hà Nội · Nếp Giấy","https://dankezo.github.io/nep-giay/"],["GitHub trò chơi","https://github.com/dankezo/sai-gon-pixel-core"],["Xem thêm · Danny Phan","https://dannyphan.me/"]]) {
    const a = document.createElement("a");
    a.textContent = label + " ↗";
    a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
    links.append(a);
  }
  panel.append(article,links);
  actions(button("Quay lại", pause));
}
function routeInfo(n: number) {
  modal("CHƯƠNG 0" + (n + 1), chapters[n].name, chapters[n].desc);
  const list = document.createElement("div");
  list.className = "collection";
  for (const m of maps[n]) {
    const seen = save.visited!.includes(m.site.id);
    const el = button(
      (save.stamps.includes(m.site.id) ? "✓ " : seen ? "◆ " : "◇ ") +
        m.site.name,
      () => enter(n, m.start + 48),
      "entry map-stop",
    );
    el.prepend(sealIcon(n, m.site.id));
    el.disabled = save.mode === "challenge" && !seen;
    const status = document.createElement("small");
    status.textContent = seen ? "Đã ghé · quay lại" : "Chưa ghé";
    el.append(status);
    const missing = objectives(m,catalogue[n],save).filter(o => o.done < o.total);
    if (missing.length) markUnfinished(el, missing.map(o => o.name).join(", "));
    list.append(el);
  }
  panel.append(list);
  const challenge = streetChallenges[n];
  const clue = document.createElement("p");
  clue.className = "quest-note";
  clue.textContent =
    (save.challenges.includes(challenge.id) ? "✓ " : "◇ ") +
    challenge.name +
    " · " +
    challenge.hint;
  panel.append(clue);
  if (save.mode === "explore" || n <= save.unlocked)
    actions(
      button(
        "Đến chương này",
        () => {
          saveNow();
          enter(n, 48);
        },
        "primary",
      ),
    );
  else actions(button("Đóng", close));
  panel.querySelector(".actions")!.append(button("Về bản đồ", map));
}
function markUnfinished(row: HTMLElement, names: string) {
  const badge = document.createElement("span");
  badge.className = "map-outstanding";
  badge.textContent = "!";
  badge.setAttribute("aria-label", "Còn thiếu " + names);
  badge.title = "Còn thiếu " + names;
  row.append(badge);
  if (row.hasAttribute("aria-label")) row.setAttribute("aria-label",row.getAttribute("aria-label") + " · còn hoạt động");
}
function map() {
  modal(
    "SỔ TAY DU HÀNH",
    "Bản đồ hành trình",
    "Chọn một chương để xem địa danh và những con dấu đã thu thập.",
  );
  chapters.forEach((ch, i) => {
    const stops = landmarks(i);
    const count = stops.filter((s) => save.stamps.includes(s.id)).length;
    const row = button(
      ch.name + " · " + count + "/" + stops.length,
      () => routeInfo(i),
      "row-btn",
    );
    const badge = sealIcon(i),
      thumb = document.createElement("span");
    thumb.className = "route-thumb";
    badge.classList.add("route-seal");
    row.prepend(thumb, badge);
    if (save.mode === "explore" || i <= save.unlocked)
      thumb.append(cardPicture(i, stops[0]));
    row.setAttribute(
      "aria-label",
      ch.name +
        " · " +
        count +
        "/" +
        stops.length +
        (i > save.unlocked ? " · chưa ghé" : ""),
    );
    row.disabled = save.mode === "challenge" && i > save.unlocked;
    if (maps[i].some(m => objectives(m,catalogue[i],save).some(o=>o.done<o.total))) markUnfinished(row,"hoạt động trên phố");
    panel.append(row);
  });
  const lake = button(
    "Bờ hồ lúc xế chiều · " +
      (canVisitLake() ? "Đến bãi cát" : "Hoàn thành nhiệm vụ từng phố"),
    () => visitLake(),
    "row-btn",
  );
  const seal = sealIcon(5),
    thumb = document.createElement("span");
  seal.classList.add("route-seal");
  thumb.className = "route-thumb";
  lake.prepend(thumb, seal);
  lake.disabled = !canVisitLake();
  if (!lake.disabled) preloadLake();
  if (!lake.disabled)
    void loadPainting("lake-camp")
      .then((img) => {
        const preview = img.cloneNode() as HTMLImageElement;
        preview.alt = "";
        thumb.append(preview);
      })
      .catch(() => {});
  if ((!save.photos.includes("lakeside#buoi-chieu") && !save.exportedLakePhoto) || !["fish","guitar"].every(j=>save.jobs.includes(j))) markUnfinished(lake,"kỷ niệm bên hồ");
  panel.append(lake);
  if (save.finished)
    panel.append(
      button("Replay cảnh chiều", () => {
        save.lakeStep = "arrival";
        visitLake();
      }),
    );
}
function photoGallery(list: HTMLElement, fromHome = false) {
  const checklist = document.createElement("details"),
    label = document.createElement("summary");
  checklist.className = "photo-checklist";
  checklist.open = !save.photos.length;
  label.textContent =
    "Góc selfie · " +
    itinerary.filter((m) => hasView(m.site.id)).length +
    " / " +
    itinerary.length;
  checklist.append(label);
  const pins = document.createElement("div");
  pins.className = "photo-pins";
  for (const m of itinerary) {
    const seen = save.visited!.includes(m.site.id);
    const row = button(
      (hasView(m.site.id) ? "✓ " : "◇ ") + m.site.name,
      () => routeInfo(m.chapter),
      "entry selfie-entry",
    );
    const state = document.createElement("small");
    state.textContent = hasView(m.site.id)
      ? "Đã chụp"
      : seen
        ? "Chưa chụp"
        : "Chưa ghé";
    row.disabled = save.mode === "challenge" && !seen;
    row.append(state);
    row.prepend(sealIcon(m.chapter, m.site.id));
    pins.append(row);
  }
  checklist.append(pins);
  if (!fromHome) list.append(checklist);
  if (!save.photos.length) {
    const instructions = document.createElement("p");
    instructions.textContent = fromHome ? "Ảnh bạn chụp trong hành trình sẽ hiện ở đây." : world.hasCamera
      ? "Đến góc selfie rồi bấm Chụp."
      : "Máy ảnh ở chiếc ghế trước Dinh Độc Lập.";
    list.prepend(instructions);
    return;
  }
  const grid = document.createElement("div");
  grid.className = "photo-grid";
  list.append(grid);
  for (const key of [...save.photos].reverse()) {
    const name = key.startsWith("lakeside#")
      ? "Bữa ấy bên hồ"
      : (itinerary.find((m) => m.site.id === key.split("#")[0])?.site.name ??
        "Ảnh trên phố");
    const card = document.createElement("button");
    card.className = "entry photo-print";
    card.textContent = name;
    card.disabled = true;
    grid.append(card);
    void getPhoto(key)
      .then((blob) => {
        if (!blob || !card.isConnected) return;
        const display = () => {
          const img = new Image();
          img.alt = name;
          img.src = URL.createObjectURL(blob);
          objectUrls.push(img.src);
          return img;
        };
        card.prepend(display());
        card.disabled = false;
        card.onclick = () => {
          modal("ẢNH TRONG ALBUM", name);
          const picture = display();
          picture.className = "album-enlarged";
          panel.append(picture);
          const download = document.createElement("a");
          download.href = picture.src;
          download.download = name + (blob.type === "image/jpeg" ? ".jpg" : ".png");
          download.textContent = "Lưu ảnh";
          actions(download,button("Về album", fromHome ? openPhotos : album, "primary"));
        };
      })
      .catch(() => {});
  }
}
function openPhotos() {
  modal("ALBUM", "Ảnh đã chụp");
  const list = document.createElement("div");
  panel.append(list);
  photoGallery(list, Boolean(special.querySelector(".sg-intro")));
}
function album() {
  modal("SỔ TAY SÀI GÒN", "Sổ đóng dấu");
  const tabs = document.createElement("div");
  tabs.className = "tabs";
  for (const name of ["Dấu phố", "Món ăn", "Ảnh chụp"]) {
    const b = button(name, () => {
      tab = name;
      album();
    });
    b.setAttribute("aria-selected", String(tab === name));
    tabs.append(b);
  }
  panel.append(tabs);
  const list = document.createElement("div");
  list.className = "collection";
  panel.append(list);
  if (tab === "Ảnh chụp") {
    photoGallery(list);
    return;
  }
  if (tab === "Dấu phố") {
    passport(
      list,
      maps,
      chapters.map((ch) => ch.name),
      bookPage ?? world.chapter,
      save.stamps,
      (m) => {
        bookPage = m.chapter;
        modal(
          save.stamps.includes(m.site.id) ? "DẤU ĐÃ ĐÓNG" : "ĐỊA ĐIỂM CẦN GHÉ",
          m.site.name,
          history[m.site.id] ?? m.site.note,
        );
        panel
          .querySelector("p")
          ?.before(documentaryPhoto(m.site.id, m.site.name));
        if (sources[m.site.id]) panel.append(sourceLink(m.site.id));
        actions(
          button("Về sổ dấu", album),
          ...(save.visited?.includes(m.site.id)
            ? [
                button(
                  "Đến phố",
                  () => enter(m.chapter, m.start + 48),
                  "primary",
                ),
              ]
            : []),
        );
      },
    );
    const route = button("Bản đồ hành trình", map, "passport-route");
    list.append(route);
    return;
  }
  const data = catalogue.flat().filter((s) => s.kind === "food");
  const ids = save.foods;
  let previousChapter = -1;
  for (const s of data) {
    const chapter = catalogue.findIndex((group) => group.includes(s));
    if (chapter >= 0 && chapter > save.unlocked) continue;
    if (chapter >= 0 && chapter !== previousChapter) {
      const heading = document.createElement("h3");
      heading.textContent = chapters[chapter].short;
      heading.prepend(sealIcon(chapter));
      list.append(heading);
      previousChapter = chapter;
    }
    const got = ids.includes(s.id),
      item = document.createElement("div");
    item.className = "entry" + (got ? "" : " empty");
    item.textContent = (got ? "✓ " : "◇ ") + s.name;

    if (got) {
      item.prepend(
        cardPicture(
          catalogue.findIndex((c) => c.includes(s)),
          s,
        ),
      );
    }
    if (got) {
      const desc = document.createElement("small");
      desc.textContent = history[s.id] ?? s.note;
      item.append(desc);
      if (sources[s.id]) item.append(sourceLink(s.id));
    }
    list.append(item);
  }
}
function options() {
  modal("SỔ TAY DU HÀNH", "Cài đặt");
  for (const [key, label] of [
    ["music", "Nhạc nền"],
    ["sound", "Âm thanh thành phố"],
    ["motion", "Hiệu ứng chuyển động"],
  ] as const) {
    const row = document.createElement("label");
    row.className = "setting";
    row.textContent = label;
    row.prepend(icon(key));
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = save[key];
    input.onchange = () => {
      save[key] = input.checked;
      if (key === "music") audio.setMusic(save.music);
      if (key === "motion") stage.classList.toggle("motion-off", !save.motion);
      saveNow();
    };
    row.append(input);
    panel.append(row);
  }
  panel.append(musicCredit());
  actions(button("Xong", close, "primary"), button("Menu", pause));
}
function canVisitLake(pendingStamp?: string) {
  return (
    save.mode === "explore" ||
    save.finished ||
    itinerary.every((m) =>
      objectives(m, catalogue[m.chapter], save).every((o) => o.done >= o.total || (m.site.id === pendingStamp && o.name === "Dấu")),
    )
  );
}
function leaveSpecial() {
  audio.atLake(false, save.music);
  audio.crowd(0);
  audio.nightlife(0);
  stopSpecial?.();
  stopSpecial = undefined;
  special.hidden = true;
  stage.inert = false;
  clearInput();
  last = 0;
  audio.duck(false);
}
function visitLake() {
  if (!canVisitLake()) return;
  const transition = holdScene("Bờ hồ lúc xế chiều");
  close();
  leaveSpecial();
  if (
    save.finished &&
    (save.lakeStep === "complete" ||
      (!save.atLake && save.lakeStep !== "arrival"))
  )
    save.lakeStep = "roam";
  if (["roam","hammock"].includes(save.lakeStep) && !save.photos.includes("lakeside#buoi-chieu") && !save.exportedLakePhoto)
    save.lakeStep = save.lakeFilm ? "group" : "camera";
  const friendsDone = ["guitar","fish"].every(job => save.jobs.includes(job));
  if (save.lakeStep === "camera" && !friendsDone) save.lakeStep = "friends";
  if (save.lakeStep === "friends" && friendsDone) save.lakeStep = "camera";
  save.atLake = true;
  saveNow();
  stage.inert = true;
  special.hidden = false;
  if (save.sound) audio.effect("paper", 0.26);
  audio.atLake(true, save.music);
  stopSpecial = openLake(special, save, {
    firstFrame: transition.reveal,
    shutter: playShutter,
    previousStreet: () => enter(world.chapter, world.x, world.hearts),
    loadFailed: transition.failed,
    nightMix: dark => audio.lakeNight(dark),
    persist: saveNow,
    book: album,
    map,
    settings: options,
    pause,
    photos: openPhotos,
    activityAudio: (active) => {
      if (active) {
        audio.setMusic(false);
        audio.crowd(0);
      } else audio.setMusic(save.music);
    },
    hum: () => audio.hum(),
    voices: (volume) => audio.crowd(save.sound ? volume : 0),
    chime: () => {
      if (save.sound) audio.stamp();
    },
    home: () => {
      leaveSpecial();
      save.atLake = false;
      saveNow();
      openLanding();
    },
    duskSound: () => audio.chirps(),
    leave: () => {
      leaveSpecial();
      save.atLake = false;
      saveNow();
      sync();
      map();
    },
  });
}
function updateRideControl(_near?: Spot) {
  const riding = world.rideLeft > 0,
    wait = world.fuelWait(),
    key = riding ? "Q" : "R";
  const label = riding
    ? "Xuống xe · " + Math.ceil(world.rideLeft) + " s"
    : wait
      ? "Xăng · " + wait + " s"
      : "Lên xe Cúp";
  if (rideShortcut.textContent !== key) rideShortcut.textContent = key;
  if (
    rideText.textContent !== label ||
    rideControl.getAttribute("aria-label") !== label
  ) {
    rideText.textContent = label;
    rideControl.setAttribute("aria-label", label);
    rideControl.title = label + " (" + key + ")";
    by("ride-seconds").textContent = wait && !riding ? String(wait) : "";
    rideControl.classList.toggle("cooling", !riding && wait > 0);
    rideControl.setAttribute("aria-pressed", String(riding));
  }
}
function rideButton() {
  if (world.delivery > 0 || world.hearts <= 0 || activityOpen()) return;
  if (world.rideLeft) {
    world.dismount();
    say("Đã xuống xe.");
  } else if (world.fuelWait()) {
    say("Xe còn " + world.fuelWait() + " giây để hồi xăng.");
    return;
  } else if (world.ride()) {
    if (save.sound) audio.effect("touch");
  }
  updateRideControl();
  saveNow();
}
let cachedQuest = "",
  heardShutter = false;
function updateQuest() {
  const key = [
    locationMap.site.id,
    save.stamps.length,
    save.viewpoints.length,
    save.foods.length,
    save.secrets.length,
    save.jobs.length,
    save.challenges.length,
    save.film,
    world.hasCamera,
  ].join("/");
  if (key === cachedQuest) return;
  cachedQuest = key;
  const q = by("quest");
  q.hidden = false;
  q.replaceChildren();
  const tasks = checklist(locationMap, catalogue[world.chapter], save);
  const completed = tasks.filter(task => task.done >= task.total).length;
  const summary = document.createElement("strong");
  summary.className = "quest-summary";
  summary.textContent = "Tiến độ " + completed + "/" + tasks.length + " ›";
  q.setAttribute("aria-label", "Xem nhiệm vụ · " + completed + "/" + tasks.length + " hoàn thành");
  q.append(summary);
  for (const task of tasks) {
    const el = document.createElement("span");
    el.className = task.done >= task.total ? "checked" : "";
    el.textContent = task.name;
    el.setAttribute("aria-label", task.name + " " + task.done + "/" + task.total);
    el.title = task.name;
    q.append(el);
  }
  by("film-count").textContent = String(save.film);
  by("camera").setAttribute(
    "aria-label",
    "Mở máy ảnh · " + save.film + " kiểu phim",
  );
}
function streetChecklist() {
  modal("HÀNH TRÌNH", locationMap.site.name);
  const list = document.createElement("ul");
  list.className = "street-checklist";
  for (const task of checklist(locationMap, catalogue[world.chapter], save)) {
    const li = document.createElement("li");
    li.classList.toggle("done", task.done === task.total);
    li.textContent = task.name + (task.total > 1 ? " · " + task.done + "/" + task.total : "");
    li.setAttribute("aria-label", task.name + " · " + task.done + "/" + task.total);
    const matching = streetChallenges.find((c) => c.name === task.name);
    const hint =
      matching?.hint ??
      (task.name === "Chụp selfie"
        ? world.hasCamera
          ? "Đứng giữa hai khách chụp ảnh rồi mở máy."
          : "Trên phố có máy ảnh với hai kiểu phim. Tìm mũi tên xanh."
        : task.name === jobNames.cat
          ? "Gặp bà áo tím ở Đường Sách."
          : task.name === jobNames.bin
            ? "Tìm cô áo xanh cạnh thùng rác."
            : task.name === jobNames.dance
              ? "Ghé sân khấu ở Bùi Viện."
              : "");
    if (hint) {
      const small = document.createElement("small");
      small.textContent = hint;
      li.append(small);
    }
    list.append(li);
  }
  panel.append(list);
  actions(button("Đi tiếp", close));
}
by("quest").onclick = streetChecklist;
by("quest").onkeydown = (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    streetChecklist();
  }
};
function missingTasks() {
  return objectives(locationMap, catalogue[world.chapter], save)
    .filter((o) => o.done < o.total)
    .map((o) => o.name);
}
function gate() {
  if (save.mode === "explore") return true;
  const missing = missingTasks();
  if (!missing.length) return true;
  if (!held.has("gate-message")) {
    say("Còn thiếu · " + missing.join(", "), 4);
    held.add("gate-message");
  }
  return false;
}
function stampLandmark(map: LocationMap) {
  const id = map.site.id;
  const fresh = !save.stamps.includes(id);
  const film = fresh ? 6 : world.hasCamera && save.film <= 3 ? 6 - save.film : 0;
  if (fresh) save.stamps.push(id);
  save.film += film;
  saveNow();
  sync();
  imprint = {
    image: makeImprint(map.chapter, id, itinerary.indexOf(map) + 1),
    start: t,
    still: !save.motion || matchMedia("(prefers-reduced-motion: reduce)").matches,
  };
  if (save.sound) audio.imprint();
  if (film) {
    const counter = by(world.hasCamera ? "camera" : "album");
    counter.querySelector(".film-credit")?.remove();
    const credit = document.createElement("span");
    credit.className = "film-credit";
    credit.setAttribute("role", "status");
    credit.textContent = "+" + film + " phim";
    counter.append(credit);
    window.setTimeout(() => credit.remove(), 1550);
  }
  render();
}
function readLandmark() {
  const map = locationMap, site = map.site;
  if (boothMode) {
    modal("MỘT VÒNG Ở BOOTH", site.name,
      boothLanguage === "vi" ? site.note : "The twin towers mark a corner of Paris Commune Square. Take its stamp, then follow the street to the east exit.");
    actions(button(boothLanguage === "vi" ? "Đóng dấu · Đi tiếp" : "Collect stamp · Keep walking", () => {
      close();
      if (!boothRun.stamped) stampLandmark(map);
      boothRun.stamped = true;
      updateBoothBadge(performance.now());
    }, "primary"));
    return;
  }
  modal("SỔ ĐỊA DANH", site.name, history[site.id] ?? site.note);
  readingLandmark = map;
  panel.querySelector("p")?.before(documentaryPhoto(site.id, site.name));
  if (sources[site.id]) panel.append(sourceLink(site.id));
  function afterImprint(action: () => void) {
    close();
    if (imprint) imprint.next = action;
  }
  const buttons = [button("Đi tiếp", close, "primary")];
  buttons.push(button(world.hasCamera ? "Chụp ảnh" : "Tìm máy ảnh",
    () => afterImprint(() => void photo(site))));
  if (canVisitLake(site.id))
    buttons.push(button("Ra bờ hồ", () => afterImprint(visitLake)));
  actions(...buttons);
}
async function playStreetJob(id: Activity) {
  by("stage").querySelector(".fresh-print")?.remove();
  clearInput();
  audio.crowd(0);
  audio.nightlife(0);
  audio.setMusic(false);
  const won = await runActivity(id, {
    hero: save.hero,
    replay: save.jobs.includes(id),
    audio: save.sound,
    motion: save.motion,
    onWin: () => {
      if (!save.jobs.includes(id)) {
        save.jobs.push(id);
        saveNow();
      }
    },
  });
  audio.setMusic(save.music);
  clearInput();
  last = 0;
  if (won) { placeMuop(); sync(); }
}
function eat(s: Spot) {
  modal("MÓN VỈA HÈ", s.name);
  audio.duck(true);
  stopDining = openDining(
    panel,
    s.id,
    () => {
      const fresh = !save.foods.includes(s.id);
      if (fresh) {
        save.foods.push(s.id);
        if (s.id === "food-1-0") awardChallenge(1);
        if (save.sound) audio.stamp();
      }
      close();
      saveNow();
      sync();
      say(fresh ? "Đã đóng dấu món · " + s.name : s.name);
    },
    { muted: !save.sound },
  );
}
function interact() {
  if (
    waitingForScene ||
    activityOpen() ||
    dialog.open ||
    world.delivery > 0 ||
    world.hearts <= 0
  )
    return;
  const s = world.near();
  if (!s) return;
  if (s.kind === "pet") {
    if (disco) return;
    strokes++;
    const line = ["Meo meo", "Ư ư…", "Rừ rừ…", "u ii a i uu ii a i"][strokes - 1];
    catSpeech.textContent = line;
    petSpeechUntil = performance.now() + 1500;
    if (save.sound) audio.tone(460 + strokes * 30, .13, .022, "triangle", 0, 360);
    if (strokes === 4) {
      strokes = 0;
      audio.setMusic(false);
      disco = new MuopDisco(s.x, performance.now(), save.sound && save.music,
        save.motion && !matchMedia("(prefers-reduced-motion: reduce)").matches);
      stage.dataset.disco = "muop";
    }
    return;
  }
  if (s.kind === "job") {
    void playStreetJob(s.id as Activity);
    return;
  }
  if (s.kind === "selfie") {
    void photo(locationMap.site);
    return;
  }
  if (s.kind === "place" || s.kind === "stamp" || s.kind === "bonus") {
    readLandmark();
    return;
  }
  if (s.kind === "ride") {
    rideButton();
    return;
  }
  if (s.kind === "exit") {
    if (boothMode || locationMap !== itinerary[itinerary.length - 1]) crossStreet(1);
    else if (canVisitLake()) visitLake();
    else map();
    return;
  }
  if (s.kind === "food" && !save.foods.includes(s.id)) {
    const order = foodOrder(s);
    modal("QUẦY HÀNG VỈA HÈ", s.name, order.prompt);
    const reply = document.createElement("p");
    reply.setAttribute("role", "status");
    panel.append(reply);
    actions(
      ...order.choices.map((name, i) =>
        button(name, () => {
          if (i === order.correct) eat(s);
          else
            reply.textContent =
              "Cô bán hàng lắc đầu. Thử nhìn lại nguyên liệu trên quầy nhé.";
        }),
      ),
    );
    return;
  }
  if (s.kind === "food") eat(s);
  else if (s.kind === "secret") collect(s);
}
function crossStreet(direction: number) {
  if (boothMode) {
    if (direction > 0 && !held.has("booth-exit-hint")) {
      const result = boothFinish(boothRun, performance.now(), true);
      if (result) finishBooth(result);
      else {
        held.add("booth-exit-hint");
        say(boothLanguage === "vi" ? "Ghé bảng Nhà thờ Đức Bà để đóng dấu trước nhé." : "Collect the Notre-Dame stamp before leaving.", 4);
      }
    }
    return;
  }
  const next = itinerary[itinerary.indexOf(locationMap) + direction];
  if (!next || (direction > 0 && !gate())) return;
  held.delete("gate-message");
  const heading = world.facing,
    lamps = world.lampCount,
    sameChapter = next.chapter === world.chapter;
  const steering = held.has("right")
    ? "right"
    : held.has("left")
      ? "left"
      : undefined;
  saveNow();
  enter(next.chapter, direction > 0 ? next.start + 22 : next.end - 24, 3);
  if (steering) held.add(steering);
  if (sameChapter) world.lampCount = lamps;
  world.facing = heading;
}
function collect(s: Spot) {
  if (!save.secrets.includes(s.id)) {
    save.secrets.push(s.id);
    if (save.sound) audio.effect("paper", .47);
    saveNow();
    sync();
  }
  modal("BƯU THIẾP BÍ MẬT", s.name, history[s.id] ?? s.note);
  panel.querySelector("p")?.before(cardPicture(world.chapter, s));
  if (sources[s.id]) panel.append(sourceLink(s.id));
  actions(button("Đã đọc", close, "primary"));
}
async function photo(chosen?: Spot) {
  if (dialog.open) return;
  if (!world.hasCamera) {
    say("Máy ảnh ở chiếc ghế trước Dinh Độc Lập.", 4);
    return;
  }
  if (save.film <= 0) {
    say("Hết phim. Ghé bảng địa danh để nhận thêm phim.", 4);
    return;
  }
  const site = chosen ?? locationMap.site;
  by("map-banner").hidden=true;
  modal("ỐNG KÍNH BỎ TÚI", site.name);
  dialog.classList.add("viewfinder");
  const preview = document.createElement("canvas");
  preview.id = "selfie-preview";
  preview.tabIndex = 0;
  preview.setAttribute(
    "aria-label",
    "Khung ngắm. Kéo hoặc dùng phím mũi tên để căn ảnh.",
  );
  panel.append(preview);
  try {
    const lens = await viewfinder(
      preview,
      world.hero,
      site,
      world.chapter,
      world.x,
      save.motion,
    );
    if (!preview.isConnected || !dialog.open) return;
    const progress = framingArrows(preview, lens.shift);
    const scale = document.createElement("input");
    scale.type = "range";
    scale.min = ".72";
    scale.max = "1.2";
    scale.step = ".02";
    scale.value = "1";
    scale.setAttribute("aria-label", "Kích thước chân dung");
    scale.oninput = () => lens.zoom(Number(scale.value));
    const label = document.createElement("label");
    label.className = "framing";
    label.append("Cỡ ảnh", scale);
    panel.append(label);
    const shutter = button(
      "Chụp ảnh",
      () => {
        playShutter();
        shutter.disabled = true;
        progress("Đang in ảnh…");
        const snap = document.createElement("canvas"),
          generation = runGeneration;
        snap.width = preview.width;
        snap.height = preview.height;
        snap.getContext("2d")!.drawImage(preview, 0, 0);
        const atSpot = Math.abs(world.x - world.photoX) <= 33,
          framed = lens.framed();
        if (boothMode) {
          boothPhoto = snap;
          boothRun.photographed = true;
          save.film = Math.max(0, save.film - 1);
          showPrint(stage, snap, by("camera"), save.motion);
          close();
          shutterFlash(stage, save.motion);
          sync();
          updateBoothBadge(performance.now());
          return;
        }
        snap.toBlob(async (blob) => {
          if (!blob) {
            shutter.disabled = false;
            progress("");
            return;
          }
          const id =
            site.id +
            "#" +
            Array.from(crypto.getRandomValues(new Uint32Array(2))).join("-");
          try {
            await storePhoto(id, blob);
            if (generation !== runGeneration) return;
            save.film = Math.max(0, save.film - 1);
            save.photos.push(id);
            if (atSpot) {
              if (!hasView(site.id)) save.viewpoints.push(site.id);
            }
            updateQuest();
            saveNow();
            if (preview.isConnected && dialog.open) {
              showPrint(stage, snap, by("camera"), save.motion);
              close();
              shutterFlash(stage, save.motion);
            }
            if (
              site.id === "nharong" &&
              framed &&
              !save.challenges.includes(streetChallenges[4].id)
            )
              awardChallenge(4);
            else say("Đã lưu ảnh " + site.name);
          } catch {
            modal(
              "ẢNH CHỤP",
              site.name,
              "Bộ nhớ ảnh bị hạn chế. Bạn có thể tải bức ảnh này về máy.",
            );
            const a = document.createElement("a");
            const url = URL.createObjectURL(blob);
            objectUrls.push(url);
            a.href = url;
            a.download = site.id + ".png";
            a.className = "primary";
            a.textContent = "Tải ảnh";
            actions(a);
          }
        }, "image/png");
      },
      "primary",
    );
    const pose = poseButton(lens.setPose);

    shutter.textContent = "Chụp";
    shutter.prepend(icon("camera"));
    shutter.setAttribute("aria-label", "Chụp ảnh");
    const flip = button("Đổi bên", () => lens.flip());
    if (boothMode) {
      actions(flip, pose, shutter);
    } else {
      const picker = personalPortrait(image => { lens.setPersonal(image); pose.hidden = Boolean(image); }, value => {
        shutter.disabled = value;
        progress(value ? "Đang tách nền…" : "");
      }, playShutter);
      dialog.addEventListener("close",picker.cancel,{once:true});
      actions(flip, pose, picker.box, shutter);
    }
    preview.focus({ preventScroll: true });
  } catch {
    if (preview.isConnected && dialog.open)
      modal(
        "MÁY ẢNH",
        site.name,
        "Chưa tải được tranh địa danh hoặc chân dung. Hãy mở lại máy ảnh.",
      );
  }
}
function key(code: string, down: boolean) {
  if (dialog.open || !special.hidden || activityOpen()) return;
  if (boothMode && (boothRun.result || !boothRun.deadline || ["settings", "map", "pause", "album"].includes(code))) return;
  if (down) {
    if (!held.has(code)) {
      if (code === "jump") pressed = true;
      if (code === "interact") interact();
      if (code === "photo") void photo();
      if (code === "ride") rideButton();
      if (code === "dismount" && world.rideLeft) rideButton();
      if (code === "settings") options();
      if (code === "map") map();
      if (code === "pause") pause();
      if (code === "album") album();
    }
    held.add(code);
  } else held.delete(code);
}
const codes: Record<string, string> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  Space: "jump",
  ArrowUp: "jump",
  KeyE: "interact",
  KeyC: "photo",
  KeyP: "pause",
  Escape: "pause",
  KeyB: "album",
  KeyR: "ride",
  KeyM: "map",
  KeyQ: "dismount",
  KeyI: "settings",
  ShiftLeft: "sprint",
  ShiftRight: "sprint",
};
addEventListener("keydown", (e) => {
  if (activityOpen()) return;
  if (e.code === "KeyT" && !e.ctrlKey && !e.metaKey && !dialog.open && special.hidden) {
    const tips = by("keys") as HTMLDetailsElement;
    if (!e.repeat) tips.open = !tips.open;
    e.preventDefault();
    return;
  }
  if (e.target instanceof HTMLElement && e.target.closest("#keys summary,.hud-fold") && ["Space","Enter"].includes(e.code)) return;
  if (
    dialog.open &&
    panel.dataset.page === "Tạm dừng" &&
    e.code === "KeyP" &&
    !e.ctrlKey &&
    !e.metaKey
  ) {
    e.preventDefault();
    if (!e.repeat) close();
    return;
  }
  if (
    dialog.open ||
    !special.hidden ||
    !codes[e.code] ||
    e.ctrlKey ||
    e.metaKey
  )
    return;
  e.preventDefault();
  if (!e.repeat) key(codes[e.code], true);

});
addEventListener("keyup", (e) => held.delete(codes[e.code]));
addEventListener("blur", clearInput);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stopDisco();
    audio.crowd(0);
    audio.nightlife(0);
  }
  clearInput();
  last = 0;
  audio.setMusic(save.music);
  if (document.hidden) saveNow();
});
document.addEventListener("pointerdown", (event) => {
  const tips = by("keys") as HTMLDetailsElement;
  if (tips.open && event.target instanceof Node && !tips.contains(event.target)) tips.open = false;
});
for (const b of by("touch").querySelectorAll<HTMLButtonElement>("button[data-key]")) {
  b.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false });
  b.oncontextmenu = (e) => e.preventDefault();
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    key(b.dataset.key!, true);
  };
  b.onlostpointercapture =
    b.onpointerup =
    b.onpointercancel =
      () => held.delete(b.dataset.key!);
}
by("camera").onclick = () => void photo();
window.addEventListener("pagehide", saveNow);
by("pause").onclick = pause;
by("album").onclick = album;
by("settings").onclick = options;
by("ride-button").onclick = () => rideButton();
by("map-open").onclick = map;
function playShutter() {
  if (save.sound) audio.shutter(.82);
}
const firstAudioGesture = new AbortController();
function enableAudio() {
  audio.begin(save.music);
  firstAudioGesture.abort();
}
for (const event of ["pointerup", "click", "keydown"])
  window.addEventListener(event, enableAudio, { capture:true, signal:firstAudioGesture.signal });
by("context").onclick = interact;
function cameraTarget() {
  const width = canvas.width;
  if (world.length - world.start < width)
    return (world.start + world.length - width) * 0.5;
  return Math.max(
    world.start,
    Math.min(world.length - width, world.x - width * 0.37),
  );
}
function paintImprint(x: number, y: number, height: number) {
  if (!imprint) return;
  const age = t - imprint.start;
  const size = Math.min(86, Math.max(38, height * .60));
  const press = imprint.still ? 1 : age < .12 ? 1 + .22 * (1 - age / .12) : 1 - .055 * Math.max(0, 1 - (age - .12) / .14);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, (1.55 - age) / .58));
  ctx.translate(x, y);
  ctx.rotate(-.095);
  ctx.scale(press, press);
  ctx.drawImage(imprint.image, -size / 2, -size / 2, size, size);
  ctx.restore();
}
function render() {
  const ground = Math.round(
    canvas.height * (canvas.height > canvas.width ? 0.8 : 0.81),
  );
  ctx.imageSmoothingEnabled = false;
  const sceneTime = !save.motion
    ? 0
    : locationMap.theme === "neon"
      ? audio.danceClock(t)
      : t;
  drawScene(
    ctx,
    canvas.width,
    canvas.height,
    Math.round(cam),
    ground,
    world.chapter,
    sceneTime,
    [locationMap.site],
    world.x,
    locationMap.site.x,
    showTree,
    imprint ? paintImprint : undefined,
  );
  drawForeground(
    ctx,
    canvas.width,
    canvas.height,
    cam,
    ground,
    world.chapter,
    save.motion ? t : 0,
    world.x,
    showTree,
  );
  streetDetails(
    ctx,
    locationMap,
    cam,
    ground,
    canvas.width,
    sceneTime,
    world.shopfronts,
    (x, r) => world.clearFootprint(x, r),
  );
  const streetJob = world.spots.find((s) => s.kind === "job");
  if (streetJob) {
    const x = streetJob.x - cam,
      pose = save.motion ? Math.floor(t * 0.8) % 2 : 0;
    const helpers = lookup("scene-helpers"),
      props = lookup("scene-props");
    if (!save.jobs.includes(streetJob.id)) {
      const mx = Math.round(x - 22), my = ground - 68 + Math.round(Math.sin(sceneTime*2));
      ctx.fillStyle = "#513741"; ctx.fillRect(mx-4,my,9,10);
      ctx.fillStyle = "#ffda79"; ctx.fillRect(mx-3,my-1,7,10); ctx.fillRect(mx-1,my+9,2,2);
      ctx.fillStyle = "#694227"; ctx.fillRect(mx,my+1,1,4); ctx.fillRect(mx,my+6,1,1);
    }
    if (streetJob.id === "cat" || streetJob.id === "bin") {
      const row = streetJob.id === "cat" ? 0 : 1;
      if (helpers)
        ctx.drawImage(
          helpers,
          pose * 96,
          row * 96,
          96,
          96,
          Math.round(x - 43),
          ground - 57,
          40,
          44,
        );
      if (row === 1 && props) {
        const stand = save.jobs.includes("bin");
        ctx.drawImage(
          props,
          (stand ? 0 : 1) * 128,
          128,
          128,
          128,
          x + 4,
          ground - 33,
          31,
          26,
        );
      }
      if (row === 0 && props && save.jobs.includes("cat"))
        ctx.drawImage(props, 128, 0, 128, 128, x + 5, ground - 25, 21, 20);
    } else {
      const dancer = lookup(
        "venue-dance" + (save.motion ? Math.floor(t * 3) % 4 : 0),
      );
      if (dancer) ctx.drawImage(dancer, x - 34, ground - 55, 27, 43);
    }
  }
  photoVisitors(
    ctx,
    locationMap.site.id,
    world.photoX - cam,
    ground,
    save.motion ? t : 0,
    world.photoGuests,
    Math.abs(world.x - world.photoX),
  );
  const top = useCanvasLighting ? 0 : Math.max(0, ground - 174);
  if (
    figures.width !== canvas.width ||
    figures.height !== canvas.height - top
  ) {
    figures.width = canvas.width;
    figures.height = canvas.height - top;
  }
  figureCtx.imageSmoothingEnabled = false;
  figureCtx.clearRect(0, 0, figures.width, figures.height);
  figureCtx.save();
  figureCtx.translate(0, -top);
  world.draw(
    figureCtx,
    canvas.width,
    canvas.height,
    Math.round(cam),
    ground,
    t,
  );
  figureCtx.restore();
  shadeEntities(
    figureCtx,
    canvas.width,
    figures.height,
    cam,
    ground - top,
    world.chapter,
    save.motion ? t : 0,
    world.x,
    showTree,
  );
  if (locationMap.theme === "neon") {
    const light = figureCtx.createLinearGradient(0, 0, figures.width, 0);
    for (let x = 0; x <= figures.width + 12; x += 12) {
      const phase =
        (x + cam) * 0.031 + (save.motion ? Math.sin(t * 2) * 0.28 : 0);
      light.addColorStop(
        Math.min(1, x / figures.width),
        Math.cos(phase) > 0.3
          ? "#ed6f9850"
          : Math.cos(phase) < -0.35
            ? "#7169d95a"
            : "#36406d57",
      );
    }
    figureCtx.save();
    figureCtx.globalCompositeOperation = "source-atop";
    figureCtx.fillStyle = light;
    figureCtx.fillRect(0, 0, figures.width, figures.height);
    figureCtx.restore();
  }
  if (!useCanvasLighting) ctx.drawImage(figures, 0, top);
  const front = useCanvasLighting ? figureCtx : ctx;
  if (save.motion)
    drawAir(front, canvas.width, canvas.height, ground, cam, world.chapter, t);

  drawStreetLife(
    front,
    canvas.width,
    Math.round(cam),
    ground,
    world.chapter,
    save.motion ? t : 0,
  );
  for (const spot of world.spots) {
    const distance = Math.abs(spot.x - world.x);
    if (
      !["food", "job"].includes(spot.kind) ||
      distance > 94 ||
      world.rideLeft
    )
      continue;
    const done =
      spot.kind === "selfie"
        ? hasView(locationMap.site.id)
        : spot.kind === "job"
          ? save.jobs.includes(spot.id)
          : save.foods.includes(spot.id);
    if (done) continue;
    const x = Math.round(spot.x - cam),
      y = ground + spot.y - 2,
      pulse = save.motion ? (1 + Math.sin(t * 2.6)) * 0.5 : 0.65;
    front.save();
    front.globalAlpha = (1 - distance / 150) * (0.45 + 0.47 * pulse);
    front.fillStyle = spot.kind === "selfie" ? "#eec77c" : "#9be5bd";
    front.beginPath();
    front.ellipse(x, y, 20 + 3 * pulse, 3, 0, 0, Math.PI * 2);
    front.fill();
    front.strokeStyle = front.fillStyle;
    front.lineWidth = 2;
    for (const side of [-1, 1]) {
      const k = x + side * (22 + pulse * 3);
      front.beginPath();
      front.moveTo(k, y - 18);
      front.lineTo(k, y - 25);
      front.lineTo(k - side * 5, y - 25);
      front.stroke();
    }
    front.restore();
  }
  if (world.bikeGlow > 0) {
    const bx = world.x - cam;
    front.strokeStyle = "#ffe391";
    front.globalAlpha = save.motion
      ? 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 8))
      : 1;
    front.lineWidth = 1.5;
    front.beginPath();
    front.ellipse(bx, ground - 6, 24, 7, 0, 0, Math.PI * 2);
    front.stroke();
    front.globalAlpha = 1;
  }
  if (disco) disco.draw(front, canvas.width, canvas.height, ground, cam, lookup("scene-oiia"));
  world.drawPickupArrows(front, canvas.width, cam, ground, save.motion ? t : 0);
  world.drawWarnings(
    front,
    canvas.width,
    cam,
    ground,
    save.motion,
    contextButton.hidden,
  );
}
const contextButton = by<HTMLButtonElement>("context");
const trip = stage.querySelector<HTMLElement>(".trip-hud")!;
bindHudFold(trip, trip.querySelector<HTMLElement>(".location")!);
new ResizeObserver(() => {
  stage.style.setProperty("--map-title-y", by("hud").getBoundingClientRect().bottom + 8 + "px");
}).observe(by("hud"));
function hint(near: Spot | undefined) {
  const focus = near;
  const scale = stageWidth / canvas.width, sy = stageHeight / canvas.height;
  const ground = Math.round(canvas.height * (canvas.height > canvas.width ? .8 : .81));
  catSpeech.hidden = focus?.kind !== "pet" || performance.now() >= petSpeechUntil;
  if (!catSpeech.hidden && focus) {
    catSpeech.style.left = Math.round((focus.x - cam)*scale) + "px";
    catSpeech.style.top = Math.round((ground + focus.y - 23)*sy) + "px";
  }
  if (!focus || (disco && focus.kind === "pet") || world.hearts <= 0 || world.rideLeft) {
    contextButton.hidden = true;
    lastNear = "";
    return;
  }
  const lens = focus.kind === "selfie";
  contextButton.classList.toggle("lens-hit", lens);
  const touch = stage.classList.contains("touch-layout");
  const key = focus.id + ":" + world.hasCamera + ":" + world.stamped.includes(focus.id) + ":" + touch;
  if (lastNear !== key) {
    lastNear = key;
    const name = lens ? "Selfie" : focus.kind === "pet" ? "Vuốt" : focus.kind === "food" ? "Ăn thử"
      : ["stamp","bonus","place"].includes(focus.kind) ? (boothMode && boothLanguage === "en" ? "Collect stamp" : save.stamps.includes(focus.id) ? "Đọc thẻ" : "Đóng dấu")
      : focus.kind === "job" ? (({cat:"Hỏi thăm bà Sáu",bin:"Hỏi chuyện cô Tư",dance:"Trò chuyện với Vy"} as Record<string,string>)[focus.id] ?? focus.name)
      : focus.kind === "ride" ? "Lên xe Cúp" : focus.kind === "exit" ? (boothMode ? (boothLanguage === "vi" ? "Về đích" : "Finish") : "Sang phố") : focus.name;
    contextButton.textContent = (touch ? "" : "[E] ") + (lens && touch ? "Chụp" : name);
    if (lens && touch) contextButton.prepend(icon("camera"));
    contextButton.setAttribute("aria-label", lens ? (world.hasCamera ? "Chụp selfie" : "Tìm máy ảnh") : contextButton.textContent);
    contextButton.dataset.action = "yes";
    contextButton.removeAttribute("aria-disabled");
    contextButton.tabIndex = 0;
    contextButton.hidden = false;
  }
}
let stride = 0,
  stepNumber = 0;
let lastAmbience = -Infinity;
let wheelsWithinEarshot = false, nextWheelPass = 0;
function frame(ts: number) {
  if (boothMode && boothRun.deadline && !boothRun.result) {
    const result = boothFinish(boothRun, ts, false);
    if (result) finishBooth(result);
    updateBoothBadge(ts);
  }
  if (strokes && (world.near()?.kind !== "pet" || world.rideLeft || !special.hidden || dialog.open || activityOpen())) strokes=0;
  if (disco && (disco.finished(ts) || !special.hidden || dialog.open || activityOpen() || document.hidden)) stopDisco();
  const delta = last ? Math.max(0, Math.min((ts - last) / 1000, 0.08)) : 0;
  last = ts;
  if (
    special.hidden &&
    !dialog.open &&
    !activityOpen() &&
    !document.hidden &&
    !waitingForScene
  ) {
    t += delta;
    if (imprint && t - imprint.start >= 1.55) {
      const next = imprint.next;
      imprint = undefined;
      if (next) { next(); requestAnimationFrame(frame); return; }
    }
    {
      const beforeX = world.x,
        wasGrounded = world.grounded;
      accum += delta;
      while (accum >= 1 / 60) {
        world.step(1 / 60, {
          dir: Number(held.has("right")) - Number(held.has("left")),
          jump: held.has("jump"),
          sprint: held.has("sprint"),
          pressed,
        });
        pressed = false;
        accum -= 1 / 60;
      }
      if (save.sound) {
        if (wasGrounded && !world.grounded && world.vy < 0)
          audio.effect("step2", 0.25, 1.23);
        if (!wasGrounded && world.grounded) audio.effect("step1", 0.43, 0.86);
        if (world.grounded && !world.rideLeft && world.hearts > 0)
          stride += Math.abs(world.x - beforeX);
        if (stride >= 32) {
          stride %= 32;
          audio.effect("step" + (stepNumber++ % 4), 0.3);
        }
      }
      const photoDistance = Math.abs(world.x - world.photoX);
      if (photoDistance < 65 && !heardShutter && save.sound) {
        audio.shutter(0.16);
        heardShutter = true;
      }
      if (photoDistance > 105) heardShutter = false;

      if (ts - lastAmbience >= 80) {
        lastAmbience = ts;
        const venueDistance = Math.abs(world.x - locationMap.site.x);
        const near = lightWheelsNear(world.x, world.chapter, t);
        if (near && !wheelsWithinEarshot && save.sound && ts >= nextWheelPass) {
          audio.effect("wheel", .012);
          nextWheelPass = ts + 4500;
        }
        wheelsWithinEarshot = near;
        audio.nightlife(
          save.music && locationMap.theme === "neon"
            ? 0.09 * Math.max(0, 1 - venueDistance / 350)
            : 0,
        );
      }
      for (const item of world.takePickups()) {
        if (item.kind === "camera") {
          save.film += 2;
          save.cameraStops.push(item.id);
          if (item.id === "may-anh") awardChallenge(0);
          if (save.sound) audio.stamp();
          say("Nhặt máy ảnh · +2 kiểu phim · [C] chụp ảnh.", 4);
        } else {
          if (!save.secrets.includes(item.id)) collect(item);
        }
        saveNow();
        sync();
      }
      for (const event of world.takeEvents()) {
        if (event === "ram" && save.sound) audio.effect("hurt", 0.42, 1.3);
        if (event === "hurt") {
          if (save.sound) audio.effect("hurt", 0.58, 0.93);
          saveNow();
          sync();
          const msg =
            world.lastHit === "dog"
              ? "Chó vồ · choáng một chút"
              : world.lastHit === "thief"
                ? "Vèo! Ai vừa sượt qua túi mình?"
                : "Va chạm · nghỉ một nhịp";
          say(world.hearts ? msg : "Xe cứu thương đang đến…", 1.5);
        }
        if (event === "rescue") {
          const previous =
            boothMode ? locationMap : itinerary[Math.max(0, itinerary.indexOf(locationMap) - 1)];
          enter(previous.chapter, previous.start + (boothMode ? 48 : 116), 3);
          world.startDelivery();
          say("Xe cứu thương · " + previous.site.name + " · đã hồi 3 tim.", 3);
          break;
        }
        if (event === "thiefWarning")
          say("Coi chừng! Kẻ giật túi đang lấy đà.", 1.5);
        if (event === "riverLights") awardChallenge(2);
        if (event === "dodgedThief" && world.chapter === 3) awardChallenge(3);
        if (event === "bark") say("Chó đuổi! Nhảy lên bậc.");
        if (event === "ram") say("Đã vượt chướng ngại!");
        if (event === "fuel") {
          saveNow();
          say("Hết xăng · 60 giây nữa có thể lấy xe.");
        }
      }
      if (
        world.hearts > 0 &&
        world.x >= world.length - 14 &&
        (held.has("right") || (world.rideLeft > 0 && world.facing > 0))
      ) {
        if (locationMap !== itinerary[itinerary.length - 1]) crossStreet(1);
        else if (!held.has("last-edge")) {
          held.add("last-edge");
          if (canVisitLake()) visitLake();
          else {
            gate();
            say("Hoàn thành các mục còn thiếu để đến bờ hồ.", 4);
          }
        }
      } else {
        held.delete("last-edge");
        if (
          world.hearts > 0 &&
          world.x <= world.start + 12 &&
          (held.has("left") || (world.rideLeft > 0 && world.facing < 0)) &&
          locationMap !== itinerary[0]
        )
          crossStreet(-1);
      }
      const fullStamina = world.stamina >= 0.998;
      if (staminaBar.hidden !== fullStamina) staminaBar.hidden = fullStamina;
      if (!fullStamina && staminaBar.value !== world.stamina)
        staminaBar.value = world.stamina;
      const near = world.near();
      updateRideControl(near);
      updateQuest();
      const target = cameraTarget();
      cam +=
        Math.abs(target - cam) > canvas.width
          ? target - cam
          : (target - cam) * (1 - Math.exp(-delta * 11));
      if (world.x < world.length - 50) {
        held.delete("gate-message");
        held.delete("booth-exit-hint");
      }
      hint(near);
      const playerLeft = ((world.x - cam) * stageWidth) / canvas.width;
      const playerTop =
        ((canvas.height * (canvas.height > canvas.width ? 0.8 : 0.81) +
          world.y) *
          stageHeight) /
        canvas.height;
      if (!fullStamina) {
        staminaBar.style.left = playerLeft + "px";
        staminaBar.style.top =
          playerTop - (50 * stageHeight) / canvas.height + "px";
      }
      stage.classList.toggle("riding", world.rideLeft > 0);
      if (world.rideLeft > 0 && !stage.classList.contains("touch-layout")) {
        rideControl.style.setProperty("--rider-x", playerLeft + "px");
        rideControl.style.setProperty("--rider-y", playerTop + 7 + "px");
      }
    }
    if (!waitingForScene && special.hidden) render();
  }
  if (toastUntil && performance.now() > toastUntil) {
    by("toast").textContent = "";
    toastUntil = 0;
  }
  requestAnimationFrame(frame);
}
if (import.meta.env.DEV || new URLSearchParams(location.search).has("qa"))
  Object.assign(window, {
    __sg: {
      get world() {
        return world;
      },
      get save() {
        return save;
      },
      interact,
      setChapter: (n: number) => enter(Math.min(4, Math.max(0, n))),
      get location() {
        return locationMap;
      },
      get itinerary() {
        return itinerary;
      },
      setLocation: (id: string) => {
        const m = itinerary.find((m) => m.site.id === id);
        if (m) return enter(m.chapter, m.site.x);
      },
      render,
    },
  });
function startStreet(hero: typeof save.hero,
  transition = holdScene("Đang sang phố…"), movement?: WalkingInput) {
  const firstArrival = !save.started;
  leaveSpecial();
  save.hero = hero;
  if (save.hearts === 0) {
    const prev =
      itinerary[
        Math.max(0, itinerary.indexOf(mapAt(save.chapter, save.x)) - 1)
      ];
    enter(prev.chapter, prev.start + 116, 3, transition);
  } else enter(save.chapter, save.x, save.hearts, transition);
  if (firstArrival && save.motion) world.enterFromLeft(world.x - cam + 24);
  if (save.atLake && canVisitLake()) visitLake();
  else if (movement) continueWalk(movement);
}

function continueWalk({ direction, pointer }: WalkingInput) {
  if (pointer !== undefined) {
    try { stage.setPointerCapture(pointer); } catch { return; }
    // The finger is still down on the old controls. Track its remaining gesture
    // until lift, when the street controls can take the next touch normally.
    const gesture = new AbortController();
    const release = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      if (direction) held.delete(direction);
      gesture.abort();
    };
    stage.addEventListener("lostpointercapture", release, { signal: gesture.signal });
  }
  if (direction) held.add(direction);
}

function leaveTrial(hero: typeof save.hero,
  movement: () => WalkingInput | undefined) {
  const next = itinerary[0];
  const transition = holdScene(next.site.name, "curtain", save.motion);
  const cross = () => Promise.all([prepareStreet(next), transition.covered])
    .then(() => {
      if (transition.current()) startStreet(hero, transition, movement());
    })
    .catch(() => transition.failed(cross));
  void cross();
}

fit();
function openLanding(newJourney = false) {
  audio.titleScore(save.music);
  const transition = holdScene("Đang mở sổ Sài Gòn…");
  stage.inert = true;
  special.hidden = false;
  const prepare = () => Promise.all([
    document.fonts.load("18px VT323"),
    sharedStreetArt(),
    ...["scene-sky","scene-props","scene-terminal","cloud-0","cloud-1",portraitId("Dũng"),portraitId("Trang")].map(loadPainting),
  ]).then(() => {
    if (!transition.current()) return;
    mount();
    if (newJourney || !save.started) {
      const first = itinerary[0];
      void prepareStreet(first).then(() => {
        if (!transition.current() || streetStarted || !stage.inert) return;
        // Prime the real street canvases behind the title. This includes the first
        // shader draw, sprite rasters and paving tiles without advancing the save.
        if (special.querySelector('.sg-intro[data-mode="practice"]')) return;
        locationMap = first;
        layoutStreet(first, save.x);
        cam = cameraTarget();
        render();
      }).catch(() => {});
    }
  }).catch(() => transition.failed(prepare));
  function mount() {
    stopSpecial = openIntro(special, {
      onFirstFrame: transition.reveal,
      newJourney,
      returning: save.started,
      hero: save.hero,
      shutter: playShutter,
      sound: save.sound,
      motion: save.motion,
      onStart: leaveTrial,
      onResume: startStreet,
      onRestart: confirmRestart,
      onAlbum: openPhotos,
      mode: save.mode,
      onMode: (mode) => {
        save.mode = mode;
      },
    });
  }
  void prepare();
}
function updateBoothBadge(now: number) {
  if (!boothBadge) return;
  const seconds = boothSeconds(boothRun, now);
  const direction = boothDirection(boothRun.stamped, world.x, locationMap.site.x);
  const state = [seconds, boothLanguage, boothRun.stamped, boothRun.photographed, direction].join(":");
  if (boothBadgeState === state) return;
  boothBadgeState = state;
  const vi = boothLanguage === "vi";
  boothBadge.querySelector("strong")!.textContent = (vi ? "Còn " : "Time ") + seconds + "s";
  const goals = vi ? { finish:"Về đích →", interact:"Lấy dấu ngay đây", right:"Tìm bảng dấu →", left:"← Bảng dấu" } : { finish:"Finish →", interact:"Collect stamp here", right:"Stamp sign →", left:"← Stamp sign" };
  boothBadge.querySelector("b")!.textContent = goals[direction];
  boothBadge.querySelector("span")!.textContent =
    (vi ? "Dấu " : "Stamp ") + (boothRun.stamped ? "1" : "0") + "/1 · " +
    (vi ? "Ảnh " : "Photo ") + (boothRun.photographed ? "1" : "0");
}

function boothExitLink() {
  const link = document.createElement("a");
  link.className = "secondary";
  link.href = new URL(".", location.href).href;
  link.textContent = boothLanguage === "vi" ? "Chơi game đầy đủ ↗" : "Play the full game ↗";
  return link;
}

function boothTitle() {
  const vi = boothLanguage === "vi";
  modal(vi ? "MỘT VÒNG SÀI GÒN · LƯỢT BOOTH" : "A LAP AROUND SAIGON · BOOTH RUN",
    vi ? "Một vòng Nhà thờ Đức Bà" : "A lap around Notre-Dame",
    vi ? "Đi hết map Nhà thờ Đức Bà trong 90 giây. Ghé bảng địa danh lấy một con dấu, chụp ảnh nếu thích, rồi về đích bên phải." : "Explore the original Notre-Dame map in 90 seconds. Collect the landmark stamp, take an optional photo, and reach the exit to the right.");
  const tips = document.createElement("p");
  tips.className = "booth-steps";
  tips.textContent = vi ? "← → Đi bộ · E Tương tác · C Máy ảnh. Trên điện thoại, dùng các nút trên màn hình." : "← → Walk · E Interact · C In-game camera. On a phone, use the on-screen controls.";
  panel.append(tips);
  const lang = button(vi ? "English" : "Tiếng Việt", () => {
    boothLanguage = vi ? "en" : "vi";
    boothTitle();
  });
  actions(button(vi ? "Bắt đầu lượt chơi" : "Start the route", beginBooth, "primary"),lang);
  panel.querySelector(".actions")!.append(boothExitLink());
  panel.querySelector<HTMLButtonElement>(".actions button")?.focus();
  panel.querySelector<HTMLButtonElement>(".close")!.hidden = true;
}

function beginBooth() {
  const map = itinerary.find(m => m.site.id === BOOTH_MAP)!;
  boothPhoto = undefined;
  boothRun = createBoothRun();
  if (boothBadge) boothBadge.hidden = false;
  updateBoothBadge(performance.now());
  runGeneration++;
  readingLandmark = undefined;
  Object.assign(save, { started:false, atLake:false, mode:"explore",
    chapter:map.chapter, x:map.start+48, camera:true, film:3, stamps:[], photos:[], viewpoints:[],
    rideLeft:0, fuelReadyAt:0, music:false, sound:false });
  leaveSpecial();
  enter(map.chapter, map.start+48, 3, holdScene(map.site.name, "curtain", save.motion));
}

function finishBooth(result: BoothResult) {
  if (boothRun.result) return;
  boothRun.result = result;
  clearInput();
  if (boothBadge) boothBadge.hidden = true;
  const vi = boothLanguage === "vi";
  const stamp = boothRun.stamped ? 1 : 0;
  const photoTaken = boothRun.photographed ? 1 : 0;
  readingLandmark = undefined;
  close();
  modal(vi ? "CHUYẾN ĐI KHÉP LẠI" : "THE END OF THE ROUTE",
    result === "finished" ? (vi ? "Đã về đích!" : "You made it!") : (vi ? "Hết giờ" : "Time is up"),
    vi ? `Dấu địa danh: ${stamp}/1 · Ảnh: ${photoTaken}. Mời người tiếp theo bắt đầu một lượt mới.` : `Landmark stamps: ${stamp}/1 · Photos: ${photoTaken}. Pass the game to the next visitor.`);
  if (boothPhoto) {
    boothPhoto.className = "booth-souvenir";
    boothPhoto.setAttribute("aria-label", vi ? "Ảnh vừa chụp trong game" : "The photo from this round");
    panel.append(boothPhoto);
  }
  actions(button(vi ? "Chơi lại" : "Play again", beginBooth, "primary"));
  panel.querySelector(".actions")!.append(boothExitLink());
  panel.querySelector<HTMLButtonElement>(".actions button")?.focus();
  panel.querySelector<HTMLButtonElement>(".close")!.hidden = true;
}

function openStreetBooth() {
  stage.dataset.booth = BOOTH_MAP;
  stage.inert = true;
  save.music = false;
  save.sound = false;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) save.motion = false;
  boothBadge = document.createElement("div");
  boothBadge.id = "street-booth-status";
  boothBadge.hidden = true;
  boothBadge.innerHTML = "<small>BOOTH RUN</small><strong></strong><span></span><b></b>";
  stage.append(boothBadge);
  holdScene("Một vòng Nhà thờ Đức Bà", "curtain", false).reveal();
  boothTitle();
}
if (boothMode) openStreetBooth();
else openLanding();
requestAnimationFrame(frame);
