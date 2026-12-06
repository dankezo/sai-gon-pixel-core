import { lookup } from "./assets";
import { flight, terminalPaving, trainingPark } from "./arrival";
import "./intro.css";
import {
  drawAir,
  lightAt,
  loadPainting,
} from "./art";
import { icon } from "./graphics";
import {
  framingArrows,
  showPrint,
  portraitId,
  shutterFlash,
  viewfinder, poseButton, loadFaces,
} from "./selfie";
import { World, type Hero } from "./world";

type Controls = "buttons" | "stick";
export interface IntroOptions {
  returning: boolean;
  onFirstFrame: () => void;
  newJourney?: boolean;
  mode: "explore" | "challenge";
  onMode: (mode: "explore" | "challenge") => void;
  onAlbum: () => void;
  onRestart: () => void;
  sound: boolean;
  motion: boolean;
  hero: Hero;
  controls: Controls;
  onStart: (hero: Hero, controls: Controls) => void;
  onResume: (hero: Hero, controls: Controls) => void;
}
type Lesson =
  "walk" | "camera" | "photo" | "bike" | "ride" | "letter" | "read" | "done";

const practiceText: Record<Lesson, [string, string, string]> = {
  walk: [
    "Đi bộ trên vỉa hè",
    "Đi sang phải. Dừng cạnh tấm biển có mũi tên để đọc chỉ dẫn.",
    "← → hoặc A D",
  ],
  camera: [
    "Nhảy lấy máy ảnh",
    "Máy ảnh bọc da nằm trên ghế gỗ phía trước. Chạm máy khi nhảy để nhặt.",
    "Space hoặc ↑",
  ],
  photo: [
    "Chụp tấm đầu tiên",
    "Mở khung ngắm, kéo để căn mặt với khung cảnh rồi bấm chụp.",
    "C mở máy ảnh",
  ],
  bike: [
    "Tìm xe Cúp",
    "Đi tiếp về bên phải đến chiếc Cúp xanh. Lại gần rồi lên xe.",
    "E để lên xe",
  ],
  ride: [
    "Dừng ở biển thư",
    "Xe tự chạy. Tới biển thư, bấm Q hoặc chạm Xuống xe.",
    "Q · Xuống xe",
  ],
  letter: [
    "Nhặt thư của Trích",
    "Đi bộ sang phải tới phong thư màu vàng.",
    "Chạm thư để nhặt",
  ],
  read: [
    "Thư của Trích",
    "Tới Sài Gòn rồi hả? Đi chơi một vòng rồi chiều ra bờ hồ với tụi tui nghen!",
    "",
  ],
  done: [
    "Sẵn sàng lên phố",
    "Trả máy tập ở đây nhé. Khi vào phố thật, chiếc máy ảnh của bạn nằm trên ghế Lê Duẩn.",
    "",
  ],
};

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls: string,
  text = "",
) {
  const el = document.createElement(tag);
  el.className = cls;
  if (text) el.textContent = text;
  return el;
}
function action(text: string, cls: string, click: () => void, mark?: string) {
  const button = element("button", cls, text);
  button.type = "button";
  if (mark) button.prepend(icon(mark));
  button.onclick = click;
  return button;
}

