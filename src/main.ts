import { create as makeStick } from "nipplejs";
import { openIntro } from "./intro";
import { openDining } from "./dining";
import { openLake } from "./lake";
import { musicCredit } from "./music-credit";
import "./style.css";
import "./pixel.css";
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
import { portraitId, viewfinder } from "./selfie";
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
const save = load(),
  audio = new CityAudio();
for (const hero of ["Dũng", "Trang"] as const) {
  void loadPainting(hero === "Dũng" ? "actors-dung" : "actors-trang")
    .then((sheet) => setStreetPortrait(hero, sheet))
    .catch(() => {});
}
const catalogue = chapters.map((_, i) => new World(i, "Dũng").spots);
const routeLandmarks = catalogue.map((route) =>
  route.filter((s) => s.kind === "stamp" || s.kind === "bonus"),
);
const landmarks = (i: number) => routeLandmarks[i];
const mainIds = catalogue
  .flat()
  .filter((s) => s.kind === "stamp")
  .map((s) => s.id);
const totalStamps = () =>
  mainIds.filter((id) => save.stamps.includes(id)).length;
let world = new World(save.chapter, save.hero, save.x),
  cam = 0,
  t = 0,
  accum = 0,
  last = 0,
  tab = "Dấu phố",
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
  "Mở album": "bag",
  "Xem album": "bag",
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
  b.onclick = cb;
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
  by("chapter-seal").replaceChildren(sealIcon(n));
  by("chapter-no").textContent =
    "CHƯƠNG 0" + (n + 1) + "   ·   " + chapters[n].time;
  by("scene-label").textContent = chapters[n].name;
  const required = landmarks(n).filter((s) => s.kind === "stamp");
  by("stamp-count").textContent =
    required.filter((s) => save.stamps.includes(s.id)).length +
    " / " +
    required.length;
  by("fill").style.width =
    (100 * required.filter((s) => save.stamps.includes(s.id)).length) /
      required.length +
    "%";
  decorate();
  fit();
  lastNear = "?";
}
function fit() {
  const width = stage.clientWidth,
    height = stage.clientHeight;
  if (!width || !height) return;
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
  hearts = n === world.chapter ? world.hearts : 3,
) {
  streetStarted = true;
  world = new World(n, save.hero, x);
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
  cam = Math.max(0, world.x - canvas.width * 0.34);
  world.stamped = save.stamps;
  for (const site of landmarks(n))
    void loadScene(site.id).catch(() =>
      say("Không tải được cảnh phố. Kiểm tra kết nối."),
    );

  clearInput();
  close();
  sync();
  saveNow();
}
function selectHero() {
  modal(
    "VÉ HÀNH TRÌNH",
    "Chọn bạn đồng hành",
    "Ai sẽ mang túi bưu thiếp đi một vòng thành phố?",
  );
  const d = document.createElement("div");
  d.className = "choices";
  for (const name of ["Dũng", "Trang"] as const) {
    const b = button(
      name,
      () => {
        save.hero = name;
        world.hero = name;
        saveNow();
        close();
      },
      "secondary",
    );
    void loadPainting(portraitId(name))
      .then((image) => {
        const portrait = image.cloneNode() as HTMLImageElement;
        portrait.alt = "";
        portrait.className = "hero-portrait";
        b.prepend(portrait);
      })
      .catch(() => {});
    d.append(b);
  }
  panel.append(d);
}
function pause() {
  modal(
    "SỔ TAY DU HÀNH",
    "Tạm dừng",
    chapters[world.chapter].name + " · " + totalStamps() + "/12 dấu chính",
  );
  actions(
    button("Tiếp tục", close, "primary"),
    button("Mở album", album),
    button("Bản đồ", map),
    button("Cài đặt", options),
    button("Đổi nhân vật", selectHero),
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
  for (const s of landmarks(n)) {
    const el = document.createElement("div");
    el.className = "entry";
    el.textContent = (save.stamps.includes(s.id) ? "✓ " : "◇ ") + s.name;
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
    const stops = landmarks(i).filter((s) => s.kind === "stamp");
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
      (canVisitLake() ? "Đến bãi cát" : "Cần đủ 12 dấu"),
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
function album() {
  modal("SỔ BƯU THIẾP", "Album Sài Gòn");
  actions(button("Bản đồ · về phố đã ghé", map));
  const tabs = document.createElement("div");
  tabs.className = "tabs";
  for (const name of ["Dấu phố", "Món ăn", "Bưu thiếp", "Ảnh chụp"]) {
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
  const all = catalogue.flat();
  const data =
    tab === "Dấu phố"
      ? all.filter((s) => ["stamp", "bonus"].includes(s.kind))
      : tab === "Món ăn"
        ? all.filter((s) => s.kind === "food")
        : tab === "Bưu thiếp"
          ? all.filter((s) => s.kind === "secret")
          : save.photos
              .flatMap((id) => {
                const site = id.startsWith("lakeside#")
                  ? {
                      id,
                      name: "Bữa ấy bên hồ",
                      note: "Tấm ảnh chụp cùng sáu người bạn.",
                      kind: "bonus" as const,
                      x: 0,
                      y: 0,
                    }
                  : all.find((s) => s.id === id.split("#")[0]);
                return site ? [{ ...site, id }] : [];
              })
              .reverse();
  const ids =
    tab === "Dấu phố"
      ? save.stamps
      : tab === "Món ăn"
        ? save.foods
        : tab === "Bưu thiếp"
          ? save.secrets
          : save.photos;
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
    if (got && tab !== "Ảnh chụp") {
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
    if (tab === "Ảnh chụp")
      void getPhoto(s.id)
        .then((blob) => {
          if (blob && item.isConnected) {
            const img = new Image();
            img.alt = s.name;
            img.src = URL.createObjectURL(blob);
            objectUrls.push(img.src);
            item.prepend(img);
          }
        })
        .catch(() => {});
  }
  if (!data.length) {
    const p = document.createElement("p");
    p.textContent = world.hasCamera
      ? "Mở máy ảnh để chụp bức đầu tiên."
      : "Chiếc máy ảnh nằm trên bậc ghế ở phố Lê Duẩn.";
    panel.append(p);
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
  const clothes = button(
    save.secrets.length
      ? save.outfit
        ? "Đổi về áo ban đầu"
        : "Mặc áo xanh ngọc"
      : "Áo xanh ngọc · Tìm một bưu thiếp bí mật để mở",
    () => {
      save.outfit = !save.outfit;
      world.outfit = Number(save.outfit);
      saveNow();
      options();
    },
  );
  clothes.disabled = !save.secrets.length;
  panel.append(clothes);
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
  return totalStamps() === mainIds.length;
}
function leaveSpecial() {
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
  save.atLake = true;
  saveNow();
  stage.inert = true;
  special.hidden = false;
  audio.duck(true);
  stopSpecial = openLake(special, save, {
    persist: saveNow,
    hum: () => audio.hum(),
    chime: () => {
      if (save.sound) audio.stamp();
    },
    leave: () => {
      leaveSpecial();
      save.atLake = false;
      saveNow();
      sync();
      map();
      if (save.lakeStep === "complete")
        panel.append(
          button("Sống lại buổi chiều", () => {
            save.lakeStep = "arrival";
            visitLake();
          }),
        );
    },
  });
}
function rideButton() {
  if (world.rideLeft > 0) {
    say("Xe đang chạy · giữ trái hoặc phải để lái.");
    return;
  }
  if (world.fuelWait()) {
    say("Xe đang đổ xăng · " + world.fuelWait() + " giây.");
    return;
  }
  if (world.ride()) {
    saveNow();
    say("Đã lên xe Cúp · giữ hướng để lái trong 20 giây.");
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
  if (!world.hasCamera)
    text = s
      ? (s.x < world.x ? "← " : "") +
        "Máy ảnh trên ghế" +
        (s.x >= world.x ? " →" : "") +
        " · nhảy để nhặt"
      : "Máy ảnh ở phố Lê Duẩn · mở bản đồ";
  else if (!save.photos.length) text = "Chụp selfie đầu tiên · mở máy ảnh";
  else if (!save.challenges.includes(streetChallenges[world.chapter].id))
    text = streetChallenges[world.chapter].name;
  else if (canVisitLake()) text = "Đã hẹn ở bờ hồ · mở bản đồ";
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
  if (dialog.open) return;
  const s = world.near();
  if (!s) return;
  if (s.kind === "ride") {
    rideButton();
    return;
  }
  if (s.kind === "exit") {
    if (world.chapter < 4) crossStreet(1);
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
  const n = world.chapter + direction;
  if (n < 0 || n > 4) return;
  saveNow();
  enter(n, direction > 0 ? 42 : catalogue[n].find((s) => s.kind === "exit")!.x);
  say(chapters[n].name);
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
    if (save.sound) audio.stamp();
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
  panel.querySelector("p")?.before(cardPicture(world.chapter, s));
  if (sources[s.id]) panel.append(sourceLink(s.id));
  actions(button(s.kind === "secret" ? "Đã đọc" : "Đi tiếp", close, "primary"));
  if (canVisitLake() && s.kind === "stamp")
    panel.querySelector(".actions")!.append(button("Ra bờ hồ", visitLake));
  if (s.kind === "stamp" || s.kind === "bonus")
    panel.querySelector(".actions")!.append(
      button(world.hasCamera ? "Chụp ảnh" : "Tìm máy ảnh", () => {
        close();
        void photo();
      }),
    );
}
async function photo() {
  if (dialog.open) return;
  if (!world.hasCamera) {
    say("Tìm máy ảnh trên bậc ghế ở phố Lê Duẩn.", 4);
    return;
  }
  const site = landmarks(world.chapter).reduce((a, b) =>
    Math.abs(a.x - world.x) < Math.abs(b.x - world.x) ? a : b,
  );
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
            await storePhoto(id, blob);
            save.photos.push(id);
            updateQuest();
            saveNow();
            if (preview.isConnected && dialog.open) close();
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
  KeyP: "photo",
  Escape: "pause",
  KeyB: "album",
  KeyR: "ride",
  KeyM: "map",
};
addEventListener("keydown", (e) => {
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
by("camera").onclick = photo;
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
function render() {
  const ground = Math.round(
    canvas.height * (canvas.height > canvas.width ? 0.8 : 0.81),
  );
  ctx.imageSmoothingEnabled = false;
  drawScene(
    ctx,
    canvas.width,
    canvas.height,
    Math.round(cam),
    ground,
    world.chapter,
    save.motion ? t : 0,
    landmarks(world.chapter),
    world.x,
  );
  if (figures.width !== canvas.width || figures.height !== canvas.height) {
    figures.width = canvas.width;
    figures.height = canvas.height;
  }
  figureCtx.imageSmoothingEnabled = false;
  figureCtx.clearRect(0, 0, figures.width, figures.height);
  world.draw(
    figureCtx,
    canvas.width,
    canvas.height,
    Math.round(cam),
    ground,
    t,
  );
  shadeEntities(
    figureCtx,
    canvas.width,
    canvas.height,
    cam,
    ground,
    world.chapter,
    save.motion ? t : 0,
    world.x,
  );
  ctx.drawImage(figures, 0, 0);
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
  world.drawWarnings(ctx, canvas.width, cam, ground, save.motion);
}
function hint(s: Spot | undefined) {
  const id = s?.id ?? "";
  if (id === lastNear) return;
  lastNear = id;
  const b = by("context");
  b.hidden = !s;
  if (s)
    b.textContent =
      (matchMedia("(pointer:coarse)").matches ? "✦  ·  " : "E  ·  ") + s.name;
}
function frame(ts: number) {
  const delta = last ? Math.max(0, Math.min((ts - last) / 1000, 0.08)) : 0;
  last = ts;
  if (special.hidden && !dialog.open && !document.hidden) {
    t += delta;
    {
      accum += delta;
      while (accum >= 1 / 60) {
        world.step(1 / 60, {
          dir: Number(held.has("right")) - Number(held.has("left")),
          jump: held.has("jump"),
          pressed,
        });
        pressed = false;
        accum -= 1 / 60;
      }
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
        if (event === "hurt") {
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
          const dest = Math.max(0, world.chapter - 1);
          enter(dest, 116, 3);
          say(
            "Xe cứu thương đưa bạn về " +
              chapters[dest].short +
              " · đã hồi 3 tim.",
            4,
          );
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
      if (world.x >= world.length - 14 && held.has("right")) {
        if (world.chapter < 4) crossStreet(1);
        else if (!held.has("last-edge")) {
          held.add("last-edge");
          if (canVisitLake()) visitLake();
          else say("Mở bản đồ để trở về phố còn thiếu dấu.", 4);
        }
      } else {
        held.delete("last-edge");
        if (world.x <= 12 && held.has("left") && world.chapter > 0)
          crossStreet(-1);
      }
      const fuel = by("ride-status"),
        wait = world.fuelWait();
      fuel.hidden = !world.rideLeft && !wait;
      const fuelText = world.rideLeft
        ? "Xe Cúp · " + Math.ceil(world.rideLeft) + " s"
        : "Đổ xăng · " + wait + " s";
      if (!fuel.hidden && fuel.textContent !== fuelText)
        fuel.textContent = fuelText;
      updateQuest();
      const rideLabel = world.rideLeft
        ? "Đang lái"
        : world.near()?.kind === "ride"
          ? "Lên xe Cúp"
          : "Xe Cúp";
      if (by("ride-label").textContent !== rideLabel)
        by("ride-label").textContent = rideLabel;
      const target = Math.max(
        0,
        Math.min(world.length - canvas.width, world.x - canvas.width * 0.37),
      );
      cam +=
        Math.abs(target - cam) > canvas.width
          ? target - cam
          : (target - cam) * (1 - Math.exp(-delta * 11));
      hint(world.near());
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
      render,
    },
  });
function startStreet(hero: typeof save.hero, controls: typeof save.controls) {
  leaveSpecial();
  save.hero = hero;
  save.controls = controls;
  if (save.hearts === 0) enter(Math.max(0, save.chapter - 1), 116, 3);
  else enter(save.chapter, save.x, save.hearts);
  if (save.atLake && canVisitLake()) visitLake();
}
fit();
stage.inert = true;
special.hidden = false;
stopSpecial = openIntro(special, {
  returning: save.started,
  hero: save.hero,
  controls: save.controls,
  onStart: startStreet,
  onResume: startStreet,
});

requestAnimationFrame(frame);
