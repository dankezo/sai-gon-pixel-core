import credits from "./place-photos.json";
import { sealIcon } from "./seals";
import type { LocationMap } from "./locations";

export function documentaryPhoto(id: string, name: string) {
  const credit = credits[id as keyof typeof credits];
  const figure = document.createElement("figure");
  figure.className = "location-photo";
  if (!credit) return figure;
  figure.dataset.place = id;
  if (id==="haosiphuong") figure.classList.add("alley-portrait");
  const photo = new Image();
  if (id==="haosiphuong") { photo.width=373; photo.height=560; }
  const portable = window as Window & { saigonPlaces?: Record<string, string> };
  photo.src =
    portable.saigonPlaces?.[id] ??
    new URL("art/places/" + id + ".webp", document.baseURI).href;
  photo.alt = "Ảnh thực tế · " + name;
  const caption = document.createElement("figcaption");
  for (const [label, url] of [
    [credit.author, credit.source],
    [credit.license, credit.licenseUrl],
  ]) {
    const link = document.createElement("a");
    link.textContent = label;
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    caption.append(caption.childNodes.length ? " · " : "Ảnh ", link);
  }
  figure.append(photo, caption);
  return figure;
}

export function passport(
  parent: HTMLElement,
  maps: LocationMap[][],
  names: string[],
  start: number,
  stamps: string[],
  read: (m: LocationMap) => void,
) {
  const page = document.createElement("section");
  page.className = "passport-page";
  parent.append(page);
  function spread(index: number) {
    page.replaceChildren();
    const nav = document.createElement("div");
    nav.className = "passport-heading";
    function turn(label: string, step: number) {
      const b = document.createElement("button");
      b.textContent = step < 0 ? "‹" : "›";
      b.setAttribute("aria-label", label);
      b.disabled = !maps[index + step];
      b.onclick = () => spread(index + step);
      return b;
    }
    const heading = document.createElement("h3");
    heading.textContent = names[index];
    const folio = document.createElement("small");
    folio.textContent =
      "TRANG " +
      (index + 1) +
      " / " +
      maps.length +
      "  ·  " +
      maps[index].filter((m) => stamps.includes(m.site.id)).length +
      "/" +
      maps[index].length +
      " dấu";
    heading.prepend(folio);
    nav.append(turn("Trang dấu trước", -1), heading, turn("Trang dấu sau", 1));
    const grid = document.createElement("div");
    grid.className = "stamp-spread";
    maps[index].forEach((m) => {
      const got = stamps.includes(m.site.id);
      const cell = document.createElement("button");
      cell.className = "passport-stamp";
      cell.dataset.ink = String(got);
      cell.setAttribute(
        "aria-label",
        m.site.name + (got ? " · đã đóng" : " · chưa đóng"),
      );
      const paper = document.createElement("span");
      paper.className = "postmark";
      paper.append(sealIcon(index, m.site.id));
      const name = document.createElement("strong");
      name.textContent = m.site.name;
      const status = document.createElement("small");
      status.textContent = got ? "Đã đóng" : "Chưa đóng";
      cell.append(paper, name, status);
      cell.onclick = () => read(m);
      grid.append(cell);
    });
    page.append(nav, grid);
  }
  spread(start);
}
