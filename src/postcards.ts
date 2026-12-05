import { drawScene } from "./art";
import { World, type Spot } from "./world";
export const sources: Record<string, string> = {
  "secret-3-0": "https://maparchive.vn/catalog/do-thanh-sai-gon",
  dinh: "https://dinhdoclap.gov.vn/kien-truc-dinh-doc-lap/",
  ducba: "https://hochiminh.nssc.gov.vn/nha-tho-duc-ba-sai-gon/",
  buudien: "https://hello.hochiminhcity.gov.vn/vi/discover/buu-dien-thanh-pho",
  nhahat:
    "https://commons.wikimedia.org/wiki/Category:Municipal_Theatre_of_Ho_Chi_Minh_City",
  nguyenhue: "https://visit.pencil.vn/vi/dia-diem/1450-pho-di-bo-nguyen-hue",
  benthanh:
    "https://visithcmc.net/en/news/10-dia-diem-tham-quan-hap-dan-khong-the-bo-qua-khi-den-thanh-pho-ho-chi-minh",
  bitexco: "https://bitexco.com.vn/en/project/bitexco-financial-tower/",
  bason: "https://hello.hochiminhcity.gov.vn/vi/discover/cau-ba-son",
  landmark81: "https://www.arup.com/en-us/projects/landmark-81-tower/",
  binhtay: "https://dt.gov.vn/data/cho-binh-tay",
  thienhau: "https://dt.gov.vn/data/chua-ba-thien-hau-hoi-quan-tue-thanh",
  nharong: "https://hochiminh.nssc.gov.vn/ben-nha-rong/",
  caumong: "https://dt.gov.vn/data/cau-mong",
  tandinh:
    "https://visithcmc.net/en/news/kham-pha-nha-tho-tan-dinh-net-hong-doc-dao-dep-nhat-sai-gon",
};
export function cardPicture(ch: number, s: Spot) {
  const c = document.createElement("canvas");
  c.className = "card-picture";
  c.setAttribute("aria-label", "Minh họa " + s.name);
  c.width = 320;
  c.height = 166;
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  const world = new World(ch, "Dũng");
  const cam = s.x - 160;
  drawScene(
    g,
    320,
    166,
    cam,
    160,
    ch,
    2,
    world.spots.filter((p) => p.kind === "stamp" || p.kind === "bonus"),
  );
  if (s.kind === "food" || s.kind === "secret")
    world.draw(g, 320, 166, cam, 160, 2);
  return c;
}
export function sourceLink(id: string) {
  const a = document.createElement("a");
  a.href = sources[id];
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.textContent = "Tư liệu địa danh ↗";
  a.className = "source";
  return a;
}
