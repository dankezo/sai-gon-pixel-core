import { restartSave } from "./save";
import { passport, documentaryPhoto } from "./passport";
import { create as makeStick } from "nipplejs";
import { openIntro } from "./intro";
import { openDining } from "./dining";
import { openLake } from "./lake";
import { musicCredit } from "./music-credit";
import "./style.css";
import "./pixel.css";
import "./hud.css";
import { locationMaps, type LocationMap } from "./locations";
import { streetDetails, photoVisitors, loadStreetCast } from "./venues";
import { drawStreetLife, installTraffic } from "./streetlife";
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
  type Spot,
} from "./world";
import {
  framingArrows,
  showPrint,
  portraitId,
  shutterFlash,
  viewfinder,
} from "./selfie";
import { sealIcon } from "./seals";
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
for (const type of ["flowers", "scooter"] as const) {
  void loadPainting("traffic-" + type)
    .then((image) => installTraffic(type, image))
    .catch(() => {});
}
const dialog = by<HTMLDialogElement>("modal"),
  panel = by("modal-inner"),
  stage = by("stage");
const rideControl = by("ride-button"),
  rideText = by("ride-label"),
  rideShortcut = by("ride-key"),
  staminaBar = by<HTMLProgressElement>("stamina");
const save = load(),
  audio = new CityAudio();
