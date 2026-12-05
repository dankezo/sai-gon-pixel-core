export type Hero = "Dũng" | "Trang";
export type SpotKind = "stamp" | "bonus" | "food" | "secret" | "exit" | "ride";
export interface Spot {
  id: string;
  x: number;
  y: number;
  name: string;
  note: string;
  kind: SpotKind;
}
export interface Input {
  dir: number;
  jump: boolean;
  pressed: boolean;
}
type Ctx = CanvasRenderingContext2D;
type Platform = {
  left: number;
  right: number;
  y: number;
  style:
    | "crate"
    | "awning"
    | "deck"
    | "bench"
    | "stage"
    | "bridge"
    | "shelf"
    | "dock";
};
type Landmark = readonly [string, string, string, SpotKind?];
const sites: Landmark[][] = [
  [
    [
      "dinh",
      "Dinh Độc Lập",
      "Sau hàng cây, những lớp rèm hoa đá lấy dáng đốt trúc lọc nắng trên mặt Dinh.",
    ],
    [
      "ducba",
      "Nhà thờ Đức Bà",
      "Hai tháp chuông in trên nền trời. Mảng gạch đỏ làm ấm cả góc Công trường Công xã Paris.",
    ],
    [
      "buudien",
      "Bưu điện Trung tâm",
      "Dưới chiếc đồng hồ mặt tiền là cổng vào sảnh mái vòm. Đây là nơi gửi tấm thiệp đầu tiên.",
    ],
  ],
  [
    [
      "nhahat",
      "Nhà hát Thành phố",
      "Đôi tượng đỡ mặt tiền đứng bên vòm cửa lớn. Nắng chiều chạm vào từng bậc đá.",
    ],
    [
      "nguyenhue",
      "Phố đi bộ Nguyễn Huệ",
      "Dọc trục đi bộ hướng về dòng sông, các ô ban công lần lượt lên đèn.",
    ],
    [
      "benthanh",
      "Chợ Bến Thành",
      "Tháp đồng hồ cửa Nam nổi lên trên mái chợ. Sau những sạp hàng là cả một thế giới món ngon.",
    ],
  ],
  [
    [
      "bitexco",
      "Tháp Bitexco",
      "Từ xa đã thấy sân trực thăng vươn ra một bên thân tháp giữa những lớp nhà phố.",
    ],
    [
      "bason",
      "Cầu Ba Son",
      "Nhìn theo những dây văng về trụ tháp nghiêng, bạn sẽ thấy cây cầu đổi dáng khi đi dọc bờ sông.",
    ],
    [
      "landmark81",
      "Landmark 81",
      "Từng bó khối cao dần, ôm lấy đỉnh tháp thanh mảnh như một bó tre.",
    ],
  ],
  [
    [
      "binhtay",
      "Chợ Bình Tây",
      "Dãy mái ngói và tháp đồng hồ bao quanh một khoảng sân giữa lòng chợ.",
    ],
    [
      "thienhau",
      "Hội quán Tuệ Thành",
      "Gốm trang trí phủ đầy bờ mái. Bên trong, những vòng nhang buông xuống khoảng sân trời.",
    ],
  ],
  [
    [
      "nharong",
      "Bến Nhà Rồng",
      "Trên nóc nhà ven sông là đôi rồng. Hãy đứng lùi lại để đưa cả mái lẫn mặt nước vào khung ảnh.",
    ],
    [
      "caumong",
      "Cầu Mống",
      "Nhịp vòm thép xanh nối đôi bờ kênh Bến Nghé. Ánh đèn vụn theo làn nước.",
      "bonus",
    ],
    [
      "tandinh",
      "Nhà thờ Tân Định",
      "Bưu thiếp chuyển cảnh tới Tân Định. Tháp hồng viền sáng hiện lên giữa nhịp phố.",
      "bonus",
    ],
  ],
];
const foodNames = [
  ["Bánh mì", "Cà phê sữa đá"],
  ["Cơm tấm", "Chè ba màu"],
  ["Bún bò", "Bánh tráng nướng"],
  ["Hủ tiếu", "Phở"],
  ["Ốc", "Bánh xèo"],
];
const foodNotes = [
  [
    "Ổ bánh giòn được rạch dọc, kẹp đồ chua và rau thơm.",
    "Đá va thành ly, từng giọt cà phê phin hòa với sữa đặc.",
  ],
  [
    "Khói sườn nướng dẫn lối tới đĩa cơm tấm với đồ chua.",
    "Đậu, thạch và nước cốt dừa thành từng lớp trong chiếc ly cao.",
  ],
  [
    "Nắp nồi vừa mở, hơi nóng mang theo hương sả.",
    "Chiếc bánh tráng xoay chậm trên vỉ than, mép bánh vàng giòn.",
  ],
  [
    "Một vốc hủ tiếu được trụng thật nhanh rồi thêm nước lèo.",
    "Nước dùng trong, bánh phở trắng cùng hành lá thái mỏng.",
  ],
  [
    "Trên bếp, chảo ốc vừa nóng thơm mùi sả và tỏi.",
    "Bột nghệ reo xèo trong chảo trước khi gập đôi ôm lấy giá.",
  ],
];
const hiddenNames = [
  ["Tán me trên phố", "Mái ngói Paris"],
  ["Đèn bên hông rạp", "Ô ban công sáng"],
  ["Vệt tàu trên sông", "Đèn trên dây văng"],
  ["Đô thành Sài Gòn · 1959", "Dải men xanh"],
  ["Bóng rồng trên nước", "Bông giấy trong hẻm"],
];
const pinPositions = [
  [222, 1080, 1950],
  [222, 1100, 2000],
  [222, 1190, 2140],
  [222, 1740],
  [222, 1130, 2040],
];
const ends = [2190, 2240, 2370, 2020, 2300];
const hiddenNotes = [
  [
    "Từ mái hiên, bóng lá me đổ thành những cụm nhỏ trên vai người qua phố. Vệt sáng dài nhất dẫn mắt về phía Dinh.",
    "Giữa hai tán cây, mái ngói và cặp tháp cùng lọt vào khung. Từ dưới đường chỉ thấy một nửa góc này.",
  ],
  [
    "Đứng nép ở mép bậc, bạn thấy đèn hông rạp vừa sáng trong khi mặt bậc vẫn còn một vệt nắng cuối ngày.",
    "Từ trên cao, mỗi ban công là một ô cửa: trong ô có ghế, chậu lá, một bóng người vừa đứng dậy.",
  ],
  [
    "Chiếc tàu đã rời khung hình. Hai vệt nước phía sau nó làm ánh đèn bên kia bờ gãy thành từng đoạn ngắn.",
    "Từ đầu cầu nhìn ngược, những dây văng gom về trụ nghiêng. Hàng đèn phía xa trông như đang đứng yên trên nước.",
  ],
  [
    "Bưu thiếp tư liệu. Bản đồ Đô thành Sài Gòn xuất bản năm 1959 ghi lại mạng đường của Sài Gòn và Chợ Lớn. Trong sổ, tấm bản đồ nằm cạnh góc chợ hôm nay.",
    "Nhìn lên từ sân, những mảnh gốm màu sáng bắt nắng ở bờ mái hội quán. Dưới hiên chỉ còn mùi nhang.",
  ],
  [
    "Từ mép bến, đôi rồng trên nóc thu lại thành hai nét sẫm. Một gợn nước kéo dài bóng mái bên dưới.",
    "Qua bảng đường rẽ, sắc hồng hiện trước giữa tán lá. Đi vài bước nữa, tháp chuông mới tách hẳn khỏi dãy mái.",
  ],
];
const lettering: Record<string, string[]> = {
  T: ["111", "010", "010", "010", "010"],
  Â: ["010", "101", "010", "101", "111", "101"],
  N: ["1001", "1101", "1011", "1001", "1001"],
  Đ: ["1110", "1001", "1101", "1001", "1110"],
  Ị: ["1", "1", "1", "1", "1", "0", "1"],
  H: ["101", "101", "111", "101", "101"],
  X: ["101", "101", "010", "101", "101"],
  E: ["111", "100", "110", "100", "111"],
  À: ["100", "010", "010", "101", "111", "101"],
  G: ["111", "100", "101", "101", "111"],
  " ": ["00"],
};
function streetSign(
  ctx: Ctx,
  x: number,
  y: number,
  label: string,
  color: string,
) {
  const letters = Array.from(label, (s) => lettering[s]);
  const width = letters.reduce((sum, rows) => sum + rows[0].length + 1, 0) + 13;
  rect(ctx, x, y, 2, -y, "#655952");
  rect(ctx, x - 4, y, width, 13, INK);
  rect(ctx, x - 3, y + 1, width - 2, 10, color);
  let xx = x - 1;
  for (const glyph of letters) {
    glyph.forEach((row, r) => {
      for (let c = 0; c < row.length; c++)
        if (row[c] === "1") rect(ctx, xx + c, y + 3 + r, 1, 1, "#f5e9b7");
    });
    xx += glyph[0].length + 1;
  }
  rect(ctx, xx + 1, y + 5, 5, 2, "#f5e9b7");
  rect(ctx, xx + 4, y + 3, 1, 6, "#f5e9b7");
  rect(ctx, xx + 5, y + 4, 1, 4, "#f5e9b7");
}
const INK = "#242739";

