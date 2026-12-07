const cover = document.querySelector<HTMLElement>("#scene-load")!;
const previous = cover.querySelector("canvas")!;
const label = cover.querySelector("span")!;
const retry = cover.querySelector("button")!;
let turn = 0;

export function holdScene(name: string) {
  const id = ++turn;
  const from = document.querySelector<HTMLCanvasElement>(
    "#special:not([hidden]) .lake-ready .lake-canvas, #special:not([hidden]) .sg-intro-scene, #stage:not([inert])[data-ready] #game",
  );
  if (from && (cover.hidden || cover.classList.contains("revealing"))) {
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
  label.textContent = name;
  retry.hidden = true;
  retry.onclick = null;
  return {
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
        }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 390);
      }));
    },
    failed(again: () => void) {
      if (id !== turn) return;
      label.textContent = "Chưa tải được cảnh.";
      retry.hidden = false;
      retry.onclick = again;
    },
  };
}
document.addEventListener("keydown", event => {
  if (cover.hidden || cover.dataset.painted || cover.classList.contains("revealing") || event.target === retry ||
      event.ctrlKey || event.metaKey || !["ArrowUp","ArrowDown","Space","Enter","KeyE","KeyC","KeyR","KeyM","KeyB","KeyP"].includes(event.code)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}, true);