export function openIntro(
  host: HTMLElement,
  options: IntroOptions,
): () => void {
  for (const name of ["scene-sky", "scene-terminal", "scene-props"])
    void loadPainting(name).catch(() => {});
  const root = element("section", "sg-intro");
  root.setAttribute("aria-label", "Một vòng Sài Gòn");
  const scene = element("canvas", "sg-intro-scene");
  scene.setAttribute("aria-hidden", "true");
  const desk = element("div", "sg-intro-desk");
  const landing = element("div", "sg-intro-landing");
  const eyebrow = element("p", "sg-intro-kicker", "SỔ ĐÓNG DẤU · SÀI GÒN");
  const heading = element("h1", "sg-intro-title");
  heading.append(
    element("span", "", "Một vòng"),
    element("strong", "", "Sài Gòn"),
  );
  const lede = element(
    "p",
    "sg-intro-lede",
    "Hai mươi điểm hẹn, một chiếc máy ảnh và cuốn sổ còn thơm mùi giấy.",
  );
  const setup = element("div", "sg-intro-setup");
  const heroes = element("div", "sg-intro-heroes");
  heroes.setAttribute("role", "group");
  heroes.setAttribute("aria-label", "Chọn nhân vật");
  const controlSetup = element("div", "sg-intro-controls-choice");
  controlSetup.setAttribute("role", "group");
  controlSetup.setAttribute("aria-label", "Chọn điều khiển cảm ứng");
  const heroRow = element("div", "sg-intro-choice-row");
  const controlRow = element("div", "sg-intro-choice-row");
  heroRow.append(element("span", "sg-intro-field", "Bạn đồng hành"), heroes);
  controlRow.append(element("span", "sg-intro-field", "Cảm ứng"), controlSetup);
  setup.append(heroRow);
  if (matchMedia("(pointer:coarse)").matches || navigator.maxTouchPoints)
    setup.append(controlRow);
  const modeRow = element("div", "sg-intro-choice-row"),
    modes = element("div", "sg-intro-heroes");
  const modeNote = element("p", "sg-mode-note");
  const selectMode = (mode: "explore" | "challenge") => {
    options.onMode(mode);
    for (const b of modes.querySelectorAll("button"))
      b.setAttribute("aria-pressed", String(b.dataset.mode === mode));
    modeNote.textContent =
      mode === "explore"
        ? "Tự chọn phố, ghé bờ hồ bất cứ lúc nào."
        : "Hoàn thành các mục của phố để mở phố kế tiếp.";
  };
  for (const [key, label] of [
    ["explore", "Khám phá"],
    ["challenge", "Phiêu lưu"],
  ] as const) {
    const b = action(label, "sg-intro-secondary", () => selectMode(key));
    b.dataset.mode = key;
    modes.append(b);
  }
  modeRow.append(element("span", "sg-intro-field", "Cách chơi"), modes);
  setup.append(modeRow, modeNote);
  selectMode(options.mode);
  if (options.returning) setup.hidden = true;
  const primary = element("div", "sg-intro-actions");
  const practice = element("div", "sg-intro-practice");
  const caption = element("div", "sg-intro-caption");
  caption.setAttribute("role", "status");
  caption.setAttribute("aria-live", "polite");
  const lessonCount = element("p", "sg-intro-kicker"),
    title = element("h2", ""),
    detail = element("p", "sg-intro-detail");
  const help = element("details", "sg-trial-help");
  const helpToggle = element("summary", "", "?");
  helpToggle.setAttribute("aria-label", "Mở hoặc gấp gợi ý");
  const cue = element("span","sg-lesson-icon");
  cue.setAttribute("aria-hidden","true");
  const lessonIcons: Record<Lesson,string> = {walk:"right",camera:"jump",photo:"camera",bike:"bike",
    ride:"bike",letter:"mail",read:"mail",done:"map"};
  help.append(helpToggle, detail);
  const keys = element("span", "sg-intro-keys");
  const trialAction = element("div", "sg-intro-task-button");
  const pad = element("div", "sg-intro-pad"),
    dpad = element("div", "sg-intro-dpad"),
    tools = element("div", "sg-intro-tools");
  const letterbox = element("div", "sg-intro-location", "Lê Duẩn · 07:15");
  const view = element("dialog", "sg-intro-finder");
  const guide = element("dialog", "sg-sign-reader");
  guide.setAttribute("aria-label", "Biển hướng dẫn");
  const signPrompt = action(touchLabel(), "sg-read-sign", openSign);
  signPrompt.hidden = true;
  function touchLabel() { return matchMedia("(pointer:coarse)").matches ? "Đọc" : "[E] Đọc"; }
  const route = { first:309, jump:433, camera:502, bikeSign:628, bike:715, brake:935, letter:1020, end:1140 };
  const signs: { x:number; lesson:Lesson; icon:string }[] = [
    {x:route.first,lesson:"walk",icon:"→"}, {x:route.jump,lesson:"camera",icon:"↑"},
    {x:route.bikeSign,lesson:"bike",icon:"R"}, {x:route.brake-12,lesson:"letter",icon:"✉"}
  ];
  function readable() {
    if (!training || ["photo","read","done","ride"].includes(lesson)) return;
    return signs.find(s => Math.abs(s.x-world.x) <= 30);
  }
  function openSign() {
    const sign = readable();
    if (!sign || guide.open) return;
    clear();
    const [name,body,key] = practiceText[sign.lesson];
    const closeSign = action("Đi tiếp", "sg-intro-cta", () => guide.close());
    const illustration = element("canvas", "sg-guide-art");
    illustration.width = 72; illustration.height = 46;
    const ink = illustration.getContext("2d")!;
    ink.imageSmoothingEnabled = false;
    ink.fillStyle = "#dce4cb"; ink.fillRect(0,0,72,46);
    ink.fillStyle = "#ab9277"; ink.fillRect(0,38,72,2);
    const sprite = lookup(hero === "Trang" ? "actors-trang" : "actors-dung");
    if (sprite) ink.drawImage(sprite, (sign.lesson === "camera" ? 5 : 2)*96,0,96,96,1,0,42,42);
    ink.fillStyle = "#835432"; ink.fillRect(46,25,3,13);
    ink.fillStyle = "#34585a"; ink.fillRect(35,7,27,19);
    ink.fillStyle = "#ffdf96"; ink.textAlign = "center"; ink.font = "bold 15px monospace";
    ink.fillText(sign.icon,48,22);
    illustration.setAttribute("aria-hidden","true");
    guide.replaceChildren(illustration,element("small","", "BIỂN CHỈ DẪN"), element("h2","",name),
      element("p","",body),element("strong","",touch ? ({walk:"Giữ nút phải",camera:"Chạm Nhảy",bike:"Chạm Lên xe",letter:"Đi bộ chạm thư"} as Partial<Record<Lesson,string>>)[sign.lesson] ?? "" : key),closeSign);
    guide.show();
    closeSign.focus({preventScroll:true});
  }
  const focusBefore = document.activeElement;
  const lifetime = new AbortController();
  let hero = options.hero,
    controls = options.controls;
  let world = new World(0, hero, 267);
  let training = false,
    lesson: Lesson = "walk",
    frame = 0,
    closed = false,
    captured = false;
  let camera = 0,
    clock = 0,
    previous = 0,
    carry = 0,
    lastDraw = -100;
  let cabinVoice: HTMLAudioElement | undefined;
  function stopCabinVoice() {
    cabinVoice?.pause();
    cabinVoice = undefined;
  }
  let firstFrame = true;
  function presented() {
    if (!firstFrame) return;
    firstFrame = false;
    options.onFirstFrame();
  }
  let flightTime = -1;
  let jumpPressed = false;
  const cabin = element("div","sg-cabin");cabin.hidden=true;
  const cabinName=element("strong",""), cabinLine=element("p","");
  const skipFlight=action("Bỏ qua", "sg-intro-skip",()=>{flightTime=-1;cabin.hidden=true;begin();});
  cabin.append(cabinName,cabinLine,skipFlight);root.append(cabin);
  function arrive() {
    clear(); landing.hidden=true;desk.hidden=true;letterbox.hidden=true;root.dataset.mode="flight";
    if (options.sound) {
      const inline = (window as Window & {saigonSounds?: Record<string,string>}).saigonSounds?.cabin;
      cabinVoice = new Audio(inline ?? new URL("sfx/cabin.mp3", document.baseURI).href);
      cabinVoice.volume = 0.65;
      void cabinVoice.play().catch(() => {});
    }
    for (const part of ["wood","west","east","top"]) void loadPainting("tamarind0-"+part).catch(()=>{});
    void loadFaces(hero).catch(() => {});
    flightTime=0;cabin.hidden=false;skipFlight.focus({preventScroll:true});
  }
  const held = new Set<string>();
  const touch = matchMedia("(pointer: coarse)").matches;
  const reduced = !options.motion || matchMedia("(prefers-reduced-motion: reduce)").matches;
  root.classList.toggle("motion-off", reduced);
  const observer = new ResizeObserver(size);
  const spots = world.spots.filter((s) => s.id === "dinh");

  const keysToAction: Record<string, string> = {
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right",
    Space: "jump",
    ArrowUp: "jump",
    KeyC: "photo",
    KeyE: "interact",
    KeyR: "interact",
    KeyQ: "dismount",
  };

  function clear() {
    held.clear();
    jumpPressed = false;
    carry = 0;
  }
  function cleanup() {
    if (closed) return;
    closed = true;
    stopCabinVoice();
    cancelAnimationFrame(frame);
    observer.disconnect();
    lifetime.abort();
    clear();
    if (view.open) view.close();
    root.remove();
    if (focusBefore instanceof HTMLElement && focusBefore.isConnected)
      focusBefore.focus({ preventScroll: true });
  }
  function start() {
    options.onStart(hero, controls);
    cleanup();
  }
  function resume() {
    options.onResume(hero, controls);
    cleanup();
  }
  function choices() {
    for (const btn of heroes.querySelectorAll("button"))
      btn.setAttribute("aria-pressed", String(btn.dataset.hero === hero));
    for (const btn of controlSetup.querySelectorAll("button"))
      btn.setAttribute(
        "aria-pressed",
        String(btn.dataset.controls === controls),
      );
    root.dataset.controls = controls;
  }
  for (const name of ["Dũng", "Trang"] as const) {
    const button = action(name, "sg-intro-hero", () => {
      hero = name;
      world.hero = name;
      choices();
    });
    button.dataset.hero = name;
    const thumb = element("span", "sg-intro-portrait");
    const face = new Image();
    face.alt = "";
    thumb.append(face);
    button.prepend(thumb);
    void loadPainting(portraitId(name))
      .then((img) => {
        if (!closed) face.src = img.src;
      })
      .catch(() => {
        thumb.hidden = true;
      });
    heroes.append(button);
  }
  for (const [value, text] of [
    ["buttons", "Nút trái / phải"],
    ["stick", "Cần gạt"],
  ] as const) {
    const b = action(
      text,
      "sg-intro-choice",
      () => {
        controls = value;
        choices();
      },
      value === "buttons" ? "right" : "gear",
    );
    b.dataset.controls = value;
    controlSetup.append(b);
  }
  choices();

  function setLesson(next: Lesson) {
    lesson = next;
    if (next === "letter" && !world.spots.some((s) => s.id === "thu-tap"))
      world.spots.push({
        kind: "secret",
        x: route.letter,
        y: 0,
        id: "thu-tap",
        name: "Thư của Trích",
        note: "",
      });
    root.dataset.lesson = next;
    const order = Object.keys(practiceText).indexOf(next);
    lessonCount.textContent =
      next === "done"
        ? "VÒNG 0 · ĐÃ HOÀN THÀNH"
        : "VÒNG 0 · " + (order + 1) + " / 7";
    [title.textContent, detail.textContent, keys.textContent] = practiceText[next];
    cue.replaceChildren(icon(lessonIcons[next]));
    title.prepend(cue);
    help.hidden = next === "read" || next === "done";
    if (help.hidden) { help.open = false; trialAction.before(detail); }
    else help.append(detail);
    if (touch) {
      const hints: Partial<Record<Lesson, string>> = {
        walk:
          controls === "stick" ? "Đẩy cần sang phải →" : "Giữ mũi tên phải →",
        camera: "Chạm nút nhảy cạnh ghế",
        photo: "Chạm Mở máy ảnh",
        bike: "Chạm Lên xe khi đứng cạnh xe",
        ride: "Tới biển thư, chạm Xuống xe",
      };
      if (hints[next]) keys.textContent = hints[next]!;
    }
    if (next === "photo" || next === "read" || next === "done") world.vx = 0;
    pad.hidden = next === "photo" || next === "read" || next === "done";
    keys.hidden = next === "done" || next === "read";
    trialAction.replaceChildren();
    if (next === "photo")
      trialAction.append(
        action("Mở máy ảnh", "sg-intro-cta", () => void takePhoto(), "camera"),
      );
    if (next === "read")
      trialAction.append(
        action("Đã đọc thư", "sg-intro-cta", () => setLesson("done"), "mail"),
      );
    if (next === "done") {
      clear();
      trialAction.append(
        action("Bắt đầu hành trình", "sg-intro-cta", start, "play"),
      );
      trialAction.querySelector("button")?.focus({ preventScroll: true });
    }
  }
  function begin() {
    stopCabinVoice();
    training = true;
    desk.hidden=true;
    clear();
    root.dataset.mode = "practice";
    landing.hidden = true;
    letterbox.hidden = true;
    practice.hidden = false;
    world = new World(0, hero, 267);
    world.useMap("vong-tap", 245, route.end, route.first);
    world.spots = world.spots.filter(
      (s) => s.kind === "camera" || s.kind === "ride",
    );
    for (const stop of world.spots) stop.x = stop.kind === "camera" ? route.camera : route.bike;
    world.platforms = [{left:route.camera-21, right:route.camera+21, y:-13, style:"bench"}];

    camera = Math.max(0, world.x - scene.width * 0.32);
    captured = false;
    setLesson("walk");
    scene.tabIndex = -1;
    scene.focus({ preventScroll: true });
  }
  async function takePhoto() {
    if (!training || lesson !== "photo" || view.open || closed) return;
    clear();
    view.replaceChildren();
    const top = element("header", "sg-intro-camera-head");
    const dismiss = action("Trở về", "sg-intro-secondary", () => view.close());
    top.append(element("strong", "", "Tập căn ảnh"), dismiss);
    const preview = element("canvas", "sg-intro-view");
    preview.tabIndex = 0;
    preview.setAttribute("aria-label", "Kéo hoặc dùng phím hướng để căn ảnh");
    const row = element("div", "sg-intro-camera-actions");
    let ready = false;
    const snap = action(
      "Chụp thử",
      "sg-intro-cta",
      () => {
        if (!ready) return;
        captured = true;
        showPrint(root, preview);
        view.close();
        shutterFlash(root, !reduced);
        setLesson("bike");
      },
      "camera",
    );
    snap.disabled = true;
    row.append(snap);
    view.append(top, preview, row);
    view.showModal();
    try {
      const controller = await viewfinder(
        preview,
        hero,
        spots[0],
        0,
        world.x,
        !reduced,
      );
      if (closed || !view.open || !preview.isConnected) return;
      framingArrows(preview, controller.shift);
      row.prepend(poseButton(controller.setPose));
      row.prepend(action("Đổi bên", "sg-intro-secondary", controller.flip));
      ready = true;
      snap.disabled = false;
      preview.focus();
    } catch {
      if (view.open)
        row.prepend(
          element("p", "", "Ảnh chưa tải được. Trở về và mở máy để thử lại."),
        );
    }
  }
  function press(control: string) {
    if (!training || lesson === "done" || view.open || held.has(control))
      return;
    if (control === "interact" && readable()) { openSign(); return; }
    held.add(control);
    if (control === "jump") jumpPressed = true;
    if (control === "photo") void takePhoto();
    if (control === "interact" && lesson === "bike" && captured && world.ride())
      setLesson("ride");
    if (
      (control === "dismount" || control === "interact") &&
      lesson === "ride" &&
      world.x >= route.brake
    ) {
      world.dismount();
      setLesson("letter");
    }
  }
  function holdButton(label: string, control: string, mark: string) {
    const b = element("button", "sg-intro-control");
    b.type = "button";
    b.append(icon(mark));
    b.setAttribute("aria-label", label);
    b.onpointerdown = (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      press(control);
    };
    b.onlostpointercapture =
      b.onpointerup =
      b.onpointercancel =
        () => held.delete(control);
    return b;
  }
  const stick = element("div", "sg-intro-stick");
  stick.setAttribute("aria-label", "Cần gạt di chuyển");
  const knob = element("span", "");
  stick.append(knob);
  const point = (e: PointerEvent) => {
    const r = stick.getBoundingClientRect(),
      dx = Math.max(
        -1,
        Math.min(1, (e.clientX - r.left - r.width / 2) / (r.width * 0.36)),
      );
    held.delete("left");
    held.delete("right");
    if (Math.abs(dx) > 0.18) press(dx < 0 ? "left" : "right");
    knob.style.translate = Math.round(dx * 14) + "px 0";
  };
  stick.onpointerdown = (e) => {
    e.preventDefault();
    stick.setPointerCapture(e.pointerId);
    point(e);
  };
  stick.onpointermove = (e) => {
    if (stick.hasPointerCapture(e.pointerId)) point(e);
  };
  stick.onpointerup =
    stick.onpointercancel =
    stick.onlostpointercapture =
      () => {
        held.delete("left");
        held.delete("right");
        knob.style.translate = "";
      };
  dpad.append(
    holdButton("Đi trái", "left", "left"),
    holdButton("Đi phải", "right", "right"),
  );
  const interact = holdButton("Lên xe", "interact", "bike");
  interact.classList.add("sg-ride-control");
  const rideLabel = element("span", "", "Lên xe");
  interact.append(rideLabel);
  tools.append(interact, holdButton("Nhảy", "jump", "jump"));
  pad.append(dpad, stick, tools);
  caption.append(lessonCount, title, keys, trialAction);
  practice.append(caption, help, pad, signPrompt, guide);
  practice.hidden = true;
  const landStart = action(
    options.returning ? "Tiếp tục hành trình" : "Chơi ngay",
    "sg-intro-cta",
    options.returning ? resume : arrive,
    "play",
  );
  primary.append(landStart);
  if (options.returning) primary.append(action("Xem album", "sg-intro-secondary", options.onAlbum, "camera"));

  if (options.returning)
    primary.append(
      action("Chơi lại từ đầu", "sg-intro-secondary", options.onRestart),
    );
  landing.append(eyebrow, heading, lede, setup, primary);
  desk.append(landing);
  letterbox.hidden = true;
  root.append(scene, desk, practice, letterbox, view);
  host.append(root);
  landStart.focus({ preventScroll: true });
  function size() {
    const w = root.clientWidth,
      h = root.clientHeight;
    if (!w || !h) return;
    const nativeHeight = h > w ? 398 : 304,
      nativeWidth = Math.max(1, Math.round((w / h) * nativeHeight));
    if (scene.width !== nativeWidth || scene.height !== nativeHeight) {
      scene.width = nativeWidth;
      scene.height = nativeHeight;
    }
  }
  size();
  observer.observe(root);
  function keyboard(event: KeyboardEvent) {
    if (closed) return;
    if (event.target === helpToggle && ["Space", "Enter"].includes(event.code)) return;
    if (guide.open) {
      if (event.code === "KeyE" || event.code === "Escape") { event.preventDefault(); event.stopImmediatePropagation(); if (event.type === "keydown" && !event.repeat) guide.close(); }
      return;
    }
    const control = keysToAction[event.code];
    if (!control) return;
    if (view.open) return;
    if (
      event.code === "Space" &&
      (!training || lesson === "done" || lesson === "read") &&
      event.target instanceof HTMLButtonElement
    )
      return;
    if (!training) return;
    event.stopImmediatePropagation();
    event.preventDefault();
    if (event.type === "keydown") {
      if (!event.repeat) press(control);
    } else held.delete(control);
  }
  for (const name of ["keydown", "keyup"] as const)
    window.addEventListener(name, keyboard, {
      capture: true,
      signal: lifetime.signal,
    });
  window.addEventListener("blur", clear, { signal: lifetime.signal });
  document.addEventListener("visibilitychange", () => {
    if (!cabinVoice || cabinVoice.ended) return;
    if (document.hidden) cabinVoice.pause();
    else if (flightTime >= 0) void cabinVoice.play().catch(() => {});
  }, { signal: lifetime.signal });
  const g = scene.getContext("2d", { alpha: false })!;
  const figures = document.createElement("canvas"),
    fg = figures.getContext("2d")!;
  const animate = (now: number) => {
    if (closed) return;
    const delta = Math.min(0.08, Math.max(0, (now - (previous || now)) / 1000));
    previous = now;
    if (!document.hidden && !view.open) {
      clock += delta;
      if (flightTime >= 0) {
        flightTime += delta;
        const sceneTime = flightTime < 4.8 ? flightTime * (3.9 / 4.8) : flightTime - 0.9;
        const beat = sceneTime < 3.9 ? 0 : sceneTime < 6.6 ? 1 : 2;
        const text = ["Thưa quý khách, máy bay sẽ đáp xuống Sài Gòn trong năm phút nữa. Mời anh chị thắt dây an toàn.", "Ủa, sao cái ba lô có dây kéo màu đỏ vậy ta…", "Đáp đúng giờ. Mà hình như… xuống hơi sớm!"][beat];
        if (cabinLine.textContent !== text) { cabinName.textContent = beat === 0 ? "Tiếp viên" : hero; cabinLine.textContent=text; }
        flight(g,scene.width,scene.height,reduced ? [1.5,5.4,7.7][beat] : sceneTime,hero,reduced);
        presented();
        if(sceneTime>=9.4){flightTime=-1;cabin.hidden=true;begin();}
        frame=requestAnimationFrame(animate);
        return;
      }
      if (training && lesson !== "done" && !guide.open) {
        carry += delta;
        while (carry >= 1 / 60) {
          if (
            lesson === "photo" ||
            lesson === "read" ||
            (lesson === "ride" && world.x >= route.brake+12)
          ) {
            carry = 0;
            break;
          }
          world.step(1 / 60, {
            dir: Number(held.has("right")) - Number(held.has("left")),
            jump: held.has("jump"),
            pressed: jumpPressed,
          });
          jumpPressed = false;
          carry -= 1 / 60;
        }
        if (lesson === "walk" && world.x >= route.first+25) setLesson("camera");
        if (lesson === "camera" || lesson === "bike") {
          const target = world.spots.find(
            (s) => s.kind === (lesson === "camera" ? "camera" : "ride"),
          )!;
          const dx = target.x - world.x,
            near = Math.abs(dx) < (lesson === "camera" ? 10 : 26);
          const tip = near
            ? lesson === "camera"
              ? "Nhảy tại đây ↑"
              : touch
                ? "Lên xe ngay · chạm nút"
                : "Lên xe ngay · E"
            : dx < 0
              ? "← Quay sang trái"
              : "Đi tiếp sang phải →";
          if (keys.textContent !== tip) keys.textContent = tip;
        }
        if (lesson === "camera" && world.hasCamera) setLesson("photo");
        if (
          lesson === "ride" &&
          world.x >= route.brake &&
          !keys.textContent?.includes("tại biển thư")
        )
          keys.textContent = touch
            ? "Chạm Xuống xe tại biển thư"
            : "Q · Xuống xe tại biển thư";
        if (lesson === "letter" && world.collectedSecrets.has("thu-tap")) {
          clear();
          setLesson("read");
        }
        if (lesson === "ride" && !world.rideLeft) {
          world.fuelReadyAt = 0;
          setLesson("bike");
        }
        interact.hidden = lesson !== "bike" && lesson !== "ride";
        const rideHint = lesson === "ride" ? "Xuống xe" : "Lên xe";
        if (rideLabel.textContent !== rideHint) {
          rideLabel.textContent = rideHint;
          interact.setAttribute("aria-label", rideHint);
        }
        camera +=
          (Math.max(0, world.x - scene.width * 0.37) - camera) *
          Math.min(1, delta * 9);
      }
      if (now - lastDraw > 30) {
        lastDraw = now;
        const w = scene.width,
          h = scene.height,
          ground = Math.round(h * (w < h ? 0.78 : 0.8));
        const x = training
          ? Math.round(camera)
          : Math.round(spots[0].x - w * (w < h ? 0.63 : 0.73));
        const t = reduced ? 0 : clock;
        g.imageSmoothingEnabled = false;
        if (training) {
          const terminal = lookup("scene-terminal");
          if (terminal) {
            g.fillStyle="#a6c9d5";
            g.fillRect(0,0,w,h);
            const scale = Math.max(
              (w + 90) / terminal.width,
              h / terminal.height,
            );
            const dw = terminal.width * scale,
              dh = terminal.height * scale;
            g.drawImage(
              terminal,
              Math.round(
                -(dw - w) * Math.max(0, Math.min(1, (world.x - 245) / (route.end-245))),
              ),
              Math.round(ground - dh * 0.76),
              dw,
              dh,
            );
            g.fillStyle = "rgba(236,225,198,.22)";
            g.fillRect(0,0,w,ground);
            terminalPaving(g, x, ground, w, h);
          } else trainingPark(g, w, h, ground, x, t);
        } else {
          const sky = lookup("scene-sky"),
            props = lookup("scene-props");
          if (sky) {
            const scale = Math.max(w / 480, h / 480) * 1.075;
            const length = 480 * scale;
            g.drawImage(
              sky,
              (w - length) * (0.5 + Math.sin(t * 0.082) * 0.43),
              (h - length) * 0.61,
              length,
              length,
            );
            if (props) {
              const travel = reduced
                ? 0.69
                : 0.36 + t * 0.034;
              const size = Math.min(112, w * 0.32);
              g.drawImage(
                props,
                384,
                256,
                128,
                128,
                w * travel,
                h * 0.32 - size + Math.sin(t * 0.4) * 2,
                size,
                size,
              );
            }
          } else {
            g.fillStyle = "#75647b";
            g.fillRect(0, 0, w, h);
          }
        }
        if (training) {
          if (figures.width !== w || figures.height !== h) {
            figures.width = w;
            figures.height = h;
          }
          fg.clearRect(0, 0, w, h);
          fg.imageSmoothingEnabled = false;

          const currentSign = readable();
          signPrompt.hidden = !currentSign || guide.open;
          if (currentSign) {
            signPrompt.style.left = (currentSign.x-x)/w*100+"%";
            signPrompt.style.top = (ground-31)/h*100+"%";
          }
          for (const sign of signs) {
            const sx = Math.round(sign.x-x), foot = ground;
            if (sx < -14 || sx > w+14) continue;
            fg.fillStyle="#766657"; fg.fillRect(sx-3,foot,8,1);
            fg.fillStyle="#755740"; fg.fillRect(sx-2,foot-23,3,23);
            fg.fillStyle="#354548"; fg.fillRect(sx-10,foot-30,20,13);
            fg.fillStyle="#e5ce9e"; fg.fillRect(sx-9,foot-29,18,11);
            fg.fillStyle="#4b514a"; fg.textAlign="center"; fg.font="bold 10px monospace";
            fg.fillText(sign.icon,sx,foot-20);
          }
          world.draw(fg, w, h, x, ground, t);
          fg.save();
          fg.globalCompositeOperation = "source-atop";
          fg.fillStyle =
            "rgba(66,77,96," + (0.05 + 0.1 * (1 - lightAt(world.x, 0))) + ")";
          fg.fillRect(0, 0, w, h);
          fg.restore();
          g.drawImage(figures, 0, 0);
          world.drawPickupArrows(g,w,x,ground,t);

        }

        if (!reduced) drawAir(g, w, h, ground, x, 0, t);
        presented();
      }
    }
    frame = requestAnimationFrame(animate);
  };
  frame = requestAnimationFrame(animate);
  if (options.newJourney) arrive();
  return cleanup;
}