function rect(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

// Each row of these sprites is drawn on the same integer grid as the scenery.
function wheel(ctx: Ctx, x: number, y: number) {
  rect(ctx, x - 3, y - 2, 7, 5, INK);
  rect(ctx, x - 2, y - 3, 5, 7, INK);
  rect(ctx, x - 1, y - 1, 3, 3, "#a7afb0");
  rect(ctx, x, y, 1, 1, "#585968");
}
function riderBike(ctx: Ctx, x: number, y: number, paint: string) {
  wheel(ctx, x - 10, y - 3);
  wheel(ctx, x + 10, y - 3);
  rect(ctx, x - 13, y - 9, 12, 4, INK);
  rect(ctx, x - 13, y - 9, 11, 2, paint);
  rect(ctx, x - 7, y - 6, 12, 3, "#716c69");
  rect(ctx, x + 2, y - 6, 6, 2, paint);
  rect(ctx, x + 6, y - 12, 3, 8, paint);
  rect(ctx, x + 5, y - 13, 3, 2, INK);
  rect(ctx, x + 6, y - 12, 4, 2, "#ffdf91");
  rect(ctx, x - 10, y - 11, 10, 2, "#453943");
  rect(ctx, x - 14, y - 7, 2, 2, "#ee785e");
}
type Pose = "idle" | "walk" | "jump" | "fall" | "bike" | "land" | "lift";
const actorFrames = new Map<string, HTMLCanvasElement>();
// Knee, ankle, elbow and wrist positions for one complete stride on the native grid.
const stride = [
  [3, -8, 6, -1, -3, -17, -1, -14],
  [2, -6, 2, -1, -4, -17, -2, -15],
  [0, -7, -3, -1, -2, -17, 0, -14],
  [-2, -7, -6, -3, 0, -17, 2, -15],
  [-3, -8, -6, -6, 2, -18, 5, -16],
  [-2, -9, -5, -8, 4, -19, 7, -18],
  [1, -10, -2, -7, 4, -18, 6, -16],
  [4, -9, 3, -4, 1, -17, 3, -15],
];
function actorFrame(
  hero: Hero,
  action: Pose,
  phase: number,
  blink: boolean,
  npc: boolean,
  outfit: number,
) {
  const key = [hero, action, phase, +blink, +npc, outfit].join("/");
  const found = actorFrames.get(key);
  if (found) return found;
  const sprite = document.createElement("canvas");
  sprite.width = 38;
  sprite.height = 44;
  const ctx = sprite.getContext("2d", { willReadFrequently: true })!;
  ctx.translate(18, 40);
  const ink = "#171724",
    hair = hero === "Trang" ? "#452b3c" : "#2f303e";
  const shirt = outfit
    ? "#448c82"
    : npc
      ? "#73999a"
      : hero === "Trang"
        ? "#c55653"
        : "#eda943";
  const sun = outfit
    ? "#96d7ac"
    : npc
      ? "#b0c9b5"
      : hero === "Trang"
        ? "#fb9172"
        : "#ffda86";
  const shade = outfit
    ? "#27575d"
    : npc
      ? "#465b6a"
      : hero === "Trang"
        ? "#903f50"
        : "#af7044";
  const b = (x: number, y: number, w: number, h: number, c: string) =>
    rect(ctx, x, y, w, h, c);
  function link(
    x: number,
    y: number,
    ex: number,
    ey: number,
    thickness: number,
    col: string,
  ) {
    const steps = Math.max(1, Math.abs(ex - x), Math.abs(ey - y));
    for (let j = 0; j <= steps; j++)
      b(
        x + ((ex - x) * j) / steps - Math.floor(thickness / 2),
        y + ((ey - y) * j) / steps,
        thickness,
        thickness,
        col,
      );
  }
  const running = action === "walk",
    riding = action === "bike",
    aloft = action === "jump" || action === "fall";
  const squish = action === "land" ? phase : action === "lift" ? 2 : 0;
  const rise = running
    ? [0, 1, 0, -1, -1, 0, 1, 0][phase]
    : action === "idle" && phase > 1
      ? -1
      : 0;
  const body = rise + squish + (riding ? 2 : 0),
    hip = -11 + body;
  const near = running
    ? stride[phase]
    : aloft
      ? action === "jump"
        ? [3, -13, 6, -11, -2, -19, 2, -21]
        : [3, -8, 6, -6, 4, -19, 6, -22]
      : riding
        ? [3, -9, 6, -7, 4, -18, 8, -18]
        : [2, -7 + body, 2, -2, 1, -18 + body, 1, -14 + body];
  const far = running
    ? stride[(phase + 4) % 8]
    : aloft
      ? [-4, -9, -7, -6, 3, -18, 6, -17]
      : riding
        ? [2, -8, 5, -6, 2, -19, 7, -17]
        : [-2, -7 + body, -3, -2, -3, -18 + body, -3, -14 + body];
  function leg(p: number[], back: boolean) {
    const [kx, ky, ax, ay] = p,
      denim = back ? "#354458" : "#536c7a";
    link(back ? -2 : 1, hip, kx, ky, 4, denim);
    link(kx, ky, ax, ay - 2, 3, denim);
    if (!back) b(kx, ky + 1, 2, 3, "#74858a");
    b(ax - 2, ay - 1, 6, 2, ink);
    b(ax + 1, ay, 4, 1, back ? "#b4a895" : "#f4dec1");
  }
  function arm(p: number[], back: boolean) {
    const ex = p[4],
      ey = p[5],
      wx = p[6],
      wy = p[7];
    link(back ? -2 : 1, -21 + body, ex, ey, 4, back ? shade : shirt);
    link(ex, ey + 2, wx, wy, 2, back ? "#c38a6c" : "#e3a27b");
    b(wx, wy + 1, 3, 3, back ? "#cd9575" : "#ffd2a0");
  }
  leg(far, true);
  arm(far, true);
  leg(near, false);
  b(-4, -23 + body, 8, 3, shirt);
  b(-5, -21 + body, 10, 10, shirt);
  b(-4, -12 + body, 9, 3, shade);
  b(-5, -20 + body, 2, 8, shade);
  b(2, -21 + body, 3, 5, sun);
  b(1, -17 + body, 3, 6, sun);
  b(-3, -11 + body, 7, 1, "#454453");
  b(1, -11 + body, 2, 1, "#d9b37c");
  b(-2, -24 + body, 5, 4, "#c18467");
  b(0, -24 + body, 4, 3, "#f5bb8a");
  // Shoulder bag on the rear hip, a stitched flap and diagonal canvas strap.
  link(1, -22 + body, -5, -13 + body, 1, "#5a453c");
  link(2, -22 + body, -4, -13 + body, 1, "#bd985d");
  const bounce = running && [1, 2, 5, 6].includes(phase) ? -1 : 0;
  b(-8, -17 + body + bounce, 6, 7, "#68463f");
  b(-9, -16 + body + bounce, 7, 4, "#ac754e");
  b(-8, -16 + body + bounce, 5, 1, "#dfa574");
  b(-6, -13 + body + bounce, 2, 1, "#ebcc8f");
  // Profile is stepped at the temple, nose, chin and back of the head.
  const head = body - (aloft ? 1 : 0);
  b(-4, -33 + head, 8, 2, hair);
  b(-5, -31 + head, 11, 7, hair);
  b(-2, -31 + head, 8, 7, "#e1a07d");
  b(1, -31 + head, 5, 6, "#ffd1a1");
  b(5, -28 + head, 3, 2, "#efb28b");
  b(0, -25 + head, 5, 2, "#e5a482");
  b(3, -25 + head, 2, 1, "#bd7965");
  b(3, -30 + head, 3, 1, "#70483d");
  b(4, -29 + head, blink ? 2 : 1, blink ? 1 : 2, ink);
  b(-4, -31 + head, 4, 5, hair);
  b(-2, -28 + head, 2, 2, "#edb78b");
  b(-3, -32 + head, 6, 2, hair);
  if (hero === "Trang") {
    b(-5, -33 + head, 7, 2, "#6a4047");
    b(-6, -30 + head, 3, 5, hair);
    const fly = aloft
      ? -3
      : running
        ? [-1, -2, -2, -1, 0, 0, -1, -2][phase]
        : 0;
    b(-7, -28 + head, 3, 2, "#e3925e");
    b(-8 + fly, -27 + head, 4, 5, hair);
    b(-9 + fly, -24 + head, 3, 4, "#754749");
    b(-9 + fly, -21 + head, 2, 2, hair);
    b(-2, -25 + head, 1, 2, "#f4d787");
  } else {
    b(-4, -35 + head, 7, 2, "#37485c");
    b(-5, -33 + head, 10, 3, "#45647a");
    b(-2, -34 + head, 5, 1, "#7494a2");
    b(-4, -31 + head, 11, 2, "#2b394a");
    b(3, -31 + head, 6, 1, "#829ba3");
  }
  arm(near, false);
  // Let light break the upper contour. Keep the deepest ink beneath overhangs.
  const pixels = ctx.getImageData(0, 0, sprite.width, sprite.height),
    data = pixels.data;
  const original = data.slice(),
    row = sprite.width * 4;
  for (let y = 1; y < sprite.height - 1; y++)
    for (let x = 1; x < sprite.width - 1; x++) {
      const k = y * row + x * 4;
      if (original[k + 3]) continue;
      const above = original[k - row + 3], below = original[k + row + 3];
      const left = original[k - 4 + 3], right = original[k + 4 + 3];
      if (!(above || below || left || right)) continue;
      const neighbor = above ? k - row : below ? k + row : left ? k - 4 : k + 4;
      const light = above ? 0.16 : below ? 0.79 : 0.41;
      data[k] = 23 + original[neighbor] * light;
      data[k + 1] = 18 + original[neighbor + 1] * light;
      data[k + 2] = 26 + original[neighbor + 2] * light;
      data[k + 3] = 255;
    }
  ctx.putImageData(pixels, 0, 0);
  actorFrames.set(key, sprite);
  return sprite;
}
function person(
  ctx: Ctx,
  x: number,
  y: number,
  time: number,
  face: number,
  hero: Hero,
  action: Pose,
  npc = false,
  outfit = 0,
  impact = 0,
) {
  const phase =
    action === "walk"
      ? Math.floor(time * 12) % 8
      : action === "idle"
        ? Math.floor(time * 2) % 4
        : action === "land"
          ? Math.max(1, Math.min(3, Math.ceil(impact)))
          : 0;
  const blink = action === "idle" && Math.floor(time * 12) % 41 === 0;
  const sprite = actorFrame(hero, action, phase, blink, npc, outfit);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(face, 1);
  ctx.drawImage(sprite, -18, -40);
  ctx.restore();
}

function counterFood(ctx: Ctx, x: number, y: number, index: number) {
  const dot = (dx: number, dy: number, w: number, h: number, c: string) =>
    rect(ctx, x + dx, y + dy, w, h, c);
  const iron = "#50565a",
    steel = "#b8c1ad",
    gold = "#efc578",
    ember = "#df7e4c";
  switch (index) {
    case 0: // Tủ kính bánh mì và ba ổ vừa nướng
      dot(-19, -31, 22, 13, iron);
      dot(-18, -30, 20, 10, "#9fb9a5");
      dot(-16, -29, 2, 8, "#d0d9b4");
      for (let i = 0; i < 3; i++) {
        dot(-16 + i * 5, -24 + (i % 2), 6, 4, "#a36e3f");
        dot(-15 + i * 5, -25 + (i % 2), 5, 3, gold);
      }
      break;
    case 1: // Phin nhôm nằm trên ly, cạnh ly cà phê đã thêm đá
      dot(-15, -24, 6, 6, "#d7b57e");
      dot(-14, -23, 4, 3, "#694934");
      dot(-16, -25, 8, 2, steel);
      dot(-15, -29, 6, 4, iron);
      dot(-16, -30, 8, 1, steel);
      dot(-4, -25, 5, 7, "#b78960");
      dot(-3, -26, 3, 2, "#e7d9ac");
      dot(-1, -29, 1, 5, "#e68467");
      break;
    case 2: // Vỉ sườn trên bếp than
    case 5: // Bánh tráng tròn trên lửa
      dot(-18, -23, 22, 5, iron);
      dot(-16, -21, 18, 2, ember);
      if (index === 2) {
        for (let i = 0; i < 3; i++) {
          dot(-15 + i * 6, -25, 5, 3, "#9d5739");
          dot(-14 + i * 6, -26, 3, 2, "#e4a865");
        }
      } else {
        dot(-14, -25, 15, 3, "#d0a578");
        dot(-12, -26, 11, 3, gold);
        dot(-10, -25, 2, 1, "#688158");
        dot(-5, -25, 3, 1, ember);
      }
      break;
    case 3: // Ba hũ chè nhìn xuyên được từng tầng
      for (let i = 0; i < 3; i++) {
        dot(-18 + i * 7, -30, 6, 12, steel);
        dot(-17 + i * 7, -28, 4, 8, ["#ab634e", "#739663", "#dab16e"][i]);
        dot(-17 + i * 7, -22, 4, 3, "#e5cd99");
        dot(-18 + i * 7, -31, 6, 2, iron);
      }
      break;
    case 6: // Xe hủ tiếu có hộc kính đựng rau và hủ tiếu
      dot(-19, -32, 20, 14, iron);
      dot(-18, -31, 18, 12, "#8eac9d");
      dot(-10, -31, 1, 12, steel);
      dot(-16, -24, 5, 5, "#769057");
      dot(-8, -23, 7, 4, "#dfc994");
      dot(3, -22, 6, 4, "#b2bbac");
      break;
    case 8: // Mâm ốc và rổ sả
      dot(-18, -22, 20, 4, steel);
      for (let i = 0; i < 7; i++) {
        dot(-17 + i * 2, -24 + (i % 3), 3, 3, "#776449");
        dot(-16 + i * 2, -24 + (i % 3), 1, 1, "#c4ad76");
      }
      dot(4, -23, 4, 5, "#c39865");
      dot(5, -27, 2, 5, "#839561");
      break;
    case 9: // Hai chảo bánh xèo, bánh vàng lộ ra ở một bên
      dot(-18, -22, 11, 3, iron);
      dot(-8, -23, 5, 1, iron);
      dot(-16, -24, 7, 3, gold);
      dot(-2, -22, 9, 3, iron);
      dot(6, -24, 5, 1, iron);
      dot(0, -23, 4, 2, "#d49c4b");
      break;
    default: // Nồi bún bò và nồi phở với hai kiểu nước dùng, tô ăn kèm
      dot(-17, -29, 14, 11, "#7f8a87");
      dot(-18, -29, 16, 2, steel);
      dot(-15, -28, 10, 1, index === 4 ? "#bc7554" : "#d9c59d");
      dot(-14, -26, 2, 6, "#bcc2b1");
      dot(-7, -33, 1, 6, iron);
      dot(-1, -22, 10, 2, "#eee0b9");
      dot(0, -20, 8, 2, steel);
      break;
  }
}
function stall(
  ctx: Ctx,
  x: number,
  y: number,
  index: number,
  t: number,
  night: boolean,
) {
  const paints = [
    "#c95847",
    "#458c76",
    "#bf7942",
    "#799c98",
    "#9b554d",
    "#bd944e",
    "#598a87",
    "#9b7456",
    "#55777c",
    "#b67d44",
  ];
  const paint = paints[index];
  rect(ctx, x - 24, y - 35, 2, 28, "#56494c");
  rect(ctx, x + 21, y - 35, 2, 28, "#665257");
  rect(ctx, x - 27, y - 38, 53, 4, INK);
  rect(ctx, x - 25, y - 40, 49, 3, paint);
  for (let i = 0; i < 8; i++) {
    const c = i % 2 ? "#f1ce94" : paint;
    rect(ctx, x - 26 + i * 7, y - 36, 7, 4, c);
    rect(ctx, x - 26 + i * 7, y - 32, 6, 2, c);
  }
  person(ctx, x + 9, y - 1, t, -1, index % 2 ? "Dũng" : "Trang", "idle", true);
  rect(ctx, x - 20, y - 16, 41, 13, INK);
  rect(ctx, x - 19, y - 15, 39, 10, "#ac7753");
  rect(ctx, x - 18, y - 14, 36, 2, "#dac08a");
  rect(ctx, x - 17, y - 10, 22, 4, paint);
  rect(ctx, x - 20, y - 18, 42, 3, "#e3cf99");
  rect(ctx, x - 18, y - 4, 3, 4, INK);
  rect(ctx, x + 17, y - 4, 3, 4, INK);
  counterFood(ctx, x, y, index);
  for (
    let i = 0;
    i < (index === 0 || index === 1 || index === 3 ? 0 : 3);
    i++
  ) {
    const n = (t * 0.65 + i / 3) % 1;
    rect(
      ctx,
      x - 12 + Math.round(Math.sin(n * 5 + i) * 2),
      y - 26 - Math.floor(n * 9),
      2,
      2,
      night ? "#a6a3a5" : "#e4d7ba",
    );
  }
  rect(ctx, x + 26, y - 7, 10, 3, paint);
  rect(ctx, x + 27, y - 4, 2, 4, paint);
  rect(ctx, x + 33, y - 4, 2, 4, paint);
}

export class World {
  chapter: number;
  hero: Hero;
  outfit = 0;
  length: number;
  spots: Spot[] = [];
  x: number;
  y = 0;
  vx = 0;
  vy = 0;
  grounded = true;
  checkpointX: number;
  facing = 1;
  rideLeft = 0;
  resets = 0;
  platforms: Platform[] = [];
  private cushion = 0;
  private buffer = 0;
  private elapsed = 0;
  private landing = 0;
  private lift = 0;
  private grace = 0;
  private jumpHeld = false;
  private visitedCheckpoints = new Set<number>();
  private gap: { left: number; right: number } | undefined;
  private crossing: number;
  constructor(chapter: number, hero: Hero, spawnX = 116) {
    this.chapter = Math.max(0, Math.min(4, Math.trunc(chapter) || 0));
    this.hero = hero;
    this.length = ends[this.chapter];
    this.checkpointX = Math.max(16, Math.min(this.length - 18, spawnX || 116));
    this.x = this.checkpointX;
    this.visitedCheckpoints.add(this.checkpointX);
    const c = this.chapter;
    sites[c].forEach(([id, name, note, kind], i) =>
      this.spots.push({
        id,
        x: pinPositions[c][i],
        y: 0,
        name,
        note,
        kind: kind || "stamp",
      }),
    );
    foodNames[c].forEach((name, i) =>
      this.spots.push({
        id: "food-" + c + "-" + i,
        x: i ? this.length - 470 : 470,
        y: 0,
        name,
        note: foodNotes[c][i],
        kind: "food",
      }),
    );
    [680, this.length - 825].forEach((start, i) => {
      const left = start + (i ? 9 : 0),
        top = -54;
      this.platforms.push(
        { left, right: left + 32, y: -23, style: "crate" },
        {
          left: left + 48,
          right: left + 140,
          y: top,
          style: i ? "deck" : "awning",
        },
        { left: left + 158, right: left + 186, y: -28, style: "crate" },
      );
      this.spots.push({
        id: "secret-" + c + "-" + i,
        x: left + 99,
        y: top,
        name: hiddenNames[c][i],
        note: hiddenNotes[c][i],
        kind: "secret",
      });
    });
    this.spots.push({
      id: "exit-" + c,
      x: c === 4 ? 390 : this.length - 60,
      y: 0,
      name: c === 4 ? "Gửi bộ bưu thiếp" : "Gửi bưu thiếp",
      note: "Đóng đủ dấu chính để gửi tập bưu thiếp của chương.",
      kind: "exit",
    });
    if (c === 2)
      this.spots.push({
        id: "cup",
        x: 568,
        y: 0,
        name: "Xe cúp",
        note: "Lái một đoạn ven bờ. Bạn vẫn có thể nhảy qua khe nước.",
        kind: "ride",
      });
    // Side paths are built from the same platform edges used for landing.
    const sidePaths: Platform[][] = [
      [
        { left: 328, right: 358, y: -10, style: "bench" },
        { left: 382, right: 420, y: -13, style: "bench" },
      ],
      [
        { left: 910, right: 949, y: -10, style: "stage" },
        { left: 959, right: 1018, y: -19, style: "stage" },
        { left: 1028, right: 1065, y: -10, style: "stage" },
      ],
      [{ left: 890, right: 1064, y: -19, style: "bridge" }],
      [
        { left: 905, right: 943, y: -18, style: "shelf" },
        { left: 956, right: 1011, y: -41, style: "shelf" },
        { left: 1030, right: 1073, y: -26, style: "shelf" },
      ],
      [
        { left: 887, right: 1057, y: -18, style: "bridge" },
        { left: 1635, right: 1688, y: -13, style: "dock" },
      ],
    ];
    this.platforms.push(...sidePaths[c]);
    if (c === 2 || c === 4) this.gap = { left: 954, right: 988 };
    this.crossing = c === 3 ? 1465 : 582;
  }
  near(): Spot | undefined {
    let best: Spot | undefined,
      min = Infinity;
    for (const s of this.spots) {
      const dx = Math.abs(this.x - s.x),
        dy = Math.abs(this.y - s.y);
      if (s.kind === "secret" && (!this.grounded || dy > 3)) continue;
      if (dx <= 33 && dy <= 24 && dx + dy < min) {
        best = s;
        min = dx + dy;
      }
    }
    return best;
  }
  ride() {
    if (this.chapter === 2 && Math.abs(this.x - 568) < 36) this.rideLeft = 12;
  }
  private vehicle() {
    const phase = this.elapsed % 5.8;
    return { phase, position: this.crossing - 52 + (phase - 1.5) * 65 };
  }
  private respawn() {
    for (const point of this.visitedCheckpoints) {
      if (Math.abs(point - this.x) < Math.abs(this.checkpointX - this.x))
        this.checkpointX = point;
    }
    this.x = this.checkpointX;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.grounded = true;
    this.rideLeft = 0;
    this.buffer = 0;
    this.grace = 1.2;
    this.resets++;
  }
  step(dt: number, input: Input) {
    const delta = Math.max(0, Math.min(dt, 1 / 20));
    this.elapsed += delta;
    this.grace = Math.max(0, this.grace - delta);
    this.rideLeft = Math.max(0, this.rideLeft - delta);
    this.lift = Math.max(0, this.lift - delta);
    this.landing = Math.max(0, this.landing - delta * 20);
    this.cushion = this.grounded ? 0.1 : Math.max(0, this.cushion - delta);
    this.buffer = input.pressed ? 0.1 : Math.max(0, this.buffer - delta);
    const target = Math.sign(input.dir) * (this.rideLeft ? 162 : 120);
    const accel = (input.dir ? 900 : 1200) * delta;
    this.vx +=
      Math.sign(target - this.vx) * Math.min(accel, Math.abs(target - this.vx));
    if (input.dir) this.facing = Math.sign(input.dir);
    let nextX = Math.min(
      this.length - 14,
      Math.max(12, this.x + this.vx * delta),
    );
    for (const p of this.platforms) {
      if (p.style !== "crate" || this.y <= p.y + 0.01 || this.y - 27 >= 0)
        continue;
      if (this.vx > 0 && this.x + 3 <= p.left && nextX + 3 >= p.left) {
        nextX = p.left - 3;
        this.vx = 0;
      }
      if (this.vx < 0 && this.x - 3 >= p.right && nextX - 3 <= p.right) {
        nextX = p.right + 3;
        this.vx = 0;
      }
    }
    this.x = nextX;
    if (this.buffer > 0 && (this.grounded || this.cushion > 0)) {
      this.vy = -225;
      this.lift = 0.05;
      this.grounded = false;
      this.buffer = 0;
      this.cushion = 0;
    }
    if ((this.jumpHeld || input.pressed) && !input.jump && this.vy < -78)
      this.vy = -78;
    this.jumpHeld = input.jump;
    const prevY = this.y;
    this.vy = Math.min(480, this.vy + (this.vy < 0 ? 675 : 1080) * delta);
    this.y += this.vy * delta;
    this.grounded = false;
    if (this.vy >= 0) {
      let floor = Infinity;
      for (const p of this.platforms)
        if (
          this.x + 3 >= p.left &&
          this.x - 3 <= p.right &&
          prevY <= p.y + 0.01 &&
          this.y >= p.y
        )
          floor = Math.min(floor, p.y);
      if (
        (!this.gap ||
          this.x <= this.gap.left + 2 ||
          this.x >= this.gap.right - 2) &&
        prevY <= 0.01 &&
        this.y >= 0
      )
        floor = Math.min(floor, 0);
      if (Number.isFinite(floor)) {
        if (this.vy > 115) this.landing = Math.min(3, this.vy / 85);
        this.y = floor;
        this.vy = 0;
        this.grounded = true;
      }
    }
    for (const s of this.spots) {
      if (
        (s.kind === "stamp" || s.kind === "bonus") &&
        this.grounded &&
        this.y === 0 &&
        Math.abs(this.x - s.x) < 24
      ) {
        this.checkpointX = s.x;
        this.visitedCheckpoints.add(s.x);
      }
    }
    const vehicle = this.vehicle();
    if (
      this.y > 78 ||
      (this.chapter > 0 &&
        this.grace <= 0 &&
        vehicle.phase >= 1.5 &&
        vehicle.phase <= 3.1 &&
        Math.abs(this.x - vehicle.position) < 10 &&
        this.y > -13)
    )
      this.respawn();
  }
  draw(
    ctx: Ctx,
    w: number,
    h: number,
    cameraX: number,
    groundY: number,
    time: number,
  ) {
    const start = Math.round(cameraX),
      base = Math.round(groundY),
      night = this.chapter === 2 || this.chapter === 4;
    const visible = (x: number, margin = 40) =>
      x >= start - margin && x <= start + w + margin;
    ctx.save();
    ctx.translate(-start, base);
    if (this.gap && visible(this.gap.left, 45)) {
      const { left, right } = this.gap,
        size = right - left;
      rect(
        ctx,
        left,
        0,
        size,
        Math.max(8, h - base),
        night ? "#253d55" : "#437c84",
      );
      rect(ctx, left, 0, size, 6, "#1f3441");
      for (let i = 0; i < 7; i++)
        rect(
          ctx,
          left + 3 + Math.round((i * 7 + time * 3) % 20),
          8 + i * 4,
          5,
          1,
          i % 2 ? "#59868c" : "#898276",
        );
      rect(ctx, left - 3, -3, 3, 6, "#d3b889");
      rect(ctx, right, -3, 3, 6, "#d3b889");
    }
    for (const p of this.platforms) {
      if (p.right < start - 3 || p.left > start + w + 3) continue;
      const pw = p.right - p.left;
      if (p.style === "crate") {
        rect(ctx, p.left, p.y, pw, -p.y, INK);
        rect(ctx, p.left + 2, p.y + 2, pw - 4, -p.y - 4, "#a77b55");
        for (let n = p.y + 6; n < -2; n += 5)
          rect(ctx, p.left + 2, n, pw - 4, 1, "#785945");
        rect(ctx, p.left + 4, p.y + 1, 3, -p.y - 2, "#d0a577");
        rect(ctx, p.right - 7, p.y + 1, 3, -p.y - 2, "#c29162");
        rect(ctx, p.left, p.y, pw, 2, "#efd19a");
      } else if (
        p.style === "bridge" ||
        p.style === "bench" ||
        p.style === "dock" ||
        p.style === "stage" ||
        p.style === "shelf"
      ) {
        const bridge = p.style === "bridge",
          steel = bridge ? "#335e62" : "#8f4d3e";
        rect(ctx, p.left, p.y, pw, 5, INK);
        rect(
          ctx,
          p.left + 1,
          p.y + 1,
          pw - 2,
          2,
          bridge ? "#9bb1a2" : "#f3b96c",
        );
        for (let j = 3; j < pw - 1; j += bridge ? 27 : 16) {
          rect(ctx, p.left + j, p.y + 4, 3, -p.y - 4, INK);
          rect(ctx, p.left + j, p.y + 4, 1, -p.y - 4, steel);
          if (bridge) {
            rect(ctx, p.left + j, p.y - 9, 2, 9, steel);
            rect(ctx, p.left + j, p.y - 10, 2, 2, "#ffe998");
          }
        }
        if (bridge) rect(ctx, p.left, p.y - 8, pw, 1, steel);
        if (p.style === "bench") {
          for (const n of [3, pw - 6])
            rect(ctx, p.left + n, p.y - 9, 2, 10, INK);
          rect(ctx, p.left, p.y - 9, pw, 4, steel);
          rect(ctx, p.left, p.y - 9, pw, 1, "#f4bc7d");
        }
      } else {
        rect(ctx, p.left + 5, p.y + 8, 3, -p.y - 8, "#665e59");
        rect(ctx, p.right - 8, p.y + 8, 3, -p.y - 8, "#665e59");
        rect(ctx, p.left, p.y, pw, 7, INK);
        for (let j = 0; j < pw; j += 8)
          rect(
            ctx,
            p.left + j,
            p.y,
            Math.min(8, pw - j),
            6,
            j % 16 ? "#edd2a3" : p.style === "awning" ? "#a8594e" : "#577a76",
          );
        rect(ctx, p.left, p.y, pw, 2, "#f4dba5");
      }
    }
    const vehicle = this.vehicle();
    if (this.chapter > 0 && visible(this.crossing, 76)) {
      for (let i = 0; i < 8; i++)
        rect(ctx, this.crossing - 44 + i * 12, 2, 6, 3, "#c2bca5");
      rect(ctx, this.crossing - 48, -23, 2, 23, "#4f5961");
      rect(ctx, this.crossing - 51, -28, 8, 8, INK);
      rect(
        ctx,
        this.crossing - 49,
        -26,
        4,
        4,
        vehicle.phase < 3.1 ? "#ffc96e" : "#89c49b",
      );
      if (vehicle.phase >= 1.5 && vehicle.phase <= 3.1) {
        if (this.chapter === 3) {
          const x = vehicle.position;
          person(ctx, x - 15, -1, time, 1, "Trang", "walk", true);
          wheel(ctx, x - 5, -3);
          wheel(ctx, x + 8, -3);
          rect(ctx, x - 10, -17, 23, 11, INK);
          rect(ctx, x - 9, -16, 21, 8, "#bb7345");
          for (let i = 0; i < 5; i++) {
            rect(ctx, x - 8 + i * 4, -20 - (i % 2), 4, 5, "#b53540");
            rect(ctx, x - 7 + i * 4, -21 - (i % 2), 2, 2, "#87b056");
          }
        } else {
          person(ctx, vehicle.position, -4, time, 1, "Dũng", "bike", true);
          riderBike(ctx, vehicle.position, 0, "#9c605a");
        }
      }
    }
    for (const s of this.spots) {
      if (!visible(s.x)) continue;
      if (s.kind === "food") {
        stall(
          ctx,
          s.x,
          0,
          this.chapter * 2 + Number(s.id.slice(-1)),
          time,
          night,
        );
        continue;
      }
      if (s.kind === "secret") {
        const y = s.y - 16 + Math.round(Math.sin(time * 3) * 2);
        rect(ctx, s.x - 6, y, 12, 8, INK);
        rect(ctx, s.x - 5, y + 1, 10, 6, "#f4dfad");
        rect(ctx, s.x - 3, y + 2, 4, 3, "#72948c");
        rect(ctx, s.x + 2, y + 1, 2, 2, "#bd665b");
        continue;
      }
      if (s.kind === "ride") {
        if (!this.rideLeft) riderBike(ctx, s.x, 0, "#65a295");
        continue;
      }
      if (s.kind === "exit") {
        rect(ctx, s.x - 6, -23, 14, 20, INK);
        rect(ctx, s.x - 5, -22, 12, 16, "#bd614e");
        rect(ctx, s.x - 7, -24, 16, 3, "#e18863");
        rect(ctx, s.x - 3, -19, 8, 2, "#4d3d46");
        rect(ctx, s.x - 2, -14, 6, 4, "#e6cba1");
        rect(ctx, s.x - 4, -4, 2, 4, INK);
        rect(ctx, s.x + 4, -4, 2, 4, INK);
      } else {
        rect(ctx, s.x - 5, -14, 10, 13, INK);
        rect(ctx, s.x - 4, -12, 8, 10, "#4f6965");
        rect(ctx, s.x - 6, -15, 12, 3, "#bca16a");
        rect(ctx, s.x - 3, -17, 4, 2, "#dfb873");
        rect(ctx, s.x - 2, -10, 4, 4, "#dfc995");
        rect(ctx, s.x - 6, -2, 12, 2, "#4c484d");
      }
    }
    for (let i = 0; i < 4; i++) {
      const anchor = 365 + i * 435 + this.chapter * 9;
      if (!visible(anchor, 65)) continue;
      const clock = time * 0.45 + i,
        x = anchor + Math.sin(clock) * 20;
      person(
        ctx,
        x,
        -1,
        time + i,
        Math.cos(clock) < 0 ? -1 : 1,
        i % 2 ? "Dũng" : "Trang",
        Math.abs(Math.cos(clock)) > 0.3 ? "walk" : "idle",
        true,
      );
    }
    const riding = this.rideLeft > 0;
    if (this.landing > 0) {
      const travel = 3 - this.landing;
      for (const direction of [-1, 1]) {
        rect(
          ctx,
          this.x + direction * (6 + travel * 3),
          this.y - 2 - travel,
          3,
          2,
          "#ffdf9a",
        );
        rect(
          ctx,
          this.x + direction * (10 + travel * 2),
          this.y - 4 - travel,
          2,
          1,
          "#ffefbf",
        );
      }
    }
    rect(ctx, this.x - 5, 0, 11, 2, night ? "#273440" : "#696759");
    if (this.grace <= 0 || Math.floor(this.grace * 12) % 2 === 0) {
      person(
        ctx,
        this.x,
        this.y - (riding ? 4 : 0),
        time,
        this.facing,
        this.hero,
        riding
          ? "bike"
          : this.grounded
            ? this.landing > 0
              ? "land"
              : Math.abs(this.vx) > 6
                ? "walk"
                : "idle"
            : this.lift > 0
              ? "lift"
              : this.vy < 0
                ? "jump"
                : "fall",
        false,
        this.outfit,
        this.landing,
      );
      if (riding) {
        ctx.save();
        ctx.translate(Math.round(this.x), Math.round(this.y));
        ctx.scale(this.facing, 1);
        riderBike(ctx, 0, 0, "#519585");
        ctx.restore();
      }
    }
    ctx.restore();
  }
}
