const cover = document.querySelector<HTMLElement>("#scene-load")!;
const previous = cover.querySelector("canvas")!;
const label = cover.querySelector("span")!;
const retry = cover.querySelector("button")!;
let turn = 0;
let closing: Animation | undefined;

export function holdScene(name: string, style: "snapshot" | "curtain" = "snapshot", motion = true) {
  const id = ++turn;
  const from = document.querySelector<HTMLCanvasElement>(
    "#special:not([hidden]) .lake-ready .lake-canvas, #special:not([hidden]) .sg-intro-scene, #stage:not([inert])[data-ready] #game",
  );
  closing?.cancel();
  closing = undefined;
  const curtain = style === "curtain";
  if (curtain) previous.hidden = true;
  if (!curtain && from && (cover.hidden || cover.classList.contains("revealing"))) {
    previous.width = from.width;
    previous.height = from.height;
    const brush = previous.getContext("2d")!;
    brush.drawImage(from, 0, 0);
    const actors = document.querySelector<HTMLCanvasElement>("#street-actors");
    if (from.id === "game" && actors) brush.drawImage(actors, 0, 0);
    previous.hidden = false;
  }
  cover.hidden = false;
  delete cover.dataset.painted;
  cover.classList.remove("revealing");
  cover.classList.toggle("held-frame", !previous.hidden);
  cover.classList.toggle("trial-curtain", curtain);
  cover.classList.remove("load-failed");
  label.textContent = name;
  retry.hidden = true;
  retry.onclick = null;
  const reduced = !motion || matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (curtain && !reduced) {
    closing = cover.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "ease-in" });
  }
  return {
    covered: closing?.finished.catch(() => {}) ?? Promise.resolve(),
    current: () => id === turn,
    reveal() {
      if (id !== turn) return;
      cover.dataset.painted = "yes";
      // Let the incoming canvas paint before starting the crossfade.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (id !== turn) return;
        cover.classList.add("revealing");
        setTimeout(() => {
          if (id !== turn) return;
          cover.hidden = true;
          previous.hidden = true;
          previous.width = previous.height = 1;
        }, reduced ? 0 : curtain ? 225 : 390);
      }));
    },
    failed(again: () => void) {
      if (id !== turn) return;
      cover.classList.add("load-failed");
      label.textContent = "Chưa tải được cảnh.";
      retry.hidden = false;
      retry.onclick = () => {
        if (id !== turn || retry.hidden) return;
        retry.hidden = true;
        cover.classList.remove("load-failed");
        label.textContent = name;
        again();
      };
    },
  };
}
document.addEventListener("keydown", event => {
  if (cover.hidden || cover.dataset.painted || cover.classList.contains("revealing") || event.target === retry ||
      event.ctrlKey || event.metaKey || !["ArrowUp","ArrowDown","Space","Enter","KeyE","KeyC","KeyR","KeyM","KeyB","KeyP"].includes(event.code)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}, true);
