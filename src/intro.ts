import { flight, signposts, trainingPark } from "./arrival";
import "./intro.css";
import {
  drawScene,
  drawForeground,
  drawAir,
  lightAt,
  loadPainting,
  loadScene,
} from "./art";
import { icon } from "./graphics";
import { portraitId, shutterFlash, viewfinder } from "./selfie";
import { World, type Hero } from "./world";

type Controls = "buttons" | "stick";
export interface IntroOptions {
  returning: boolean;
  sound: boolean;
  hero: Hero;
  controls: Controls;
  onStart: (hero: Hero, controls: Controls) => void;
  onResume: (hero: Hero, controls: Controls) => void;
}
type Lesson = "walk" | "camera" | "photo" | "bike" | "ride" | "done";

const practiceText: Record<Lesson, [string, string, string]> = {
  walk: [
    "Đi bộ trên vỉa hè",
    "Đi sang phải, đến dãy ghế bên Dinh.",
    "← → hoặc A D",
  ],
  camera: [
    "Nhảy lấy máy ảnh",
    "Máy ảnh bọc da nằm trên chiếc ghế thứ hai. Chạm máy khi nhảy để nhặt.",
    "Space hoặc ↑",
  ],
  photo: [
    "Chụp tấm đầu tiên",
    "Mở khung ngắm, kéo để căn mặt cùng hàng rèm đá của Dinh rồi bấm chụp.",
    "P mở máy ảnh",
  ],
  bike: [
    "Tìm xe Cúp",
    "Đi tiếp về bên phải đến chiếc Cúp xanh. Lại gần rồi lên xe.",
    "E để lên xe",
  ],
  ride: [
    "Lái xe tới cuối sân",
    "Giữ hướng phải để lái qua cờ tập. Mỗi lượt chạy 20 giây, xăng hồi sau 60 giây thực.",
    "→ để lái",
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
  setup.append(heroRow, controlRow);
  const primary = element("div", "sg-intro-actions");
  const practice = element("div", "sg-intro-practice");
  const caption = element("div", "sg-intro-caption");
  caption.setAttribute("role", "status");
  caption.setAttribute("aria-live", "polite");
  const lessonCount = element("p", "sg-intro-kicker"),
    title = element("h2", ""),
    detail = element("p", "sg-intro-detail");
  const keys = element("span", "sg-intro-keys");
  const trialAction = element("div", "sg-intro-task-button");
  const pad = element("div", "sg-intro-pad"),
    dpad = element("div", "sg-intro-dpad"),
    tools = element("div", "sg-intro-tools");
  const letterbox = element("div", "sg-intro-location", "Lê Duẩn · 07:15");
  const view = element("dialog", "sg-intro-finder");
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
    flightTime=0;cabin.hidden=false;skipFlight.focus({preventScroll:true});
  }
  const held = new Set<string>();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const observer = new ResizeObserver(size);
  const spots = world.spots.filter((s) => s.id === "dinh");
  for (const site of spots) void loadScene(site.id).catch(() => {});
  const keysToAction: Record<string, string> = {
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right",
    Space: "jump",
    ArrowUp: "jump",
    KeyP: "photo",
    KeyE: "interact",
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
    cleanup();
    options.onStart(hero, controls);
  }
  function resume() {
    cleanup();
    options.onResume(hero, controls);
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
    root.dataset.lesson = next;
    const order = Object.keys(practiceText).indexOf(next);
    lessonCount.textContent =
      next === "done"
        ? "VÒNG 0 · ĐÃ HOÀN THÀNH"
        : "VÒNG 0 · " + (order + 1) + " / 5";
    [title.textContent, detail.textContent, keys.textContent] =
      practiceText[next];
    keys.hidden = next === "done";
    trialAction.replaceChildren();
    if (next === "photo")
      trialAction.append(
        action("Mở máy ảnh", "sg-intro-cta", () => void takePhoto(), "camera"),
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
    camera = Math.max(0, world.x - scene.width * 0.32);
    captured = false;
    setLesson("walk");
    skip.focus({ preventScroll: true });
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
    held.add(control);
    if (control === "jump") jumpPressed = true;
    if (control === "photo") void takePhoto();
    if (control === "interact" && captured && world.ride()) setLesson("ride");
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
  const interact = holdButton("Lên xe", "interact", "stamp");
  tools.append(interact, holdButton("Nhảy", "jump", "jump"));
  pad.append(dpad, stick, tools);
  const skip = action("Vào phố ngay", "sg-intro-skip", start);
  caption.append(lessonCount, title, detail, keys, trialAction);
  practice.append(caption, skip, pad);
  practice.hidden = true;
  const landStart = action(
    options.returning ? "Tiếp tục hành trình" : "Vào vòng tập",
    "sg-intro-cta",
    options.returning ? resume : arrive,
    "play",
  );
  primary.append(
    landStart,
    action(
      options.returning ? "Tập lại từ đầu" : "Vào phố ngay",
      "sg-intro-secondary",
      options.returning ? arrive : start,
    ),
  );
  landing.append(eyebrow, heading, lede, setup, primary);
  desk.append(landing);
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
    const control = keysToAction[event.code];
    if (!control) return;
    if (view.open) {
      // Keep the main world still; the viewfinder handles its own arrows.
      if (event.target === view.querySelector("canvas")) return;
      if (event.target instanceof HTMLButtonElement) return;
    }
    if (
      event.code === "Space" &&
      (!training || lesson === "done") &&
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
        if(sceneTime>=9.4){flightTime=-1;cabin.hidden=true;begin();}
        frame=requestAnimationFrame(animate);
        return;
      }
      if (training && lesson !== "done") {
        carry += delta;
        while (carry >= 1 / 60) {
          world.step(1 / 60, {
            dir: Number(held.has("right")) - Number(held.has("left")),
            jump: held.has("jump"),
            pressed: jumpPressed,
          });
          jumpPressed = false;
          carry -= 1 / 60;
        }
        if (lesson === "walk" && world.x >= 306) setLesson("camera");
        if (lesson === "camera" || lesson === "bike") {
          const target = world.spots.find(
            (s) => s.kind === (lesson === "camera" ? "camera" : "ride"),
          )!;
          const dx = target.x - world.x,
            near = Math.abs(dx) < (lesson === "camera" ? 10 : 26);
          const tip = near
            ? lesson === "camera"
              ? "Nhảy tại đây ↑"
              : "Lên xe ngay · E"
            : dx < 0
              ? "← Quay sang trái"
              : "Đi tiếp sang phải →";
          if (keys.textContent !== tip) keys.textContent = tip;
        }
        if (lesson === "camera" && world.hasCamera) setLesson("photo");
        if (lesson === "ride" && world.x >= 646) setLesson("done");
        if (lesson === "ride" && !world.rideLeft) {
          world.fuelReadyAt = 0;
          setLesson("bike");
        }
        interact.hidden = lesson !== "bike";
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
        if(training) trainingPark(g,w,h,ground,x,t);
        else drawScene(g, w, h, x, ground, 0, t, spots, world.x);
        if (training) {
          if (figures.width !== w || figures.height !== h) {
            figures.width = w;
            figures.height = h;
          }
          fg.clearRect(0, 0, w, h);
          fg.imageSmoothingEnabled = false;
          signposts(g,x,ground,w);
          world.draw(fg, w, h, x, ground, t);
          fg.save();
          fg.globalCompositeOperation = "source-atop";
          fg.fillStyle =
            "rgba(66,77,96," + (0.05 + 0.1 * (1 - lightAt(world.x, 0))) + ")";
          fg.fillRect(0, 0, w, h);
          fg.restore();
          g.drawImage(figures, 0, 0);
          if (lesson === "ride") {
            const pole = Math.round(646 - x);
            g.fillStyle = "#796d54";
            g.fillRect(pole, ground - 33, 2, 33);
            g.fillStyle = "#f5dc9a";
            g.fillRect(pole + 1, ground - 33, 13, 6);
            g.fillStyle = "#a65243";
            g.fillRect(pole + 1, ground - 31, 9, 2);
          }
        }
        if(!training) drawForeground(g, w, h, x, ground, 0, t, world.x);
        if (!reduced) drawAir(g, w, h, ground, x, 0, t);
      }
    }
    frame = requestAnimationFrame(animate);
  };
  frame = requestAnimationFrame(animate);
  return cleanup;
}
