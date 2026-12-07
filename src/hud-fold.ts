import { icon } from "./graphics";

export function bindHudFold(panel: HTMLElement, title: HTMLElement) {
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "hud-fold";
  toggle.append(icon("eye"));
  function setOpen(open: boolean) {
    panel.classList.toggle("hud-folded", !open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Thu gọn thông tin" : "Hiện thông tin");
  }
  toggle.onclick = () => setOpen(panel.classList.contains("hud-folded"));
  title.append(toggle);
  setOpen(true);
}
