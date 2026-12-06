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
let pressed = false;
function clearInput() {
  held.clear();
  pressed = false;
  accum = 0;
}
function saveNow() {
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
function close() {
  dialog.close();
  clearInput();
  canvas.focus({ preventScroll: true });
}
function modal(kicker: string, title: string, body = "") {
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
}
new ResizeObserver(fit).observe(stage);
function enter(n: number, x = 116) {
  world = new World(n, save.hero, x);
  world.hasCamera = save.camera;
  world.collectedSecrets = new Set(save.secrets);
  world.rideLeft = save.rideLeft;
  world.fuelReadyAt = save.fuelReadyAt;
  world.outfit = Number(save.outfit);
  save.unlocked = Math.max(save.unlocked, n);
  save.chapter = n;
  save.x = world.checkpointX;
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
                const site = all.find((s) => s.id === id.split("#")[0]);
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
  actions(button("Xong", close, "primary"), button("Menu", pause));
}
function end() {
  save.finished = true;
  saveNow();
  modal(
    "GIẤY CHỨNG NHẬN",
    "Người con Sài thành",
    save.hero +
      " đã đi qua 5 chương và đóng đủ 12 dấu chính. Những bức ảnh và bưu thiếp của bạn đã nằm trong album.",
  );
  const seals = document.createElement("div");
  seals.className = "seal-strip";
  for (let i = 0; i < 5; i++)
    for (const site of landmarks(i).filter((s) => s.kind === "stamp"))
      seals.append(cardPicture(i, site));
  panel.append(seals);
  actions(button("Xem album", album, "primary"), button("Đi tiếp", close));
}
function interact() {
  if (dialog.open) return;
  const s = world.near();
  if (!s) return;
  if (s.kind === "ride") {
    if (world.ride()) {
      saveNow();
      say("Xe Cúp · 20 giây. Giữ hướng để lái!");
    } else
      say(
        world.rideLeft > 0
          ? "Xe đang chạy."
          : "Đang đổ xăng · " + Math.ceil(world.fuelWait()) + " giây.",
      );
    return;
  }
  if (s.kind === "exit") {
    if (world.chapter < 4) crossStreet(1);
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
          if (i === order.correct) collect(s);
          else
            reply.textContent =
              "Cô bán hàng lắc đầu. Thử nhìn lại nguyên liệu trên quầy nhé.";
        }),
      ),
    );
    return;
  }
  collect(s);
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
    if (!save.finished && totalStamps() === mainIds.length) {
      end();
      return;
    }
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
  actions(button("Đi tiếp", close, "primary"));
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
  if (dialog.open) return;
  if (down) {
    if (!held.has(code)) {
      if (code === "jump") pressed = true;
      if (code === "interact") interact();
      if (code === "photo") photo();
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
};
addEventListener("keydown", (e) => {
  if (dialog.open || !codes[e.code] || e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  if (!e.repeat) key(codes[e.code], true);
  by("keys").classList.add("learned");
});
addEventListener("keyup", (e) => held.delete(codes[e.code]));
addEventListener("blur", clearInput);
document.addEventListener("visibilitychange", () => {
  clearInput();
  last = 0;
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
function enableAudio() {
  audio.begin();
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
  if (!dialog.open && !document.hidden) {
    t += delta;
    {
      accum += delta;
      const previous = world.resets,
        cp = world.checkpointX;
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
          say("Đã nhặt máy ảnh · Bấm P hoặc chạm máy ảnh để chụp.", 4);
        } else {
          if (!save.secrets.includes(item.id)) save.secrets.push(item.id);
          say("Đã cất bưu thiếp · " + item.name);
        }
        if (save.sound) audio.stamp();
        saveNow();
        sync();
      }
      for (const event of world.takeEvents()) {
        if (event === "lostBag") {
          if (save.stamps.length && !save.finished) {
            const index = Math.floor(Math.random() * save.stamps.length);
            const [lost] = save.stamps.splice(index, 1);
            say(
              "Rơi dấu " +
                catalogue.flat().find((s) => s.id === lost)?.name +
                ". Quay lại để đóng lại.",
              4,
            );
          } else {
            world.delay(4);
            say("Dây túi bị tuột · dừng 4 giây để buộc lại.");
          }
          saveNow();
          sync();
        }
        if (event === "riverLights") awardChallenge(2);
        if (event === "savedBag") {
          if (world.chapter === 3) awardChallenge(3);
          else say("Giữ được túi dấu!");
        }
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
          say("Đã tới cuối tuyến · mở sổ để trở về phố còn thiếu dấu.", 4);
        }
      } else {
        held.delete("last-edge");
        if (world.x <= 12 && held.has("left") && world.chapter > 0)
          crossStreet(-1);
      }
      const struggle = by("struggle");
      struggle.hidden = !world.struggle;
      if (world.struggle)
        struggle.textContent =
          "Giữ túi · bấm luân phiên  ←  →   " +
          Math.round(world.struggle.progress * 100) +
          "%";
      const fuel = by("ride-status"),
        wait = world.fuelWait();
      fuel.hidden = !world.rideLeft && !wait;
      const fuelText = world.rideLeft
        ? "Xe Cúp · " + Math.ceil(world.rideLeft) + " s"
        : "Đổ xăng · " + wait + " s";
      if (!fuel.hidden && fuel.textContent !== fuelText)
        fuel.textContent = fuelText;
      if (cp !== world.checkpointX) {
        save.x = world.checkpointX;
        saveNow();
      }
      if (world.resets !== previous)
        say("Về điểm nghỉ. Sổ dấu vẫn ở trong túi.");
      const target = Math.max(
        0,
        Math.min(world.length - canvas.width, world.x - canvas.width * 0.37),
      );
      cam +=
        Math.abs(target - cam) > canvas.width
          ? target - cam
          : (target - cam) * (1 - Math.exp(-delta * 11));
      hint(world.near());
      audio.tick(t, world.chapter, save.music, save.sound);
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
enter(save.chapter, save.x);
render();
requestAnimationFrame(frame);
