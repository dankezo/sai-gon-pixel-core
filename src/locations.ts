import type { Spot } from "./world";
export interface LocationMap {
  site: Spot;
  chapter: number;
  start: number;
  end: number;
  time: string;
  street: string;
  theme:
    | "garden"
    | "civic"
    | "theatre"
    | "promenade"
    | "market"
    | "quay"
    | "alley"
    | "neon"
    | "books"
    | "shrine"
    | "cafe";
}
type Profile = [LocationMap["theme"], string, string];
const profiles: Record<string, Profile> = {
  dinh: ["garden", "Đường Lê Duẩn", "07:15"],
  ducba: ["civic", "Công trường Công xã Paris", "08:00"],
  buudien: ["civic", "Bên thềm Bưu điện", "08:30"],
  duongsach: ["books", "Phố Nguyễn Văn Bình", "09:10"],
  nhahat: ["theatre", "Công trường Lam Sơn", "17:45"],
  nguyenhue: ["promenade", "Đại lộ Nguyễn Huệ", "18:05"],
  caphe42: ["cafe", "Những ban công sáng đèn", "18:25"],
  benthanh: ["market", "Quảng trường Quách Thị Trang", "18:55"],
  buivien: ["neon", "Bùi Viện × Đề Thám", "21:30"],
  bitexco: ["quay", "Đường Hải Triều", "19:20"],
  bason: ["quay", "Hai bờ Thủ Thiêm", "19:40"],
  landmark81: ["promenade", "Ven sông Bình Thạnh", "20:05"],
  bachdang: ["quay", "Bến tàu Tôn Đức Thắng", "20:25"],
  binhtay: ["market", "Dãy sạp Tháp Mười", "06:30"],
  thienhau: ["shrine", "Đường Nguyễn Trãi", "07:00"],
  haosiphuong: ["alley", "Lối vào hẻm Trần Hưng Đạo", "07:35"],
  nharong: ["quay", "Bến Nguyễn Tất Thành", "17:10"],
  caumong: ["quay", "Bờ kênh Bến Nghé", "17:25"],
  tandinh: ["civic", "Đường Hai Bà Trưng", "17:50"],
  hoconrua: ["garden", "Công trường Quốc tế", "18:15"],
};
export function locationMaps(
  routes: Spot[][],
  ends: number[],
): LocationMap[][] {
  return routes.map((route, ch) => {
    const sites = route
      .filter((s) => ["stamp", "bonus", "place", "selfie"].includes(s.kind))
      .sort((a, b) => a.x - b.x);
    // Place entrances on level ground, clear of bridge ramps and collectible rooftops.
    const borders = [
      [0, 625, 1616, 2140],
      [0, 625, 1240, 1748, 2210],
      [0, 625, 1815, 2305],
      [0, 936, 2020],
      [0, 625, 1752, 2240],
    ][ch];
    return sites.map((site, i) => {
      const [theme, street, time] = profiles[site.id];
      return {
        site,
        chapter: ch,
        start: borders[i],
        end: borders[i + 1] ?? ends[ch],
        theme,
        street,
        time,
      };
    });
  });
}