for (const hero of ["Dũng", "Trang"] as const) {
  void loadPainting(hero === "Dũng" ? "actors-dung" : "actors-trang")
    .then((sheet) => setStreetPortrait(hero, sheet))
    .catch(() => {});
}
const catalogue = chapters.map((_, i) => new World(i, "Dũng").spots);
const maps = locationMaps(
  catalogue,
  chapters.map((_, i) => new World(i, "Dũng").length),
);
const itinerary = maps.flat();
const landmarks = (chapter: number) => maps[chapter].map(m => m.site);
const hasView = (id: string) => save.viewpoints.includes(id);
const souvenirSite = (s: Spot) => s.kind === "place" || s.kind === "selfie";
function keepSouvenir(s: Spot) {
  if (!souvenirSite(s) || save.stamps.includes(s.id)) return false;
  save.stamps.push(s.id);
  return true;
}
for (const m of itinerary) if (hasView(m.site.id)) keepSouvenir(m.site);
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
let bannerTimer = 0;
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
  itinerary.filter(m => save.stamps.includes(m.site.id)).length;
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
let joystick: ReturnType<typeof makeStick> | undefined;
let pressed = false;
function clearInput() {
  held.clear();
  pressed = false;
  accum = 0;
}
function saveNow() {
  if (!streetStarted) return;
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
    if (save.sound) audio.effect("touch", 0.23);
    cb();
  };
  return b;
}
function stopMeal() {
  stopDining?.();
  stopDining = undefined;
  if (!save.atLake) audio.duck(false);
}
function close() {
  stopMeal();
  dialog.close();
  clearInput();
  canvas.focus({ preventScroll: true });
}
function modal(kicker: string, title: string, body = "") {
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
  dialog.classList.remove("viewfinder");
  panel.classList.toggle("stamped", kicker === "ĐÃ ĐÓNG DẤU");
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
  close();
});
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) close();
});
function actions(...buttons: HTMLElement[]) {
  const a = document.createElement("div");
  a.className = "actions";
  a.append(...buttons);
  panel.append(a);
}
function sync() {
  const n = world.chapter;
  by("camera").hidden = !world.hasCamera;
  by("hearts").textContent =
    "♥".repeat(world.hearts) + "♡".repeat(3 - world.hearts);
  by("hearts").setAttribute("aria-label", world.hearts + " trên 3 tim");
  updateQuest();
  by("chapter-seal").replaceChildren(sealIcon(n, locationMap.site.id));
  by("chapter-no").textContent =
    "CHƯƠNG 0" + (n + 1) + "   ·   " + locationMap.time;
  by("scene-label").textContent = locationMap.site.name;
  const required = landmarks(n);
  by("stamp-count").textContent = totalStamps() + "/" + itinerary.length;
  by("album").setAttribute("aria-label", "Sổ đóng dấu · " + totalStamps() + " trên " + itinerary.length + " dấu phố");
  by("fill").style.width =
    (100 * required.filter((s) => save.stamps.includes(s.id)).length) /
      required.length +
    "%";
  decorate();
  fit();
  lastNear = "?";
}
let stageWidth = 0, stageHeight = 0;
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
  by("touch").hidden = !touch;
  by("keys").hidden = touch;
  const stickMode = touch && save.controls === "stick";
  by("stick").hidden = !stickMode;
  by("arrows").hidden = stickMode;
  if (stickMode && !joystick) {
    joystick = makeStick({
      zone: by("stick"),
      mode: "static",
      size: 55,
      position: { left: "50%", top: "50%" },
      color: "#ffcc81",
      lockX: true,
    });
    joystick.on("move", (event) => {
      held.delete("left");
      held.delete("right");
      const dx = event.data.vector.x;
      if (Math.abs(dx) > 0.18 && !dialog.open && special.hidden)
        held.add(dx < 0 ? "left" : "right");
    });
    joystick.on("end", () => {
      held.delete("left");
      held.delete("right");
    });
  } else if (!stickMode && joystick) {
    joystick.destroy();
    joystick = undefined;
  }
}
new ResizeObserver(fit).observe(stage);
function enter(
  n: number,
  x = 116,
  hearts = n === world.chapter && mapAt(n, x).site.id === world.mapId
    ? world.hearts
    : 3,
) {
  streetStarted = true;
  locationMap = mapAt(n, x);
  const m = locationMap;
  if (!save.visited!.includes(m.site.id)) save.visited!.push(m.site.id);
  world = new World(n, save.hero, x);
  world.useMap(m.site.id, m.start, m.end, m.site.x);
  stage.dataset.location = m.site.id;
  stage.dataset.theme = m.theme;
  const generation = ++entryGeneration;
  waitingForScene = true;
  by("context").hidden = true;
  lastNear = "";
  titleCard(m);
  world.hearts = Math.max(1, Math.min(3, hearts));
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
  const treeArt = ["tree", "tamarind"].flatMap((tree) =>
    ["east", "west", "top", "wood"].map((part) =>
      loadPainting(tree + n + "-" + part),
    ),
  );
  void Promise.allSettled([
    loadScene(m.site.id),
    loadStreetCast(m.theme),
    ...treeArt,
    loadPainting("tree-grove"),
  ]).then((results) => {
    if (generation !== entryGeneration) return;
    waitingForScene = false;
    if (results[0].status === "rejected")
      say("Chưa tải đủ cảnh " + m.site.name);
  });
  const index = itinerary.indexOf(m);
  const ahead = () => {
    for (const next of itinerary.slice(index + 1, index + 3))
      void loadScene(next.site.id).catch(() => {});
  };
  if ("requestIdleCallback" in window)
    window.requestIdleCallback(ahead, { timeout: 1400 });
  else setTimeout(ahead, 450);
  clearInput();
  close();
  sync();
  saveNow();
}
function confirmRestart() {
  modal(
    "HÀNH TRÌNH MỚI",
    "Chơi lại từ đầu?",
    "Dấu phố và album của lượt này sẽ được làm mới.",
  );
  actions(
    button("Quay lại", close),
    button(
      "Bắt đầu lại",
      () => {
        streetStarted = false;
        restartSave();
        window.location.reload();
      },
      "primary",
    ),
  );
}
function pause() {
  modal(
    "SỔ TAY DU HÀNH",
    "Tạm dừng",
    chapters[world.chapter].name + " · " + totalStamps() + "/" + itinerary.length + " dấu phố",
  );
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
    el.disabled = !seen;
    const status = document.createElement("small");
    status.textContent = seen ? "Đã ghé · quay lại" : "Chưa ghé";
    el.append(status);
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
  if (n <= save.unlocked)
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
    if (i <= save.unlocked) thumb.append(cardPicture(i, stops[0]));
    row.setAttribute(
      "aria-label",
      ch.name +
        " · " +
        count +
        "/" +
        stops.length +
        (i > save.unlocked ? " · chưa ghé" : ""),
    );
    row.disabled = i > save.unlocked;
    panel.append(row);
  });
  const lake = button(
    "Bờ hồ lúc xế chiều · " +
      (canVisitLake() ? "Đến bãi cát" : "Còn thiếu " + (itinerary.length - totalStamps()) + " dấu"),
    () => visitLake(),
    "row-btn",
  );
  const seal = sealIcon(5),
    thumb = document.createElement("span");
  seal.classList.add("route-seal");
  thumb.className = "route-thumb";
  lake.prepend(thumb, seal);
  lake.disabled = !canVisitLake();
  if (!lake.disabled)
    void loadPainting("lake-camp")
      .then((img) => {
        const preview = img.cloneNode() as HTMLImageElement;
        preview.alt = "";
        thumb.append(preview);
      })
      .catch(() => {});
  panel.append(lake);
}
function photoGallery(list: HTMLElement) {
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
    row.disabled = !seen;
    row.append(state);
    row.prepend(sealIcon(m.chapter, m.site.id));
    pins.append(row);
  }
  checklist.append(pins);
  list.append(checklist);
  if (!save.photos.length) {
    const instructions = document.createElement("p");
    instructions.textContent = world.hasCamera
      ? "Đến dấu máy ảnh trên phố, căn góc và bấm Chụp ảnh."
      : "Nhảy lên ghế đá trên đường Lê Duẩn để nhặt máy ảnh.";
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
          actions(button("Về album", album, "primary"));
        };
      })
      .catch(() => {});
  }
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
    passport(list, maps, chapters.map(ch => ch.name), bookPage ?? world.chapter, save.stamps, m => {
      bookPage = m.chapter;
      modal(save.stamps.includes(m.site.id) ? "DẤU ĐÃ ĐÓNG" : "ĐỊA ĐIỂM CẦN GHÉ", m.site.name, history[m.site.id] ?? m.site.note);
      panel.querySelector("p")?.before(documentaryPhoto(m.site.id,m.site.name));
      if (sources[m.site.id]) panel.append(sourceLink(m.site.id));
      actions(button("Về sổ dấu", album), ...(save.visited?.includes(m.site.id) ? [button("Đến phố",()=>enter(m.chapter,m.start+48),"primary")] : []));
    });
    const route = button("Bản đồ hành trình", map, "passport-route");
    list.append(route);
    return;
  }
  const data = catalogue.flat().filter(s=>s.kind === "food");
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
      saveNow();
    };
    row.append(input);
    panel.append(row);
  }
  panel.append(
    button(
      save.controls === "stick"
        ? "Cảm ứng · Cần gạt"
        : "Cảm ứng · Nút trái / phải",
      () => {
        save.controls = save.controls === "stick" ? "buttons" : "stick";
        saveNow();
        fit();
        options();
      },
    ),
    musicCredit(),
  );
  actions(button("Xong", close, "primary"), button("Menu", pause));
}
function canVisitLake() {
  return save.finished || save.atLake || save.lakeStep !== "arrival" ||
    (save.stamps.length >= itinerary.length && totalStamps() === itinerary.length);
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
  close();
  leaveSpecial();
  if (save.finished && (save.lakeStep === "complete" || (!save.atLake && save.lakeStep !== "arrival"))) save.lakeStep = "roam";
  save.atLake = true;
  saveNow();
  stage.inert = true;
  special.hidden = false;
  audio.atLake(true, save.music);
  stopSpecial = openLake(special, save, {
    persist: saveNow,
    hum: () => audio.hum(),
    voices: (volume) => audio.crowd(save.sound ? volume : 0),
    chime: () => {
      if (save.sound) audio.stamp();
    },
    leave: () => {
      leaveSpecial();
      save.atLake = false;
      saveNow();
      sync();
      map();
      if (save.lakeStep === "complete" || save.lakeStep === "roam")
        panel.append(
          button("Sống lại buổi chiều", () => {
            save.lakeStep = "arrival";
            visitLake();
          }),
        );
    },
  });
}
function updateRideControl(near: Spot | undefined) {
  const riding = world.rideLeft > 0;
  const key = riding ? "Q" : "R";
  const wait = world.fuelWait();
  const label = riding ? "Xuống xe · " + Math.ceil(world.rideLeft) + " s"
    : wait ? "Xăng · " + wait + " s"
    : near?.kind === "ride" ? "Lên xe Cúp" : "Xe Cúp";
  if (rideShortcut.textContent !== key) rideShortcut.textContent = key;
  if (rideText.textContent === label && rideControl.getAttribute("aria-label") === label) return;
  rideText.textContent = label;
  rideControl.setAttribute("aria-label", label);
  rideControl.title = label + " (" + key + ")";
}
function rideButton() {
  if (world.delivery > 0 || world.hearts <= 0) return;
  if (world.rideLeft > 0) {
    world.dismount();
    updateRideControl(world.near());
    saveNow();
    say("Đã xuống xe.");
    return;
  }
  if (world.fuelWait()) {
    say("Xe đang đổ xăng · " + world.fuelWait() + " giây.");
    return;
  }
  if (world.ride()) {
    updateRideControl(world.near());
    saveNow();
    if (save.sound) audio.effect("touch");
    return;
  }
  const bike = world.spots.find((s) => s.kind === "ride")!;
  say(
    (world.x < bike.x ? "Đi sang phải →" : "← Đi sang trái") +
      " tới chiếc Cúp xanh rồi bấm Lên xe.",
    4,
  );
}
function updateQuest() {
  const s = world.spots.find((item) => item.kind === "camera");
  let text = "";
  if (canVisitLake()) text = "Đã hẹn ở bờ hồ · mở bản đồ";
  else if (!world.hasCamera)
    text = s
      ? (s.x < world.x ? "← " : "") +
        "Máy ảnh trên ghế" +
        (s.x >= world.x ? " →" : "") +
        " · nhảy để nhặt"
      : "Máy ảnh · phố Lê Duẩn";
  else if (!hasView(locationMap.site.id))
    text =
      (world.photoX < world.x ? "← " : "") +
      "Góc selfie" +
      (world.photoX >= world.x ? " →" : "");
  else if (!save.challenges.includes(streetChallenges[world.chapter].id))
    text = streetChallenges[world.chapter].name;
  if (
    !hasView(locationMap.site.id) &&
    world.hasCamera &&
    Math.abs(world.photoX - world.x) < 82
  )
    text = "";
  if (!world.hasCamera && s && Math.abs(s.x - world.x) < 82) text = "";
  const q = by("quest");
  q.hidden = !text;
  if (q.textContent !== text) q.textContent = text;
}
function eat(s: Spot) {
  modal("GÓC NHÌN THỨ NHẤT", s.name);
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
  if (dialog.open || world.delivery > 0 || world.hearts <= 0) return;
  const s = world.near();
  if (!s) return;
  if (s.kind === "selfie" || s.kind === "place") {
    if (s.kind === "place" && keepSouvenir(s)) {
      if (save.sound) audio.stamp();
      saveNow();
      sync();
    }
    if (s.kind === "selfie" && world.hasCamera) {
      void photo(locationMap.site);
      return;
    }
    modal(
      s.kind === "selfie" ? "GÓC SELFIE" : "DẤU ĐÃ ĐÓNG",
      locationMap.site.name,
      history[locationMap.site.id] ?? locationMap.site.note,
    );
    panel.querySelector("p")?.before(documentaryPhoto(locationMap.site.id,locationMap.site.name));
    if (sources[locationMap.site.id])
      panel.append(sourceLink(locationMap.site.id));
    if (!world.hasCamera) {
      const tip = document.createElement("p");
      tip.className = "quest-note";
      tip.textContent =
        "Máy ảnh trên ghế đá thứ hai ở Lê Duẩn. Nhảy chạm máy để nhặt.";
      panel.append(tip);
      actions(
        button("Đến phố Lê Duẩn", () => enter(0, 335), "primary"),
        button("Đi tiếp", close),
      );
    } else
      actions(
        button("Chụp ảnh", () => {
          close();
          void photo(locationMap.site);
        }),
        button("Đi tiếp", close),
      );
    return;
  }
  if (s.kind === "ride") {
    rideButton();
    return;
  }
  if (s.kind === "exit") {
    if (locationMap !== itinerary[itinerary.length - 1]) crossStreet(1);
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
  else collect(s);
}
function crossStreet(direction: number) {
  const next = itinerary[itinerary.indexOf(locationMap) + direction];
  if (!next) return;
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
  const ids =
    s.kind === "secret"
      ? save.secrets
      : s.kind === "food"
        ? save.foods
        : save.stamps;
  const fresh = !ids.includes(s.id);
  if (fresh) {
    ids.push(s.id);
    if (s.id === "food-1-0") awardChallenge(1);
    if (save.sound) {
      if (s.kind === "secret") audio.effect("paper", 0.47);
      else audio.stamp();
    }
    saveNow();
    sync();
  }
  modal(
    s.kind === "food"
      ? "QUẦY HÀNG VỈA HÈ"
      : s.kind === "secret"
        ? "BƯU THIẾP BÍ MẬT"
        : fresh
          ? "ĐÃ ĐÓNG DẤU"
          : "DẤU HÀNH TRÌNH",
    s.name,
    history[s.id] ?? s.note,
  );
  panel.querySelector("p")?.before(s.kind === "secret" || s.kind === "food" ? cardPicture(world.chapter, s) : documentaryPhoto(s.id, s.name));
  if (sources[s.id]) panel.append(sourceLink(s.id));
  actions(button(s.kind === "secret" ? "Đã đọc" : "Đi tiếp", close, "primary"));
  if (canVisitLake() && (s.kind === "stamp" || s.kind === "bonus"))
    panel.querySelector(".actions")!.append(button("Ra bờ hồ", visitLake));
  if (s.kind === "stamp" || s.kind === "bonus")
    panel.querySelector(".actions")!.append(
      button(world.hasCamera ? "Chụp ảnh" : "Tìm máy ảnh", () => {
        close();
        void photo();
      }),
    );
}
async function photo(chosen?: Spot) {
  if (dialog.open) return;
  if (!world.hasCamera) {
    say("Tìm máy ảnh trên bậc ghế ở phố Lê Duẩn.", 4);
    return;
  }
  const site = chosen ?? locationMap.site;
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
    framingArrows(preview, lens.shift);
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
    label.append("Cỡ chân dung", scale);
    panel.append(label);
    const shutter = button(
      "Chụp ảnh",
      () => {
        shutter.disabled = true;
        preview.toBlob(async (blob) => {
          if (!blob) {
            shutter.disabled = false;
            return;
          }
          const id =
            site.id +
            "#" +
            Array.from(crypto.getRandomValues(new Uint32Array(2))).join("-");
          try {
            if (save.sound) audio.effect("touch", 0.52, 0.78);
            await storePhoto(id, blob);
            save.photos.push(id);
            if (Math.abs(world.x - world.photoX) <= 33) {
              if (!hasView(site.id)) save.viewpoints.push(site.id);
              if (keepSouvenir(site)) sync();
            }
            updateQuest();
            saveNow();
            if (preview.isConnected && dialog.open) {
              showPrint(stage, preview);
              close();
              shutterFlash(stage, save.motion);
            }
            if (
              site.id === "nharong" &&
              lens.framed() &&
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
    actions(
      button("Đổi bên", () => lens.flip()),
      shutter,
    );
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
  if (dialog.open || !special.hidden) return;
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
  by("keys").classList.add("learned");
});
addEventListener("keyup", (e) => held.delete(codes[e.code]));
addEventListener("blur", clearInput);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    audio.crowd(0);
    audio.nightlife(0);
  }
  clearInput();
  last = 0;
  audio.setMusic(save.music);
  if (document.hidden) saveNow();
});
for (const b of by("touch").querySelectorAll<HTMLButtonElement>("button")) {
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
by("ride-button").onclick = rideButton;
by("map-open").onclick = map;
function enableAudio() {
  audio.begin(save.music);
  window.removeEventListener("pointerdown", enableAudio);
  window.removeEventListener("keydown", enableAudio);
}
window.addEventListener("pointerdown", enableAudio);
window.addEventListener("keydown", enableAudio);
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
  );
  streetDetails(ctx, locationMap, cam, ground, canvas.width, sceneTime);
  photoVisitors(
    ctx,
    locationMap.site.id,
    world.photoX - cam,
    ground,
    save.motion ? t : 0,
  );
  const top = Math.max(0, ground - 174);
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
  ctx.drawImage(figures, 0, top);
  if (save.motion)
    drawAir(ctx, canvas.width, canvas.height, ground, cam, world.chapter, t);

  drawStreetLife(
    ctx,
    canvas.width,
    Math.round(cam),
    ground,
    world.chapter,
    save.motion ? t : 0,
  );
  const target =
    world.near() ??
    world.spots.find(
      (s) =>
        Math.abs(s.x - world.x) < 66 &&
        ((s.kind === "camera" && !world.hasCamera) ||
          (s.kind === "secret" && !world.collectedSecrets.has(s.id)) ||
          s.kind === "selfie"),
    );
  if (target && !world.rideLeft && world.hearts > 0) {
    const x = Math.round(target.x - cam),
      y = ground + target.y,
      spread = target.kind === "selfie" ? 26 : 11;
    ctx.save();
    ctx.globalAlpha = 0.63 + (save.motion ? 0.17 * Math.sin(t * 3) : 0);
    ctx.strokeStyle = target.kind === "selfie" ? "#ffdaa1" : "#b0ecbc";
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + d * (spread + 2), y - 5);
      ctx.lineTo(x + d * spread, y - 2);
      ctx.lineTo(x + d * (spread - 5), y - 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  world.drawWarnings(ctx, canvas.width, cam, ground, save.motion);
}
const contextButton = by<HTMLButtonElement>("context");
let hintWidth = 0,
  hudBottom = 0;
new ResizeObserver(() => {
  hintWidth = contextButton.offsetWidth;
}).observe(contextButton);
new ResizeObserver(() => {
  hudBottom = by("hud").getBoundingClientRect().bottom;
  stage.style.setProperty("--map-title-y", hudBottom + 8 + "px");
}).observe(by("hud"));
function hint(near: Spot | undefined) {
  let focus = near,
    distance = 78;
  if (!focus && world.hearts > 0 && !world.rideLeft) {
    for (const item of world.spots) {
      const d = Math.abs(item.x - world.x);
      if (
        d >= distance ||
        (item.kind === "camera" && world.hasCamera) ||
        (item.kind === "secret" && world.collectedSecrets.has(item.id))
      )
        continue;
      distance = d;
      focus = item;
    }
  }
  if (!focus || world.hearts <= 0 || world.rideLeft) {
    contextButton.hidden = true;
    lastNear = "";
    return;
  }
  const pickup = focus.kind === "camera" || focus.kind === "secret";
  const key = focus.id + ":" + !!near;
  if (lastNear !== key) {
    lastNear = key;
    contextButton.hidden = false;
    const touch = matchMedia("(pointer:coarse)").matches;
    const target =
      focus.kind === "stamp" || focus.kind === "bonus" || focus.kind === "place"
        ? save.stamps.includes(focus.id)
          ? "Đọc lại thẻ"
          : "Đóng dấu"
        : focus.kind === "selfie"
          ? world.hasCamera
            ? "Chụp selfie"
            : "Tìm máy ảnh"
          : focus.kind === "ride"
            ? world.fuelWait()
              ? "Xe đang hồi xăng"
              : "Lên xe Cúp"
            : focus.kind === "exit"
              ? "Sang phố"
              : focus.name;
    const object = focus.kind === "camera" ? "máy ảnh" : "bưu thiếp";
    contextButton.textContent = pickup
      ? (focus.y < world.y - 4 ? "Nhảy lấy " : "Chạm để nhặt ") + object
      : near
        ? touch
          ? target
          : "E · " + target
        : focus.kind === "selfie"
          ? "Góc chụp ảnh"
          : focus.name;
    contextButton.dataset.action = near ? "yes" : "no";
    contextButton.setAttribute("aria-label", contextButton.textContent);
    contextButton.setAttribute("aria-disabled", String(!near));
    contextButton.tabIndex = near ? 0 : -1;
  }
  const scale = stageWidth / canvas.width,
    sy = stageHeight / canvas.height;
  const x = Math.round((focus.x - cam) * scale),
    half = Math.min(stageWidth * 0.43, hintWidth * 0.5 + 5);
  contextButton.style.left =
    Math.round(Math.max(half, Math.min(stageWidth - half, x))) + "px";
  const ground = Math.round(
    canvas.height * (canvas.height > canvas.width ? 0.8 : 0.81),
  );
  const above =
    focus.kind === "food"
      ? 65
      : focus.kind === "selfie"
        ? 53
        : focus.id === locationMap.site.id
          ? 65
        : pickup
          ? 29
          : 47;
  const tipY = Math.max(
    hudBottom + contextButton.offsetHeight + 8,
    (ground + focus.y - above) * sy,
  );
  contextButton.style.top = Math.round(tipY) + "px";
}
let stride = 0,
  stepNumber = 0;
function frame(ts: number) {
  const delta = last ? Math.max(0, Math.min((ts - last) / 1000, 0.08)) : 0;
  last = ts;
  if (special.hidden && !dialog.open && !document.hidden && !waitingForScene) {
    t += delta;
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
      const venueDistance = Math.abs(world.x - locationMap.site.x);
      audio.crowd(
        save.sound && locationMap.site.id === "buivien"
          ? 0.17 + 0.13 * Math.max(0, 1 - venueDistance / 215)
          : 0,
      );
      audio.nightlife(
        save.music && locationMap.theme === "neon"
          ? 0.14 + 0.13 * Math.max(0, 1 - venueDistance / 420)
          : 0,
      );
      for (const item of world.takePickups()) {
        if (item.kind === "camera") {
          awardChallenge(0);
          if (save.sound) audio.stamp();
          say("Đã nhặt máy ảnh · Bấm P hoặc chạm máy ảnh để chụp.", 4);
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
            itinerary[Math.max(0, itinerary.indexOf(locationMap) - 1)];
          enter(previous.chapter, previous.start + 116, 3);
          world.startDelivery();
          say("Xe cứu thương · " + previous.site.name + " · đã hồi 3 tim.", 3);
          break;
        }
        if (event === "thiefWarning")
          say("Coi chừng! Kẻ giật túi đang lấy đà.", 1.5);
        if (event === "riverLights") awardChallenge(2);
        if (event === "dodgedThief" && world.chapter === 3) awardChallenge(3);
        if (event === "bark") say("Chó đang đuổi · nhảy lên bậc!");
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
          else say("Mở bản đồ để trở về phố còn thiếu dấu.", 4);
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
      const fullStamina = world.stamina >= .998;
      if (staminaBar.hidden !== fullStamina) staminaBar.hidden = fullStamina;
      if (!fullStamina && staminaBar.value !== world.stamina) staminaBar.value = world.stamina;
      const near = world.near();
      updateRideControl(near);
      updateQuest();
      const target = cameraTarget();
      cam +=
        Math.abs(target - cam) > canvas.width
          ? target - cam
          : (target - cam) * (1 - Math.exp(-delta * 11));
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
      if (world.rideLeft > 0) {
        rideControl.style.setProperty("--rider-x", playerLeft + "px");
        rideControl.style.setProperty("--rider-y", playerTop + 7 + "px");
      }
      audio.tick(t, world.chapter, save.sound);
    }
    render();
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
        if (m) enter(m.chapter, m.site.x);
      },
      render,
    },
  });
function startStreet(hero: typeof save.hero, controls: typeof save.controls) {
  const firstArrival = !save.started;
  leaveSpecial();
  save.hero = hero;
  save.controls = controls;
  if (save.hearts === 0) {
    const prev =
      itinerary[
        Math.max(0, itinerary.indexOf(mapAt(save.chapter, save.x)) - 1)
      ];
    enter(prev.chapter, prev.start + 116, 3);
  } else enter(save.chapter, save.x, save.hearts);
  if (firstArrival && save.motion) world.enterFromLeft(world.x - cam + 24);
  if (save.atLake && canVisitLake()) visitLake();
}
fit();
stage.inert = true;
special.hidden = false;
stopSpecial = openIntro(special, {
  returning: save.started,
  hero: save.hero,
  controls: save.controls,
  sound: save.sound,
  onStart: startStreet,
  onResume: startStreet,
  onRestart: confirmRestart,
});

requestAnimationFrame(frame);
