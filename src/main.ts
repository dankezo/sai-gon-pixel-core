import "./style.css";
import { drawStreetLife } from "./streetlife";
import { cardPicture, sourceLink, sources } from "./postcards";
import { drawScene } from "./art";
import { World, type Spot } from "./world";
import { chapters } from "./chapters";
import { decorate } from "./graphics";
import { load, persist, getPhoto, storePhoto } from "./save";
import { CityAudio } from "./audio";
import skyline from "./skyline.json";
const by = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const canvas = by<HTMLCanvasElement>("game"),
  ctx = canvas.getContext("2d", { alpha: false })!;
const dialog = by<HTMLDialogElement>("modal"),
  panel = by("modal-inner"),
  stage = by("stage");
const save = load(),
  audio = new CityAudio();
const catalogue = chapters.map((_, i) => new World(i, "Dũng").spots);
const landmarks = (i: number) =>
  catalogue[i].filter((s) => s.kind === "stamp" || s.kind === "bonus");
const mainIds = catalogue
  .flat()
  .filter((s) => s.kind === "stamp")
  .map((s) => s.id);
const totalStamps = () =>
  mainIds.filter((id) => save.stamps.includes(id)).length;
let world = new World(save.chapter, save.hero, save.x),
  active = false,
  preview = save.chapter,
  cam = 0,
  camLift = 0,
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
  if (!persist(save) && !storageWarning) {
    storageWarning = true;
    say("Bộ nhớ bị hạn chế. Tiến độ hiện nằm trong phiên chơi này.", 5);
  }
}
function say(msg: string, seconds = 2.4) {
  by("toast").textContent = msg;
  toastUntil = performance.now() + seconds * 1000;
}
function button(label: string, cb: () => void, style = "secondary") {
  const b = document.createElement("button");
  b.textContent = label;
  b.className = style;
  b.onclick = cb;
  return b;
}
function close() {
  dialog.close();
  clearInput();
  if (active) canvas.focus({ preventScroll: true });
}
function modal(kicker: string, title: string, body = "") {
  clearInput();
  objectUrls.forEach(URL.revokeObjectURL);
  objectUrls = [];
  panel.replaceChildren();
  panel.classList.toggle("stamped", kicker === "ĐÃ ĐÓNG DẤU");
  const top = document.createElement("div");
  top.className = "kicker";
  top.textContent = kicker;
  const h = document.createElement("h2");
  h.textContent = title;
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
dialog.addEventListener("close", clearInput);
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
  const i = active ? world.chapter : preview,
    info = chapters[i];
  by("scene-label").textContent =
    info.short.toLocaleUpperCase("vi") + "  /  " + info.time;
  by("weather").textContent = info.weather;
  by("chapter-no").textContent = "CHƯƠNG 0" + (i + 1) + " / 05";
  by("chapter-title").textContent = info.name;
  by("stamp-count").textContent = totalStamps() + " / 12";
  by("start").innerHTML =
    '<i data-icon="' +
    (active ? "book" : "play") +
    '"></i><span>' +
    (active ? "Tạm dừng" : save.started ? "Chơi tiếp" : "Bắt đầu chơi") +
    "</span>";
  const routes = by("routes");
  routes.replaceChildren();
  chapters.forEach((ch, n) => {
    const b = button(
      "",
      () => routeInfo(n),
      "route" + (n === i ? " active" : ""),
    );
    const mini = cardPicture(n, landmarks(n)[0]);
    mini.className = "thumb";
    b.append(mini);
    const tx = document.createElement("div");
    tx.className = "route-text";
    tx.innerHTML =
      "<small>CHƯƠNG 0" + (n + 1) + "</small><strong>" + ch.name + "</strong>";
    const a = document.createElement("span");
    a.className = "arrow";
    a.textContent = n === i ? "➜" : "›";
    b.append(tx, a);
    routes.append(b);
  });
  decorate();
  fit();
  lastNear = "?";
}
function fit() {
  const portrait =
    active &&
    matchMedia("(max-width:760px) and (orientation:portrait)").matches;
  const w = portrait ? 270 : 480,
    h = portrait ? 480 : 270;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  if (active) {
    const d = devicePixelRatio || 1,
      k = Math.floor(
        Math.min((stage.clientWidth * d) / w, (stage.clientHeight * d) / h),
      );
    const scale =
      k > 0 ? k / d : Math.min(stage.clientWidth / w, stage.clientHeight / h);
    canvas.style.width = w * scale + "px";
    canvas.style.height = h * scale + "px";
  } else {
    canvas.style.width = "";
    canvas.style.height = "";
  }
  by("touch").hidden = !(active && matchMedia("(pointer:coarse)").matches);
}
new ResizeObserver(fit).observe(stage);
function enter(n: number, x = 116) {
  world = new World(n, save.hero, x);
  world.outfit = Number(save.outfit);
  active = true;
  preview = n;
  save.chapter = n;
  save.x = world.checkpointX;
  save.started = true;
  cam = Math.max(0, world.x - canvas.width * 0.34);
  camLift = 0;
  document.body.classList.add("playing");
  clearInput();
  close();
  sync();
  saveNow();
  audio.begin();
  if (innerWidth <= 760) window.scrollTo(0, 0);
  say(
    matchMedia("(pointer:coarse)").matches
      ? "Đi tới trụ dấu và chạm ✦ để đóng dấu."
      : "Đi tới trụ dấu và nhấn E để đóng dấu.",
    3,
  );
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
        enter(0);
      },
      "secondary",
    );
    const portrait = document.createElement("canvas");
    portrait.width = 24;
    portrait.height = 34;
    portrait.style.cssText = "width:36px;height:51px;image-rendering:pixelated";
    const sample = new World(0, name);
    sample.draw(portrait.getContext("2d")!, 24, 34, sample.x - 12, 32, 0);
    b.prepend(portrait);
    d.append(b);
  }
  panel.append(d);
}
function leave() {
  save.x = world.checkpointX;
  saveNow();
  active = false;
  preview = world.chapter;
  world = new World(preview, save.hero);
  cam = 0;
  camLift = 0;
  document.body.classList.remove("playing");
  by("context").hidden = true;
  close();
  sync();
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
    button("Về trang đầu", leave),
  );
}
function routeInfo(n: number) {
  if (!active) {
    preview = n;
    world = new World(n, save.hero);
    cam = 0;
    sync();
  }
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
  if (n <= save.unlocked)
    actions(
      button(
        save.started ? "Đến chương này" : "Bắt đầu chơi",
        () =>
          save.started
            ? enter(n, n === save.chapter ? save.x : 116)
            : selectHero(),
        "primary",
      ),
    );
  else actions(button("Xem cảnh", close));
}
function map() {
  modal(
    "SỔ TAY DU HÀNH",
    "Bản đồ hành trình",
    "Chọn một chương để xem địa danh và những con dấu đã thu thập.",
  );
  const c = document.createElement("canvas");
  c.width = 440;
  c.height = 94;
  c.className = "map-canvas";
  const g = c.getContext("2d")!;
  g.fillStyle = "#e5e1c7";
  g.fillRect(0, 0, 440, 94);
  for (let a = 0; a < 440; a += 17)
    for (let b = 3; b < 94; b += 12) {
      g.fillStyle = (a + b) % 3 ? "#d1cfad" : "#bec7a3";
      g.fillRect(a + (b % 4), b, 13, 8);
    }
  g.save();
  g.translate(0, 11);
  for (const [color, points] of skyline as [string, number[]][]) {
    g.fillStyle = color;
    g.beginPath();
    for (let j = 0; j < points.length; j += 2) {
      if (j) g.lineTo(points[j] * 2, points[j + 1] * 0.9);
      else g.moveTo(points[j] * 2, points[j + 1] * 0.9);
    }
    g.closePath();
    g.fill();
  }
  g.restore();
  g.strokeStyle = "#9f4b38";
  g.lineWidth = 2;
  g.setLineDash([5, 3]);
  g.beginPath();
  const stops = [
    [28, 64],
    [111, 55],
    [213, 31],
    [303, 62],
    [409, 44],
  ];
  stops.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
  stops.forEach(([x, y], i) => {
    g.fillStyle = "#f8ecca";
    g.fillRect(x - 7, y - 7, 15, 15);
    g.fillStyle = "#7e3e2f";
    g.font = "bold 11px monospace";
    g.fillText(String(i + 1), x - 3, y + 4);
  });
  panel.append(c);
  chapters.forEach((ch, i) =>
    panel.append(
      button("0" + (i + 1) + "  ·  " + ch.name, () => routeInfo(i), "row-btn"),
    ),
  );
}
function album() {
  modal("BỘ SƯU TẬP", "Album Sài Gòn");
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
          : all.filter((s) => save.photos.includes(s.id));
  const ids =
    tab === "Dấu phố"
      ? save.stamps
      : tab === "Món ăn"
        ? save.foods
        : tab === "Bưu thiếp"
          ? save.secrets
          : save.photos;
  for (const s of data) {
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
      desc.textContent = s.note;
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
    p.textContent = "Ghé một địa danh và bấm P để chụp ảnh đầu tiên.";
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
  actions(button("Xong", close, "primary"));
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
  if (!active || dialog.open) return;
  const s = world.near();
  if (!s) return;
  if (s.kind === "ride") {
    world.ride();
    say("Xe cúp đã sẵn sàng. Giữ hướng để lái!");
    return;
  }
  if (s.kind === "exit") {
    const missing = landmarks(world.chapter).filter(
      (l) => l.kind === "stamp" && !save.stamps.includes(l.id),
    );
    if (missing.length) {
      say("Còn dấu " + missing.map((l) => l.name).join(", "), 4);
      return;
    }
    if (world.chapter === 4) {
      if (totalStamps() === 12) end();
      else map();
      return;
    }
    const next = world.chapter + 1;
    save.unlocked = Math.max(save.unlocked, next);
    saveNow();
    modal(
      "BƯU THIẾP ĐÃ GỬI",
      "Hoàn thành chương " + (world.chapter + 1),
      chapters[next].desc,
    );
    actions(
      button("Sang chương " + (next + 1), () => enter(next), "primary"),
      button("Ở lại khám phá", close),
    );
    return;
  }
  const ids =
    s.kind === "secret"
      ? save.secrets
      : s.kind === "food"
        ? save.foods
        : save.stamps;
  const fresh = !ids.includes(s.id);
  if (fresh) {
    ids.push(s.id);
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
    s.note,
  );
  panel.querySelector("p")?.before(cardPicture(world.chapter, s));
  if (sources[s.id]) panel.append(sourceLink(s.id));
  actions(button("Đi tiếp", close, "primary"));
  if (s.kind === "stamp" || s.kind === "bonus")
    panel.querySelector(".actions")!.append(
      button("Chụp ảnh", () => {
        close();
        void photo();
      }),
    );
}
function photo() {
  if (!active || dialog.open) return;
  const s = world.near();
  if (!s || !["stamp", "bonus"].includes(s.kind)) {
    say("Đến gần một địa danh để chụp ảnh.");
    return;
  }
  const title = s.name,
    id = s.id;
  render(true);
  canvas.toBlob(async (blob) => {
    if (!blob) return;
    try {
      await storePhoto(id, blob);
      if (!save.photos.includes(id)) save.photos.push(id);
      saveNow();
      say("Đã lưu ảnh " + title);
    } catch {
      modal(
        "ẢNH CHỤP",
        title,
        "Bộ nhớ ảnh đã đầy hoặc bị hạn chế. Bạn có thể tải ảnh xuống máy.",
      );
      const url = URL.createObjectURL(blob);
      objectUrls.push(url);
      const a = document.createElement("a");
      a.href = url;
      a.download = id + ".png";
      a.className = "primary";
      a.textContent = "Tải ảnh";
      actions(a);
    }
  });
}
function key(code: string, down: boolean) {
  if (!active || dialog.open) return;
  if (down) {
    if (!held.has(code)) {
      if (code === "jump") pressed = true;
      if (code === "interact") interact();
      if (code === "photo") photo();
      if (code === "pause") pause();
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
};
addEventListener("keydown", (e) => {
  if (!active || dialog.open || !codes[e.code] || e.ctrlKey || e.metaKey)
    return;
  e.preventDefault();
  if (!e.repeat) key(codes[e.code], true);
});
addEventListener("keyup", (e) => held.delete(codes[e.code]));
addEventListener("blur", clearInput);
document.addEventListener("visibilitychange", () => {
  clearInput();
  last = 0;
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
by("start").onclick = () =>
  active ? pause() : save.started ? enter(save.chapter, save.x) : selectHero();
by("tour").onclick = () => (active ? map() : routeInfo(preview));
by("album").onclick = album;
by("map").onclick = map;
by("options").onclick = options;
by("context").onclick = interact;
function render(clean = false) {
  const ground =
    canvas.height - (canvas.height > 300 ? 98 : 44) + Math.round(camLift);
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
  drawStreetLife(
    ctx,
    canvas.width,
    Math.round(cam),
    ground,
    world.chapter,
    save.motion ? t : 0,
  );
  world.draw(ctx, canvas.width, canvas.height, Math.round(cam), ground, t);
  if (active && !clean)
    for (const spot of landmarks(world.chapter)) {
      if (save.stamps.includes(spot.id) || Math.abs(spot.x - world.x) < 30)
        continue;
      const x = spot.x - Math.round(cam),
        y = ground - 37 + (save.motion ? Math.round(Math.sin(t * 4) * 2) : 0);
      ctx.fillStyle = "#151b26";
      ctx.fillRect(x - 8, y, 16, 12);
      ctx.fillRect(x - 3, y + 12, 6, 2);
      ctx.fillRect(x - 1, y + 14, 2, 2);
      ctx.fillStyle = spot.kind === "bonus" ? "#9bede6" : "#ffce4b";
      ctx.fillRect(x - 7, y + 1, 14, 10);
      ctx.fillStyle = "#952d25";
      for (let j = 0; j < 6; j++) {
        ctx.fillRect(x - 6 + j, y + 2 + Math.floor(j * 0.7), 1, 2);
        ctx.fillRect(x + 5 - j, y + 2 + Math.floor(j * 0.7), 1, 2);
      }
    }
}
function hint(s: Spot | undefined) {
  const id = s?.id ?? "";
  if (id === lastNear) return;
  lastNear = id;
  const b = by("context");
  b.hidden = !s || !active;
  if (s)
    b.textContent =
      (matchMedia("(pointer:coarse)").matches ? "✦  ·  " : "E  ·  ") + s.name;
}
function frame(ts: number) {
  const delta = last ? Math.max(0, Math.min((ts - last) / 1000, 0.08)) : 0;
  last = ts;
  if (!dialog.open && !document.hidden) {
    t += delta;
    if (active) {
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
      camLift +=
        (Math.max(0, -world.y - 45) - camLift) * (1 - Math.exp(-delta * 6));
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
sync();
render();
requestAnimationFrame(frame);
