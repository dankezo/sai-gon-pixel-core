export type Tree = { x: number; metres: number };
export const streetTrees: Tree[][] = [
  [
    [25, 32],
    [527, 26],
    [916, 34],
    [1330, 30],
    [1830, 33],
    [2070, 27],
  ],
  [
    [76, 34],
    [656, 34],
    [1237, 37],
    [1872, 31],
  ],
  [
    [71, 31],
    [643, 29],
    [1430, 30],
    [2250, 29],
  ],
  [
    [77, 35],
    [641, 30],
    [1608, 30],
    [1910, 36],
  ],
  [
    [74, 33],
    [634, 28],
    [1320, 31],
    [1928, 26],
    [2234, 34],
  ],
].map((street) => street.map(([x, metres]) => ({ x, metres })));

const streetWalkers = [
  [287, 622, 1196, 1610],
  [392, 781, 1327, 1640, 2150, 2240, 2540, 2610],
  [310, 770, 1392, 2014],
  [345, 775, 1510, 1854],
  [349, 786, 1252, 1752],
];

export type Hero = "Dũng" | "Trang";
export type SpotKind =
  | "stamp"
  | "bonus"
  | "food"
  | "secret"
  | "exit"
  | "ride"
  | "camera"
  | "selfie"
  | "pet"
  | "job"
  | "place";
export interface Spot {
  id: string;
  x: number;
  y: number;
  name: string;
  note: string;
  kind: SpotKind;
}
export interface Input {
  sprint?: boolean;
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
    | "approach"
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
const orders = [
  [
    "Ổ bánh đã kẹp thịt. Chọn phần rau giòn chua nhẹ.",
    "Đồ chua",
    "Hành phi",
    "Lá dứa",
  ],
  [
    "Cô bán hàng đặt phin lên ly sữa. Chờ phần nào nhỏ xuống?",
    "Cà phê",
    "Nước cốt dừa",
    "Trà lài",
  ],
  [
    "Đi theo khói than tới bếp. Gắp gì lên đĩa cơm tấm?",
    "Sườn nướng",
    "Viên chè",
    "Bánh tráng",
  ],
  [
    "Ly chè đã có đậu và thạch. Chan phần trắng béo lên trên.",
    "Nước cốt dừa",
    "Nước lèo",
    "Cà phê phin",
  ],
  [
    "Mở nắp nồi bún bò. Tìm bó gia vị dậy mùi bên bếp.",
    "Sả cây",
    "Vani",
    "Quế đường",
  ],
  [
    "Mặt bánh đã phủ trứng và hành. Đặt bánh lên đâu để mép vàng giòn?",
    "Vỉ than",
    "Xửng hấp",
    "Rổ trụng",
  ],
  [
    "Tìm xe hủ tiếu có rổ lưới. Trước khi chan nước lèo, làm gì với sợi?",
    "Trụng nhanh",
    "Chiên giòn",
    "Nướng than",
  ],
  [
    "Chọn đúng loại sợi cho tô phở của khách.",
    "Bánh phở dẹt",
    "Bún gạo tròn",
    "Miến trong",
  ],
  [
    "Quầy ốc vừa bưng ra chén muối tiêu. Vắt gì vào chén?",
    "Miếng chanh",
    "Trái dừa",
    "Quả chuối",
  ],
  [
    "Quán bánh xèo đang đổ bột nghệ. Đợi viền bánh giòn rồi làm gì?",
    "Gập đôi bánh",
    "Cho vào phin",
    "Chan nước lèo",
  ],
];
export function foodOrder(spot: Spot) {
  const [, chapter, stall] = spot.id.split("-");
  const index = Number(chapter) * 2 + Number(stall);
  const [prompt, answer, second, third] = orders[index];
  const correct = (index * 2 + 1) % 3;
  const choices = [second, third];
  choices.splice(correct, 0, answer);
  return { prompt, choices, correct };
}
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
// Cut as five distinct stamp dies: bamboo screen, clock, cable span, tiled roof and steamer.
const dies = [
  [
    "...#.#.#...",
    ".#########.",
    "..#.#.#.#..",
    "..#.#.#.#..",
    "..#.#.#.#..",
    ".#########.",
    "...........",
  ],
  [
    ".....#.....",
    "...#####...",
    "..##...##..",
    "..#..#.##..",
    "..#..##.#..",
    "..##...##..",
    "...#####...",
  ],
  [
    "..#........",
    "..##.......",
    "..#.#......",
    "..#..##....",
    ".##....##..",
    "###########",
    "...........",
  ],
  [
    "#....#....#",
    ".##.###.##.",
    "..#######..",
    ".#..###..#.",
    "#..#####..#",
    "...#...#...",
    "..#######..",
  ],
  [
    ".....#.....",
    "....###....",
    "...#####...",
    ".#.##.##.#.",
    "###########",
    ".#########.",
    "...##.##...",
  ],
];
export const meetups = [
  {
    id: "duongsach",
    name: "Đường sách Nguyễn Văn Bình",
    note: "Dưới bóng cây cạnh Bưu điện, người đọc đứng lật sách giữa những gian hàng mở ra phố.",
  },
  {
    id: "buivien",
    name: "Phố đi bộ Bùi Viện",
    note: "Góc Bùi Viện – Đề Thám từng là điểm hẹn của khách ba lô. Sân khấu trong game lấy cảm hứng từ Crazy Buffalo ở giao lộ này. Ra khỏi quán, tiếng nhạc nối sang những bàn bia kê sát vỉa hè.",
  },
  {
    id: "bachdang",
    name: "Bến Bạch Đằng",
    note: "Những chuyến buýt sông rời cầu bến. Dọc công viên, người đi dạo đợi ánh đèn thành phố đổ xuống nước.",
  },
  {
    id: "haosiphuong",
    name: "Hẻm Hào Sĩ Phường",
    note: "Ban công tầng trên nhìn xuống con hẻm dân cư ở Chợ Lớn. Chụp một tấm từ lối vào, chừa đường cho người nhà qua lại.",
  },
  {
    id: "hoconrua",
    name: "Hồ Con Rùa",
    note: "Những lối đi hẹp dẫn ra tháp bê tông giữa hồ. Đây là chỗ hẹn ăn vặt và hóng mát quen thuộc quanh Công trường Quốc tế.",
  },
] as const;
export const cafe42 = {
  id: "caphe42",
  name: "Chung cư 42 Nguyễn Huệ",
  note: "Trên mặt đứng cũ, mỗi ban công là một quán nhỏ. Nhìn từ phố đi bộ, từng căn hộ sáng lên bằng một màu đèn riêng.",
};
export const streetCheckpoint = 116;
export const streetChallenges = [
  {
    id: "camera-step",
    name: "Chiếc máy bên ghế đá",
    hint: "Nhảy lên ghế dưới tán cây Lê Duẩn, nhặt chiếc máy ảnh bọc da.",
  },
  {
    id: "ember-kitchen",
    name: "Lần theo bếp than",
    hint: "Tìm biển có hình bếp than bên Nhà hát, theo mũi tên đến quầy cơm và chọn miếng sườn.",
  },
  {
    id: "river-lamps",
    name: "Ba ngọn đèn ven sông",
    hint: "Gọi xe Cúp gần cầu Ba Son, lên xe rồi chạy qua ba ngọn đèn đồng liên tiếp.",
  },
  {
    id: "market-bag",
    name: "Né cú giật túi",
    hint: "Sau kệ phở, chú ý kẻ bịt mặt khom vai lấy đà. Canh lúc hắn lao tới để nhảy qua hoặc vượt bằng xe Cúp.",
  },
  {
    id: "roof-photo",
    name: "Bóng rồng trên nước",
    hint: "Cầm máy ảnh ở Bến Nhà Rồng. Dịch góc máy để lấy được mái và mặt nước, rồi lưu ảnh.",
  },
];
// Mỗi con dấu khắc theo một chi tiết nhận ra ở kích thước 11 × 7.
const locationDies: Record<string, string[]> = {
  dinh: ".....#...../..#######../.#########./.#.#.#.#.#./.#########./.#.#.#.#.#./###########".split("/"),
  ducba: "..#.....#../.###...###./.###...###./.#.#.#.#.#./.#########./.#.#.#.#.#./####...####".split("/"),
  buudien: "....###..../..##...##../.#...#...#./.#..##...#./.#.......#./.##.###.##./###.#.#.###".split("/"),
  duongsach: ".........../###.....###/#..##.##..#/#...###...#/#....#....#/###..#..###/...#####...".split("/"),
  nhahat: ".....#...../....###..../..##.#.##../.#########./.##.###.##./.#..#.#..#./###########".split("/"),
  nguyenhue: ".....#...../..#..#..#../...#.#.#.../.#..###..#./..#######../.#########./...#####...".split("/"),
  caphe42: "..#######../..##.#.##../..#######../..#.#.#.#../..#######../..#.#.###../..#######..".split("/"),
  benthanh: ".....#...../....###..../...#...#.../...#.###.../..#######../###..#..###/####...####".split("/"),
  buivien: "#.........#/#..#...#..#/.##.###.##./...#####.../...#.#.#.../....###..../.....#.....".split("/"),
  bitexco: ".....##..../....###..../....###..../....######./....####.../...#####.../...#####...".split("/"),
  bason: ".....##..../....###..../...#.##..../..#..##..../.#...##.#../###########/.....##....".split("/"),
  landmark81: ".....#...../.....##..../....###..../....####.../...#####.../...######../..#######..".split("/"),
  bachdang: "......#..../...#####.../..##.#.##../..#######../###########/.#########./..##..##...".split("/"),
  binhtay: ".....#...../...#####.../....###..../..#######../...#.#.#.../..#######../###.###.###".split("/"),
  thienhau: "#....#....#/.#.#####.#./..#######../.....#...../#..#####..#/.#########./...#.#.#...".split("/"),
  haosiphuong: "..#######../.#.#####.#./.###...###./.##.....##./.##.....##./.##.....##./###.....###".split("/"),
  nharong: "##.......##/.###...###./...##.##.../.#########./..#.#.#.#../..#######../###########".split("/"),
  caumong: ".........../....###..../..##.#.##../.#.#.#.#.#./#..#.#.#..#/###########/##.......##".split("/"),
  tandinh: ".....#...../....###..../....#.#..../....###..../.#.#####.#./###.#.#.###/.###...###.".split("/"),
  hoconrua: "..#.###.#../...#####.../....###..../.....#...../.....#...../.#..###..#./..#######..".split("/"),
};
export function drawMapSeal(
  ctx: Ctx,
  chapter: number,
  x: number,
  y: number,
  colour: string,
  locationId = "",
) {
  const rows = locationDies[locationId] ?? dies[chapter];
  ctx.fillStyle = colour;
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++)
      if (row[i] === "#") ctx.fillRect(x + i, y + j, 1, 1);
  });
}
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

function groundShadow(
  ctx: Ctx,
  x: number,
  y: number,
  width: number,
  deep: number,
  chapter: number,
  distance = 0,
) {
  const falloff = Math.max(0.18, 1 - distance / 85);
  const longSide = chapter === 1 || chapter === 4;
  const cast = longSide ? -1 : 1;
  const shadow =
    chapter === 2
      ? "47,38,58"
      : chapter === 1 || chapter === 4
        ? "82,55,66"
        : "65,61,56";
  const cx = Math.round(x),
    cy = Math.round(y),
    half = Math.max(2, Math.round(width / 2));
  ctx.fillStyle = `rgba(${shadow},${0.2 * falloff})`;
  for (let row = 0; row < deep; row++) {
    const reach = Math.round(
      half * (1 - Math.pow((row + 0.5) / deep, 2) * 0.78),
    );
    ctx.fillRect(
      cx - reach + cast * row * (longSide ? 2 : 1),
      cy + row,
      reach * 2,
      1,
    );
  }
  if (distance < 8) {
    ctx.fillStyle = `rgba(${shadow},.38)`;
    ctx.fillRect(
      cx - Math.round(half * 0.65),
      cy,
      Math.max(2, Math.round(width * 0.65)),
      1,
    );
  }
}

// Each row of these sprites is drawn on the same integer grid as the scenery.
function wheel(ctx: Ctx, x: number, y: number) {
  rect(ctx, x - 3, y - 2, 7, 5, INK);
  rect(ctx, x - 2, y - 3, 5, 7, INK);
  rect(ctx, x - 1, y - 1, 3, 3, "#a7afb0");
  rect(ctx, x, y, 1, 1, "#585968");
}
function riderBike(ctx: Ctx, x: number, y: number, paint: string, turn = 0) {
  wheel(ctx, x - 10, y - 3);
  wheel(ctx, x + 11, y - 3);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  const wheelPhase = Math.floor(turn * 10) % 2;
  for (const axle of [-10, 11]) {
    rect(ctx, axle - 2, -5, 2, 1, "#bfbd9d");
    rect(ctx, axle + (wheelPhase ? 1 : -1), -3, 1, 2, "#b3b4a6");
  }
  pigment(ctx, "#534d46", [
    [-15, -8],
    [-12, -10],
    [-2, -9],
    [0, -6],
    [4, -6],
    [7, -15],
    [10, -15],
    [13, -5],
    [11, -5],
    [8, -10],
    [6, -3],
    [-3, -3],
    [-6, -7],
    [-15, -6],
  ]);
  pigment(ctx, paint, [
    [-14, -8],
    [-11, -10],
    [-3, -9],
    [-1, -7],
    [3, -6],
    [5, -5],
    [1, -4],
    [-3, -5],
    [-6, -7],
    [-14, -6],
  ]);
  pigment(ctx, "#e5d6ad", [
    [5, -6],
    [7, -13],
    [8, -15],
    [10, -14],
    [9, -10],
    [8, -5],
  ]);
  rect(ctx, -12, -9, 8, 1, "#a9c5a5");
  rect(ctx, -12, -11, 11, 2, "#534842");
  rect(ctx, -11, -11, 8, 1, "#926c50");
  rect(ctx, -13, -12, 6, 1, "#a5aba2");
  rect(ctx, -15, -8, 2, 2, "#d8744e");
  rect(ctx, -7, -4, 10, 2, "#9f9d8c");
  rect(ctx, -6, -4, 7, 1, "#d0c7aa");
  rect(ctx, -2, -7, 3, 2, "#737a74");
  rect(ctx, 5, -15, 6, 2, "#687d77");
  rect(ctx, 9, -15, 3, 2, "#ffe0a0");
  rect(ctx, 6, -17, 1, 2, "#807c6d");
  rect(ctx, 4, -18, 3, 2, "#c4c8ad");
  ctx.restore();
}
type Pose = "idle" | "walk" | "jump" | "fall" | "bike" | "land" | "lift";
const streetPortraits = new Map<Hero, HTMLImageElement>();
export function setStreetPortrait(hero: Hero, sheet: HTMLImageElement) {
  streetPortraits.set(hero, sheet);
}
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
  eyelid: number,
  npc: boolean,
  outfit: number,
) {
  const key = [hero, action, phase, eyelid, +npc, outfit].join("/");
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
    : action === "idle" && phase >= 2 && phase <= 4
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
  if (action === "idle" && phase >= 2 && phase <= 5)
    b(4, -21 + body, 1, 3, sun);
  b(-3, -21 + body, 3, 1, shade);
  b(0, -20 + body, 2, 1, sun);
  b(-4, -14 + body, 4, 1, shade);
  b(-3, -13 + body, 2, 1, sun);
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
  if (eyelid === 2) b(3, -28 + head, 3, 1, "#815342");
  else {
    b(4, -29 + head + eyelid, 1, 2 - eyelid, ink);
    b(5, -29 + head + eyelid, 1, 1, "#f8dcc0");
  }
  b(4, -26 + head, 2, 1, "#d89072");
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
      const above = original[k - row + 3],
        below = original[k + row + 3];
      const left = original[k - 4 + 3],
        right = original[k + 4 + 3];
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
        ? Math.floor(time * (hero === "Trang" ? 1.88 : 2.07)) % 8
        : action === "land"
          ? Math.max(1, Math.min(3, Math.ceil(impact)))
          : 0;
  // A short close/open stroke, with pauses of different lengths between blinks.
  const blinkClock = (time + (hero === "Trang" ? 1.4 : 0.3)) % 13;
  const lidTime =
    blinkClock < 5.2
      ? blinkClock - 1
      : blinkClock < 8.8
        ? blinkClock - 6.1
        : blinkClock - 10.35;
  const eyelid =
    lidTime < 0 || lidTime >= 0.18
      ? 0
      : lidTime > 0.045 && lidTime < 0.115
        ? 2
        : 1;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(face, 1);
  const atlas = streetPortraits.get(hero);
  if (atlas) {
    const contact = [1, 1, 2, 2, 3, 3, 4, 4];
    const cell =
      action === "walk"
        ? contact[phase]
        : action === "bike"
          ? 7
          : action === "jump" || action === "lift"
            ? 5
            : action === "fall" || action === "land"
              ? 6
              : 0;
    const row = npc ? 2 : outfit ? 1 : 0;
    const side = npc ? 37 : action === "bike" ? 43 : 49;
    const breath =
      action === "idle"
        ? Math.round(0.58 * Math.sin(time * (hero === "Trang" ? 1.48 : 1.61)))
        : 0;
    const height = side + breath - (action === "land" ? phase : 0);
    ctx.drawImage(
      atlas,
      cell * 96,
      row * 96,
      96,
      cell === 6 && hero === "Dũng" ? 94 : 95,
      -Math.floor(side / 2),
      -height,
      side,
      height,
    );
    if (eyelid && action === "idle") {
      const eyeX = hero === "Trang" ? 56 : 53;
      const eyeY = hero === "Trang" ? 13 : 14;
      rect(
        ctx,
        Math.round((eyeX * side) / 96) - Math.floor(side / 2),
        Math.round((eyeY * height) / 96) - height,
        2,
        1,
        eyelid === 2 ? "#a27156" : "#825a48",
      );
    }
  } else {
    const sprite = actorFrame(hero, action, phase, eyelid, npc, outfit);
    ctx.drawImage(sprite, -18, -40);
  }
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
const signLetters: Record<string, string> = {
  A: "010101111101101",
  B: "110101110101110",
  C: "011100100100011",
  E: "111100110100111",
  G: "011100101101011",
  H: "101101111101101",
  I: "111010010010111",
  M: "101111111101101",
  N: "101111111111101",
  O: "010101101101010",
  P: "110101110100100",
  R: "110101110101101",
  T: "111010010010010",
  U: "101101101101111",
  X: "101101010101101",
};
const foodSigns = [
  "BÁNH MÌ",
  "CÀ PHÊ",
  "CƠM TẤM",
  "CHÈ",
  "BÚN BÒ",
  "BÁNH TRÁNG",
  "HỦ TIẾU",
  "PHỞ",
  "ỐC",
  "BÁNH XÈO",
];
const shopBoards = new Map<number, HTMLCanvasElement>();
function shopBoard(index: number) {
  let board = shopBoards.get(index);
  if (board) return board;
  board = document.createElement("canvas");
  board.width = 42;
  board.height = 13;
  const ctx = board.getContext("2d")!;
  rect(ctx, 0, 0, 42, 13, "#735943");
  rect(ctx, 1, 1, 40, 10, "#ddc79c");
  rect(ctx, 1, 1, 40, 1, "#f1dda8");
  rect(ctx, 2, 11, 38, 1, "#a58964");
  const text = foodSigns[index];
  const width = text.length * 4 - 1;
  let x = Math.floor((42 - width) / 2);
  for (const letter of text) {
    const decomposed = letter.normalize("NFD");
    const glyph = signLetters[decomposed[0]];
    if (glyph) {
      for (let i = 0; i < glyph.length; i++)
        if (glyph[i] === "1")
          rect(ctx, x + (i % 3), 5 + Math.floor(i / 3), 1, 1, "#844735");
      if (decomposed.includes("\u0302")) {
        rect(ctx, x + 1, 3, 1, 1, "#8c513e");
        rect(ctx, x, 4, 1, 1, "#8c513e");
        rect(ctx, x + 2, 4, 1, 1, "#8c513e");
      }
      if (decomposed.includes("\u031b")) rect(ctx, x + 2, 4, 1, 1, "#8c513e");
      const mark = decomposed.includes("\u0302") ? 2 : 4;
      if (decomposed.includes("\u0301")) {
        rect(ctx, x + 1, mark, 1, 1, "#8c513e");
        rect(ctx, x + 2, mark - 1, 1, 1, "#8c513e");
      }
      if (decomposed.includes("\u0300")) {
        rect(ctx, x + 1, mark, 1, 1, "#8c513e");
        rect(ctx, x, mark - 1, 1, 1, "#8c513e");
      }
      if (decomposed.includes("\u0309")) {
        rect(ctx, x, mark - 1, 2, 1, "#8c513e");
        rect(ctx, x + 1, mark, 1, 1, "#8c513e");
      }
    }
    x += 4;
  }
  shopBoards.set(index, board);
  return board;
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
    rect(ctx, x - 26 + i * 7, y - 35, 1, 4, i % 2 ? "#c5a46e" : "#966b51");
    rect(ctx, x - 25 + i * 7, y - 36, 3, 1, i % 2 ? "#ffdfac" : "#df9e74");
  }
  person(
    ctx,
    x + 16,
    y - 1,
    t * (1 + index * 0.014) + index * 0.91,
    -1,
    index % 2 ? "Dũng" : "Trang",
    "idle",
    true,
  );
  rect(ctx, x - 20, y - 16, 41, 13, INK);
  rect(ctx, x - 19, y - 15, 39, 10, "#ac7753");
  rect(ctx, x - 18, y - 14, 36, 2, "#dac08a");
  ctx.drawImage(shopBoard(index), x - 20, y - 16);
  rect(ctx, x - 20, y - 18, 42, 3, "#e3cf99");
  rect(ctx, x - 18, y - 4, 3, 4, INK);
  rect(ctx, x + 17, y - 4, 3, 4, INK);
  counterFood(ctx, x, y, index);
  // The dish stays on the stove while the serving hand makes a small stirring arc.
  if (index !== 0 && index !== 1 && index !== 3) {
    const swing = Math.round(Math.sin(t * 2.7 + index) * 2);
    rect(ctx, x + 2 + swing, y - 23, 4, 2, "#efb183");
    rect(ctx, x + 1 + swing, y - 24, 1, 5, "#765b43");
    rect(ctx, x + swing, y - 20, 2, 1, "#b6b4a0");
  }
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

// Integer scan lines keep the drawings on the same grid as the walk cycles.
function pigment(ctx: Ctx, colour: string, points: [number, number][]) {
  const low = Math.min(...points.map((p) => p[1])),
    high = Math.max(...points.map((p) => p[1]));
  ctx.fillStyle = colour;
  for (let y = low; y < high; y++) {
    const intersections: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[i],
        b = points[(i + 1) % points.length],
        line = y + 0.5;
      if ((a[1] <= line && line < b[1]) || (b[1] <= line && line < a[1])) {
        intersections.push(
          a[0] + ((line - a[1]) * (b[0] - a[0])) / (b[1] - a[1]),
        );
      }
    }
    intersections.sort((a, b) => a - b);
    for (let j = 0; j + 1 < intersections.length; j += 2) {
      const left = Math.round(intersections[j]);
      ctx.fillRect(left, y, Math.round(intersections[j + 1]) - left, 1);
    }
  }
}
function interactionLight(ctx: Ctx, x: number, y: number, t: number) {
  const b = Math.round(Math.sin(t * 2.6));
  rect(ctx, x - 1, y + b - 4, 3, 1, "#f6f0cb");
  rect(ctx, x - 2, y + b - 3, 5, 2, "#e1ddad");
  rect(ctx, x - 1, y + b - 3, 3, 3, "#428b67");
  rect(ctx, x, y + b - 3, 1, 1, "#b5f1a4");
  rect(ctx, x, y + b, 1, 1, "#345c54");
}

const houndFrames = new Map<string, HTMLCanvasElement>();
function hound(
  ctx: Ctx,
  x: number,
  facing: number,
  t: number,
  running: boolean,
) {
  const phase = Math.floor(t * (running ? 12 : 3)) % 8;
  const key = Number(running) * 8 + phase;
  let sprite = houndFrames.get(String(key));
  if (!sprite) {
    sprite = document.createElement("canvas");
    sprite.width = 48;
    sprite.height = 32;
    const g = sprite.getContext("2d")!;
    g.translate(24, 30);
    const bob = running && phase % 4 < 2 ? 1 : 0;
    const leg = (hip: number, reach: number, far: boolean) => {
      const k = running ? [-4, -2, 1, 4, 5, 2, -1, -3][(phase + reach) % 8] : 0;
      const ankle = hip + k;
      pigment(g, far ? "#685044" : "#a76740", [
        [hip - 3, -10],
        [hip + 2, -10],
        [ankle + 1, -5],
        [ankle, -2],
        [ankle + 3, -1],
        [ankle + 3, 0],
        [ankle - 2, 0],
        [ankle - 2, -4],
        [hip - 3, -7],
      ]);
      rect(g, ankle, -2, 3, 1, far ? "#967252" : "#efd29a");
    };
    leg(-9, 4, true);
    leg(7, 0, true);
    g.save();
    g.translate(0, bob);
    pigment(g, "#874b37", [
      [-12, -14],
      [-17, -14],
      [-21, -18],
      [-21, -23],
      [-18, -26],
      [-14, -25],
      [-12, -22],
      [-14, -19],
      [-16, -20],
      [-16, -22],
      [-18, -22],
      [-18, -18],
      [-15, -17],
      [-11, -19],
    ]);
    rect(g, -19, -25, 4, 1, "#edb675");
    pigment(g, "#87513a", [
      [-15, -16],
      [-12, -20],
      [-4, -20],
      [2, -18],
      [7, -19],
      [9, -23],
      [17, -21],
      [15, -14],
      [10, -8],
      [5, -7],
      [-1, -9],
      [-8, -8],
      [-14, -10],
    ]);
    pigment(g, "#c98449", [
      [-14, -16],
      [-11, -19],
      [-5, -19],
      [1, -17],
      [7, -18],
      [13, -20],
      [12, -15],
      [7, -12],
      [1, -13],
      [-6, -12],
      [-12, -11],
    ]);
    pigment(g, "#eab477", [
      [-13, -16],
      [-10, -19],
      [-6, -19],
      [-9, -17],
      [-7, -16],
      [-10, -16],
      [-12, -14],
    ]);
    pigment(g, "#f1d0a0", [
      [5, -15],
      [10, -18],
      [14, -17],
      [11, -12],
      [7, -8],
      [1, -9],
      [4, -10],
    ]);
    pigment(g, "#ad6e45", [
      [7, -21],
      [7, -28],
      [11, -26],
      [13, -23],
      [16, -26],
      [18, -24],
      [17, -20],
      [21, -18],
      [21, -15],
      [16, -14],
      [11, -15],
      [9, -17],
    ]);
    pigment(g, "#e5a764", [
      [9, -26],
      [12, -22],
      [16, -23],
      [16, -20],
      [19, -19],
      [19, -17],
      [13, -17],
      [11, -18],
    ]);
    pigment(g, "#f5d6a3", [
      [15, -18],
      [20, -18],
      [21, -17],
      [19, -15],
      [16, -15],
      [14, -16],
    ]);
    rect(g, 9, -25, 1, 3, "#70423a");
    rect(g, 15, -21, 2, 2, "#493730");
    rect(g, 16, -21, 1, 1, "#fce2a9");
    rect(g, 20, -18, 2, 2, "#40332e");
    rect(g, 17, -15, 3, 1, "#70443b");
    pigment(g, "#386c6c", [
      [8, -19],
      [11, -16],
      [14, -15],
      [10, -13],
      [8, -9],
      [7, -13],
      [6, -16],
    ]);
    rect(g, 8, -17, 2, 2, "#83b3a0");
    rect(g, 11, -15, 2, 1, "#edc979");
    g.restore();
    leg(-8, 0, false);
    leg(9, 4, false);
    houndFrames.set(String(key), sprite);
  }
  ctx.save();
  ctx.translate(Math.round(x), 0);
  ctx.scale(facing, 1);
  ctx.drawImage(sprite, -24, -30);
  ctx.restore();
}

function taxi(ctx: Ctx, x: number, ambulance = false) {
  ctx.save();
  ctx.translate(Math.round(x), 0);
  pigment(ctx, "#48464b", [
    [-24, -12],
    [-22, -18],
    [-14, -19],
    [-9, -26],
    [7, -26],
    [16, -18],
    [24, -16],
    [25, -8],
    [21, -5],
    [-21, -5],
  ]);
  pigment(ctx, ambulance ? "#ede0ba" : "#ccab72", [
    [-23, -13],
    [-21, -17],
    [-12, -18],
    [-8, -24],
    [7, -24],
    [15, -17],
    [23, -15],
    [23, -9],
    [-22, -8],
  ]);
  pigment(ctx, "#46626a", [
    [-10, -18],
    [-7, -23],
    [0, -23],
    [0, -18],
  ]);
  pigment(ctx, "#6f9091", [
    [2, -23],
    [6, -23],
    [13, -18],
    [2, -18],
  ]);
  rect(ctx, -21, -12, 43, 2, ambulance ? "#b65448" : "#867959");
  rect(ctx, 18, -15, 5, 2, "#ffe5a9");
  rect(ctx, -22, -14, 3, 2, "#bf6650");
  if (ambulance) {
    rect(ctx, -5, -28, 7, 2, "#ce604e");
    rect(ctx, -12, -17, 2, 5, "#b64c3e");
    rect(ctx, -14, -15, 6, 2, "#b64c3e");
  }
  wheel(ctx, -14, -5);
  wheel(ctx, 15, -5);
  ctx.restore();
}

export type StreetEvent =
  | "hurt"
  | "bark"
  | "thiefWarning"
  | "dodgedThief"
  | "ram"
  | "fuel"
  | "rescue"
  | "riverLights";
const streetTalk = [
  ["Chụp lẹ nghen,|tóc tui hết chịu gió rồi!", "Cà phê ít đá nha.|Ít đá, chớ hổng ít cà phê!", "Ai kêu một ly bạc xỉu?|Ly này xỉu vì thiếu sữa rồi!"],
  ["Tui giữ bàn cho.|Đi đâu nhớ về trả ghế!", "Chụp thêm tấm nữa!|Tấm nãy tui đang… nháy.", "Mới tính đi về.|Quán bật đúng bài tủ rồi!"],
  ["Gió sông mát ghê.|Nón tui cũng đi hóng mát rồi!", "Đứng đây thấy rõ lắm.|Thấy luôn kẹt xe bên kia!", "Đứng sát vô chụp nè.|Để cái tháp khỏi bị mọc trên đầu!"],
  ["Ăn chưa? Chưa hả?|Vậy mới dễ làm bạn!", "Đi chợ mua có bó hành.|Về xách nguyên hai giỏ!", "Dì cân dư miếng nghen.|Tại cục này nó có duyên!"],
  ["Sài Gòn có hai mùa.|Mùa nóng với mùa trà đá!", "Tui chỉ đường cho.|Đi ngang xe bánh thì ghé nghen!", "Nhìn bảng tên đường hả?|Tui nhớ bằng xe hủ tiếu à!"],
];
export class World {
  readonly maxHearts = 3;
  hearts = 3;
  lastHit: "dog" | "thief" | "car" | "scooter" | "gap" | null = null;
  chapter: number;
  hero: Hero;
  outfit = 0;
  length: number;
  start = 0;
  checkpoint = streetCheckpoint;
  // Footprints use the same world coordinates as collisions and camera framing.
  shopfronts: number[] = [];
  clearFootprint(x: number, radius: number, paths = true) {
    if (x - radius < this.start + 8 || x + radius > this.length - 8)
      return false;
    if (Math.abs(x - this.checkpoint) < radius + 10) return false;
    if (
      this.spots.some(
        (s) =>
          Math.abs(x - s.x) <
          radius +
            (s.kind === "selfie"
              ? 38
              : s.kind === "food"
                ? 30
                : s.kind === "job"
                  ? 26
                  : 15),
      )
    )
      return false;
    return (
      !paths ||
      !this.platforms.some(
        (p) => x + radius > p.left - 4 && x - radius < p.right + 4,
      )
    );
  }
  showStreetTree(x: number) {
    return (
      !this.spots.some(
        (s) =>
          Math.abs(x - s.x) <
          (s.kind === "food" || s.kind === "selfie" ? 50 : 32),
      ) && !this.platforms.some((p) => x > p.left - 17 && x < p.right + 17)
    );
  }
  mapId = "";
  photoX = 0;
  photoGuests: number[] = [];
  calledBike = false;
  bikeGlow = 0;
  stamina = 1;
  private nextTalk = 1.4;
  private speech = "";
  private speaker = -1;
  private speechX = 0;
  private speechUntil = 0;
  private lastQuip = -1;
  exhausted = false;
  delivery = 0;
  entryTime = 0;
  entryDistance = 0;
  enterFromLeft(distance: number) {
    this.entryDistance = distance;
    this.entryTime = 0.9;
  }
  startDelivery() {
    this.delivery = 2.65;
    this.grace = 3.8;
    this.x = this.checkpoint;
    this.vx = 0;
  }
  dismount(now = Date.now()) {
    if (this.rideLeft <= 0) return false;
    this.rideLeft = 0;
    this.vx = 0;
    this.fuelReadyAt = now + 60_000;
    const parking = this.spots.find((s) => s.kind === "ride");
    if (parking) parking.x = this.x;
    return true;
  }
  useMap(id: string, start: number, end: number, pin: number) {
    this.mapId = id;
    this.start = start;
    this.length = end;
    this.x = Math.max(start + 12, Math.min(end - 14, this.x));
    this.checkpoint = Math.min(end - 80, start + streetCheckpoint);
    this.spots = this.spots.filter(
      (s) => s.x >= start && s.x < end && s.kind !== "exit",
    );
    for (const site of this.spots)
      if (site.kind === "selfie") site.kind = "place";
    if (id !== "vong-tap")
      this.spots = this.spots.filter((s) => s.kind !== "ride");
    const roots = streetTrees[this.chapter];
    const clearance = (x: number, preserveTrees = true) =>
      Math.min(
        160,
        ...(preserveTrees
          ? roots.map((tree) => Math.abs(x - tree.x) - 26)
          : []),
        ...this.platforms.map((p) => Math.max(p.left - x, x - p.right) - 8),
        ...this.spots.map(
          (s) => Math.abs(x - s.x) - (s.kind === "food" ? 38 : 16),
        ),
        this.gap ? Math.max(this.gap.left - x, x - this.gap.right) - 12 : 160,
      );
    const choose = (lo: number, hi: number, score: (x: number) => number) => {
      let best = lo,
        value = -Infinity;
      for (let x = lo; x <= hi; x += 4) {
        const n = score(x);
        if (n > value) {
          value = n;
          best = x;
        }
      }
      return best;
    };
    if (id !== "vong-tap") {
      const desired = this.checkpoint;
      this.checkpoint = choose(
        start + 35,
        Math.min(end - 44, start + 185),
        (x) => Math.min(26, clearance(x, false)) - Math.abs(x - desired) * 0.18,
      );
    }
    const exit = choose(
      end - 100,
      end - 16,
      (x) => Math.min(42, clearance(x, false)) - Math.abs(end - 28 - x) * 0.32,
    );
    this.spots.push({
      kind: "exit",
      id: "edge-" + id,
      x: exit,
      y: 0,
      name: "Sang phố",
      note: "",
    });
    const footRoom = (x: number) =>
      Math.min(
        x - start - 38,
        end - x - 38,
        ...this.platforms.map((p) => Math.max(p.left - x, x - p.right)),
        ...this.spots.map(
          (s) => Math.abs(x - s.x) - (s.kind === "food" ? 32 : 9),
        ),
        this.gap ? Math.max(this.gap.left - x, x - this.gap.right) : 160,
      );
    const guestsAt = (x: number) =>
      [-1, 1]
        .map((side) =>
          [32, 26, 21, 17]
            .map((d) => d * side)
            .find((offset) => footRoom(x + offset) >= 11),
        )
        .filter((d): d is number => d !== undefined);
    this.photoX = choose(start + 88, end - 88, (x) => {
      const distance = Math.abs(x - pin),
        room = footRoom(x),
        guests = guestsAt(x).length;
      return (
        Math.min(0, distance - 102) * 45 +
        Math.min(0, room - 18) * 45 +
        Math.min(0, exit - x - 50) * 28 +
        Math.min(0, Math.abs(x - this.checkpoint) - 28) * 15 +
        (guests ? 55 : -260) +
        (guests === 2 ? 25 : 0) +
        Math.min(room, 50) * 0.6 -
        Math.abs(distance - 155) * 0.09 +
        Math.min(40, clearance(x)) * 0.06
      );
    });
    this.photoGuests = guestsAt(this.photoX);
    this.spots.push({
      kind: "selfie",
      id: "photo-" + id,
      x: this.photoX,
      y: 0,
      name: "Góc selfie",
      note: "",
    });
    if (id === "vong-tap" && !this.spots.some((s) => s.kind === "ride")) {
      const x = choose(
        start + 42,
        end - 55,
        (x) =>
          Math.min(48, clearance(x), Math.abs(x - this.checkpoint) - 18) -
          Math.abs(x - (end - 105)) * 0.07,
      );
      this.spots.push({
        kind: "ride",
        id: "bike-" + id,
        x,
        y: 0,
        name: "Xe Cúp",
        note: "",
      });
    }
    this.platforms = this.platforms.filter(
      (p) => p.right > start && p.left < end,
    );
    if (this.dogHome >= start && this.dogHome < end && id !== "vong-tap") {
      const places = this.spots.filter(s => !["exit", "secret"].includes(s.kind));
      const obstacles = this.platforms.filter(p => ["crate","bridge","dock","shelf","stage","approach"].includes(p.style));
      const dogRoom = (x: number) => Math.min(x-start-26, end-26-x,
        ...places.map(s => Math.abs(s.x-x)-43),
        ...obstacles.map(p => Math.max(p.left-x, x-p.right)-8),
        ...(this.gap ? [Math.max(this.gap.left-x,x-this.gap.right)-8] : []));
      const home = choose(start+50,end-50,x => Math.min(74,dogRoom(x)) - Math.abs(x-this.dogHome)*0.035);
      this.dogHome = this.dogX = home;
      const radius = Math.max(0,Math.min(83,dogRoom(home)));
      this.dogLeft = home-radius;
      this.dogRight = home+radius;
    } else this.dogAway = true;
    if (id === "vong-tap") { this.dogX = this.dogHome = Infinity; this.thiefHome = Infinity; }
    if (this.thiefHome < start || this.thiefHome >= end) this.thiefSpent = true;
  }
  spots: Spot[] = [];
  x: number;
  y = 0;
  vx = 0;
  vy = 0;
  grounded = true;
  facing = 1;
  rideLeft = 0;
  fuelReadyAt = 0;
  hasCamera = false;
  collectedSecrets = new Set<string>();
  private pickups: Spot[] = [];
  stamped: readonly string[] = [];
  private events: StreetEvent[] = [];
  private knocked: {
    kind: "dog" | "thief" | "scooter";
    x: number;
    dir: number;
    elapsed: number;
  }[] = [];
  private dogAway = false;
  private knock(kind: "dog" | "thief" | "scooter", x: number) {
    this.knocked.push({ kind, x, dir: this.facing, elapsed: 0 });
    this.events.push("ram");
  }
  private thiefSpent = false;
  private thiefLeaving = false;
  private thiefPhase: "waiting" | "warning" | "dash" = "waiting";
  private thiefX = 0;
  private thiefDir = -1;
  private thiefTimer = 0;
  private thiefHit = false;
  private rescueLeft = 0;
  private hurtFlash = 0;
  private rammedPass = -1;
  private dogX: number;
  private dogDir = -1;
  private dogActive = false;
  private dogRest = 0;
  private dogHome: number;
  private dogLeft = 0;
  private dogRight = 0;
  private thiefHome: number;
  lampCount = 0;
  resets = 0;
  platforms: Platform[] = [];
  private cushion = 0;
  private buffer = 0;
  private elapsed = 0;
  private landing = 0;
  private lift = 0;
  private grace = 0;
  private jumpHeld = false;
  private gap: { left: number; right: number } | undefined;
  private crossing: number;
  constructor(chapter: number, hero: Hero, spawnX = 116) {
    this.chapter = Math.max(0, Math.min(4, Math.trunc(chapter) || 0));
    this.hero = hero;
    this.length = ends[this.chapter];
    this.x = Math.max(
      16,
      Math.min(
        this.length + (this.chapter === 1 ? 1010 : 520) - 14,
        spawnX || 116,
      ),
    );
    const c = this.chapter;
    this.dogHome = [1304, 893, 1123, 1114, 1741][c];
    this.dogX = this.dogHome;
    this.thiefHome = c === 3 ? 1260 : c === 1 ? 1580 : Infinity;
    this.thiefX = this.thiefHome;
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
        x: i ? [1720, 1840, 1900, 1052, 1830][c] : 470,
        y: c === 3 && i ? -26 : 0,
        name,
        note: foodNotes[c][i],
        kind: "food",
      }),
    );
    [680, this.length - 825].forEach((start, i) => {
      const left = start + (i ? 9 : 0),
        top = -54;
      const split = i === 1 && c > 0;
      const gap = [0, 14, 19, 23, 26][c];
      const prizeX = left + (split ? 126 : 99);
      this.platforms.push({ left, right: left + 32, y: -23, style: "crate" });
      if (split) {
        this.platforms.push(
          { left: left + 48, right: left + 86, y: top + 7, style: "awning" },
          { left: left + 86 + gap, right: left + 147, y: top, style: "deck" },
        );
      } else {
        this.platforms.push({
          left: left + 48,
          right: left + 140,
          y: top,
          style: i ? "deck" : "awning",
        });
      }
      this.platforms.push({
        left: left + 158,
        right: left + 186,
        y: -28,
        style: "crate",
      });
      this.spots.push({
        id: "secret-" + c + "-" + i,
        x: prizeX,
        y: top,
        name: hiddenNames[c][i],
        note: hiddenNotes[c][i],
        kind: "secret",
      });
    });
    if (c === 1) this.spots.push({ ...cafe42, x: 1375, y: 0, kind: "place" });
    this.spots.push({
      ...meetups[c],
      x: this.length + (c === 1 ? 460 : 170),
      y: 0,
      kind: "selfie",
    });
    this.length += c === 1 ? 1010 : 520;
    this.spots.push({
      id: "exit-" + c,
      x: this.length - 60,
      y: 0,
      name: c === 4 ? "Gửi bộ bưu thiếp" : "Gửi bưu thiếp",
      note: "Hòm thư đánh dấu cuối phố. Bước tiếp để sang phố bên.",
      kind: "exit",
    });
    this.spots.push({
      id: c === 2 ? "cup" : "cup-" + c,
      x: 568,
      y: 0,
      name: "Xe cúp",
      note: "Chạy 10 giây. Sau chuyến đi, xe hồi xăng trong một phút.",
      kind: "ride",
    });
    if (c === 0)
      this.spots.push({
        id: "may-anh",
        kind: "camera",
        x: 400,
        y: -13,
        name: "Nhặt máy ảnh",
        note: "Máy ảnh nằm trên bậc. Nhảy lên lấy để chụp bưu thiếp cùng Dũng hoặc Trang.",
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
        { left: 905, right: 960, y: -18, style: "shelf" },
        { left: 978, right: 1023, y: -41, style: "shelf" },
        { left: 1030, right: 1073, y: -26, style: "shelf" },
      ],
      [
        { left: 887, right: 1057, y: -18, style: "bridge" },
        { left: 1635, right: 1688, y: -13, style: "dock" },
      ],
    ];
    this.platforms.push(...sidePaths[c]);
    for (const span of sidePaths[c].filter((p) => p.style === "bridge")) {
      for (let step = 1; step <= 3; step++) {
        const y = Math.round((span.y * step) / 4);
        const l = span.left - (4 - step) * 9,
          r = span.right + (3 - step) * 9;
        this.platforms.push(
          { left: l, right: l + 9, y, style: "approach" },
          { left: r, right: r + 9, y, style: "approach" },
        );
      }
    }
    if (c === 2 || c === 4) this.gap = { left: 954, right: 988 };
    this.dogLeft = Math.max(16, this.dogHome - 155);
    this.dogRight = Math.min(this.length - 18, this.dogHome + 155);
    const barriers = this.platforms.filter(
      (p) =>
        p.style === "crate" ||
        p.style === "shelf" ||
        p.style === "bridge" ||
        p.style === "approach" ||
        p.style === "stage" ||
        p.style === "dock",
    );
    for (const obstacle of [...barriers, ...(this.gap ? [this.gap] : [])]) {
      if (obstacle.right < this.dogHome)
        this.dogLeft = Math.max(this.dogLeft, obstacle.right + 15);
      if (obstacle.left > this.dogHome)
        this.dogRight = Math.min(this.dogRight, obstacle.left - 17);
    }
    this.crossing = c === 3 ? 1465 : 582;
  }
  near(): Spot | undefined {
    if (this.hearts <= 0 || this.hurtFlash > 0.3) return;
    let best: Spot | undefined,
      min = Infinity;
    for (const s of this.spots) {
      const dx = Math.abs(this.x - s.x),
        dy = s.kind === "food" && this.y <= s.y + 2 && this.y >= s.y - 38
          ? 0 : Math.abs(this.y - s.y);
      if (
        s.kind === "camera" ||
        s.kind === "secret" ||
        (s.kind === "ride" && this.rideLeft > 0)
      )
        continue;
      if (s.y < 0 && (dy > 3 || (!this.grounded && s.kind !== "food"))) continue;
      if (dx <= 33 && dy <= 24 && dx + dy < min) {
        best = s;
        min = dx + dy;
      }
    }
    return best;
  }
  private collectOnContact() {
    for (const spot of this.spots) {
      if (spot.kind !== "camera" && spot.kind !== "secret") continue;
      if (
        spot.kind === "camera"
          ? this.hasCamera
          : this.collectedSecrets.has(spot.id)
      )
        continue;
      // Contact above the shelf counts on the way up or down. Walking underneath does not.
      if (
        Math.abs(this.x - spot.x) > 12 ||
        this.y > spot.y + 1 ||
        this.y < spot.y - 18
      )
        continue;
      if (spot.kind === "camera") this.hasCamera = true;
      else this.collectedSecrets.add(spot.id);
      this.pickups.push(spot);
    }
  }
  takePickups() {
    return this.pickups.splice(0);
  }
  fuelWait(now = Date.now()) {
    return Math.max(0, Math.ceil((this.fuelReadyAt - now) / 1000));
  }
  ride(now = Date.now()) {
    if (
      (this.mapId === "vong-tap" && this.near()?.kind !== "ride") ||
      this.rideLeft > 0 ||
      this.fuelWait(now)
    )
      return false;
    this.calledBike = false;
    this.bikeGlow = 0.8;
    this.rideLeft = 10;
    this.lampCount = 0;
    this.fuelReadyAt = 0;
    return true;
  }
  private park(now: number) {
    this.rideLeft = 0;
    this.fuelReadyAt = now + 60_000;
    this.events.push("fuel");
  }
  takeEvents() {
    return this.events.splice(0);
  }
  private vehicle() {
    const pass = Math.floor(this.elapsed / 5.8);
    const phase = this.elapsed - pass * 5.8;
    return {
      phase,
      pass,
      car: pass % 3 === 2,
      position: this.crossing - 52 + (phase - 1.5) * 65,
    };
  }
  private injure(cause: NonNullable<World["lastHit"]>, now: number) {
    if (this.hearts <= 0 || (this.grace > 0 && cause !== "gap")) return;
    this.lastHit = cause;
    this.hearts--;
    if (cause === "gap" && this.gap) {
      this.x =
        Math.abs(this.x - this.gap.left) < Math.abs(this.x - this.gap.right)
          ? this.gap.left - 10
          : this.gap.right + 10;
      this.y = 0;
      this.grounded = true;
    }
    this.vx = 0;
    this.vy = 0;
    if (this.rideLeft) this.park(now);
    this.buffer = 0;
    this.jumpHeld = false;
    this.grace = 1.65;
    this.hurtFlash = cause === "dog" ? 0.84 : cause === "thief" ? 0.68 : 0.55;
    this.dogRest = 2.5;
    this.dogActive = false;
    if (this.hearts === 0) {
      this.rescueLeft = 3.65;
      this.resets++;
    }
    this.events.push("hurt");
  }
  private sweepThief(dt: number, now: number) {
    if (this.thiefSpent || !Number.isFinite(this.thiefHome)) return;
    if (this.thiefLeaving) {
      this.thiefX += this.thiefDir * 206 * dt;
      if (this.thiefX < this.start - 280 || this.thiefX > this.length + 280)
        this.thiefSpent = true;
      return;
    }
    if (this.thiefPhase === "waiting") {
      if (Math.abs(this.x - this.thiefHome) > 92) return;
      this.thiefDir = this.x <= this.thiefHome ? -1 : 1;
      this.thiefPhase = "warning";
      this.thiefTimer = 0.48;
      this.events.push("thiefWarning");
      return;
    }
    if (
      this.rideLeft > 0 &&
      !this.thiefHit &&
      Math.abs(this.x - this.thiefX) < 13 &&
      this.y > -15
    ) {
      this.knock("thief", this.thiefX);
      this.thiefSpent = true;
      this.events.push("dodgedThief");
      return;
    }
    this.thiefTimer -= dt;
    if (this.thiefPhase === "warning") {
      if (this.thiefTimer > 0) return;
      this.thiefPhase = "dash";
      this.thiefTimer = 1.45;
    }
    const oldX = this.thiefX;
    this.thiefX += this.thiefDir * 156 * dt;
    // Sweep between positions to avoid skipping contact at a lower render rate.
    const overlaps =
      this.x >= Math.min(oldX, this.thiefX) - 11 &&
      this.x <= Math.max(oldX, this.thiefX) + 11;
    if (!this.thiefHit && overlaps && this.y > -15 && this.grace <= 0) {
      if (this.rideLeft) {
        this.knock("thief", this.thiefX);
        this.events.push("dodgedThief");
        this.thiefSpent = true;
        return;
      }
      this.thiefHit = true;
      this.injure("thief", now);
    }
    if (this.thiefTimer <= 0) {
      this.thiefLeaving = true;
      if (!this.thiefHit) this.events.push("dodgedThief");
    }
  }
  private streetEncounters(dt: number, now: number) {
    if (this.dogHome < this.start || this.dogHome >= this.length) {
      this.sweepThief(dt, now);
      return;
    }
    if (this.dogAway && Math.abs(this.x - this.dogHome) < 550) {
      this.sweepThief(dt, now);
      return;
    }
    if (this.dogAway) {
      this.dogAway = false;
      this.dogX = this.dogHome;
    }
    this.dogRest = Math.max(0, this.dogRest - dt);
    const distance = this.x - this.dogX;
    const inside = Math.abs(this.x - this.dogHome) < 104;
    const chase = inside && !this.dogRest && this.y > -9 && this.grace <= 0;
    if (chase && !this.dogActive) this.events.push("bark");
    this.dogActive = chase;
    const destination = Math.max(
      this.dogLeft,
      Math.min(this.dogRight, chase ? this.x : this.dogHome),
    );
    const dx = destination - this.dogX;
    if (Math.abs(dx) > 1) this.dogDir = Math.sign(dx);
    this.dogX += Math.sign(dx) * Math.min(Math.abs(dx), dt * (chase ? 82 : 40));
    if (chase && Math.abs(distance) < 11) {
      if (this.rideLeft) {
        this.dogRest = 7;
        this.dogActive = false;
        this.dogAway = true;
        this.knock("dog", this.dogX);
      } else {
        this.injure("dog", now);
        return;
      }
    }
    this.sweepThief(dt, now);
  }
  step(dt: number, input: Input, now = Date.now()) {
    const delta = Math.max(0, Math.min(dt, 1 / 20));
    this.elapsed += delta;
    this.bikeGlow = Math.max(0, this.bikeGlow - delta);
    this.entryTime = Math.max(0, this.entryTime - delta);
    if (this.knocked.length) {
      for (const actor of this.knocked) actor.elapsed += delta;
      this.knocked = this.knocked.filter((a) => a.elapsed < 1.15);
    }
    this.hurtFlash = Math.max(0, this.hurtFlash - delta);
    if (this.delivery > 0) {
      this.delivery = Math.max(0, this.delivery - delta);
      return;
    }
    if (this.hearts <= 0) {
      if (this.rescueLeft > 0) {
        this.rescueLeft = Math.max(0, this.rescueLeft - delta);
        if (this.rescueLeft === 0) this.events.push("rescue");
      }
      return;
    }
    if (this.hurtFlash > 0.32) {
      this.sweepThief(delta, now);
      return;
    }
    this.grace = Math.max(0, this.grace - delta);
    if (this.rideLeft > 0) {
      if (this.rideLeft <= delta + 1e-8) this.park(now);
      else this.rideLeft -= delta;
    }
    this.lift = Math.max(0, this.lift - delta);
    this.landing = Math.max(0, this.landing - delta * 20);
    this.cushion = this.grounded ? 0.1 : Math.max(0, this.cushion - delta);
    this.buffer = input.pressed ? 0.1 : Math.max(0, this.buffer - delta);
    const sprinting =
      !!input.sprint && !!input.dir && !this.rideLeft && !this.exhausted;
    this.stamina = Math.max(
      0,
      Math.min(1, this.stamina + delta * (sprinting ? -0.21 : 0.16)),
    );
    if (this.stamina <= 0) this.exhausted = true;
    if (this.stamina >= 0.4) this.exhausted = false;
    const target =
      Math.sign(input.dir || (this.rideLeft ? this.facing : 0)) *
      (this.rideLeft ? 156 : sprinting ? 176 : 120);
    const accel = (input.dir ? 900 : 1200) * delta;
    this.vx +=
      Math.sign(target - this.vx) * Math.min(accel, Math.abs(target - this.vx));
    if (input.dir) this.facing = Math.sign(input.dir);
    let nextX = Math.min(
      this.length - 14,
      Math.max(this.start + 12, this.x + this.vx * delta),
    );
    for (const p of this.platforms) {
      if (
        this.rideLeft ||
        p.style !== "crate" ||
        this.y <= p.y + 0.01 ||
        this.y - 27 >= 0
      )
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
    if (this.chapter === 2 && this.rideLeft && this.lampCount < 3) {
      const lamp = [1140, 1310, 1480][this.lampCount];
      if (this.x < lamp && nextX >= lamp) {
        this.lampCount++;
        if (this.lampCount === 3) this.events.push("riverLights");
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
    const walking = this.grounded;
    this.vy = Math.min(480, this.vy + (this.vy < 0 ? 675 : 1080) * delta);
    this.y += this.vy * delta;
    this.grounded = false;
    if (this.vy >= 0) {
      let floor = Infinity;
      for (const p of this.platforms)
        if (
          this.x + 3 >= p.left &&
          this.x - 3 <= p.right &&
          prevY <=
            p.y +
              (walking && (p.style === "approach" || p.style === "bridge")
                ? 5
                : 0.01) &&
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
    this.collectOnContact();
    const vehicle = this.vehicle();
    if (this.y > 78) {
      this.injure("gap", now);
      return;
    }
    if (
      this.chapter > 0 &&
      this.grace <= 0 &&
      this.crossing >= this.start &&
      this.crossing < this.length &&
      this.rammedPass !== vehicle.pass &&
      vehicle.phase >= 1.5 &&
      vehicle.phase <= 3.1 &&
      Math.abs(this.x - vehicle.position) < (vehicle.car ? 21 : 10) &&
      this.y > -13
    ) {
      if (this.rideLeft && !vehicle.car) {
        this.rammedPass = vehicle.pass;
        this.knock("scooter", vehicle.position);
      } else {
        this.injure(vehicle.car ? "car" : "scooter", now);
        return;
      }
    }
    this.streetEncounters(delta, now);
  }
  drawPickupArrows(ctx: Ctx, width: number, camera: number, ground: number, time: number) {
    const bob = Math.round(Math.sin(time * 2.7));
    for (const spot of this.spots) {
      const offset = spot.kind === "camera" && !this.hasCamera ? 36
        : spot.kind === "secret" && !this.collectedSecrets.has(spot.id) ? 25
        : spot.id === this.mapId && !this.stamped.includes(spot.id) ? 41 : 0;
      const x = Math.round(spot.x - camera);
      if (!offset || x < -7 || x > width + 7) continue;
      const y = ground + spot.y - offset + bob;
      const radius = spot.kind === "camera" ? 5 : 3;
      for (let row = 0; row <= radius; row++) {
        const span = radius - row;
        rect(ctx, x - span, y + row, span * 2 + 1, 1, "#203e3e");
        if (span && row) rect(ctx, x-span+1, y+row, span*2-1, 1, row < 3 ? "#c6ffe0" : "#6ee4ae");
      }
    }
  }
  drawWarnings(
    ctx: Ctx,
    width: number,
    camera: number,
    ground: number,
    motion: boolean,
    allowSpeech = true,
  ) {
    const badge = (worldX: number, above: number) => {
      const x = Math.round(worldX) - Math.round(camera);
      if (x < -9 || x > width + 9) return;
      const y =
        ground - above - (motion ? Math.round(Math.sin(this.elapsed * 5)) : 0);
      for (let row = 0; row < 11; row++) {
        const half = Math.floor((row + 1) / 2);
        rect(ctx, x - half - 1, y + row, half * 2 + 3, 1, "#32243a");
        if (row > 0 && row < 10)
          rect(ctx, x - half, y + row, 2 * half + 1, 1, "#ffcf45");
      }
      rect(ctx, x, y + 3, 1, 4, "#392236");
      rect(ctx, x, y + 8, 1, 1, "#392236");
    };
    if (!this.dogAway && !this.dogRest && Math.abs(this.x - this.dogX) < 175)
      badge(this.dogX, 42);
    if (
      !this.thiefSpent &&
      !this.thiefLeaving &&
      Math.abs(this.x - this.thiefX) < 150
    )
      badge(this.thiefX, 53);
    const checkpointX = Math.round(this.checkpoint - camera);
    if (checkpointX >= -10 && checkpointX < width + 10) {
      // Ceramic first-aid inset in the kerb, visible even when the recovery van is away.
      const y = ground + 3;
      rect(ctx, checkpointX - 7, y, 15, 7, "#413f42");
      rect(ctx, checkpointX - 6, y + 1, 13, 5, "#468477");
      rect(ctx, checkpointX - 1, y + 1, 3, 5, "#ffedc4");
      rect(ctx, checkpointX - 3, y + 2, 7, 2, "#ffedc4");
    }
    if (this.delivery > 0) {
      const x = checkpointX;
      rect(ctx, x - 10, ground - 1, 20, 2, "#84b8a7");
      ctx.save();
      ctx.font = "bold 8px sans-serif";
      ctx.textAlign = "center";
      rect(ctx, x - 23, ground - 76, 46, 12, "#244448");
      ctx.fillStyle = "#ffedc4";
      ctx.fillText("Hồi sức", x, ground - 67);
      ctx.restore();
    }
    if (this.hurtFlash > 0) {
      const x = Math.round(this.x - camera),
        y = Math.round(ground + this.y - 55 - (1 - this.hurtFlash) * 14);
      ctx.save();
      ctx.textAlign = "center";
      ctx.font = "bold 11px monospace";
      ctx.strokeStyle = "#3b212b";
      ctx.lineWidth = 2.5;
      ctx.strokeText("−1 ♥", x, y);
      ctx.fillStyle = "#ffad91";
      ctx.fillText("−1 ♥", x, y);
      ctx.restore();
    }
    if (
      allowSpeech &&
      this.elapsed < this.speechUntil &&
      this.hearts > 0 &&
      !this.rideLeft &&
      !this.near() &&
      Math.abs(this.x - this.speechX) < 112
    ) {
      const lines = this.speech.split("|");
      ctx.save();
      ctx.font = "8px sans-serif";
      const box = Math.min(
        width - 8,
        Math.ceil(
          Math.max(...lines.map((line) => ctx.measureText(line).width)),
        ) + 10,
      );
      const anchor = Math.round(this.speechX - camera),
        x = Math.max(
          4,
          Math.min(
            width - box - 4,
            anchor + (this.speechX < this.x ? -box - 4 : 4),
          ),
        ),
        y = Math.min(ground - 86, ground + this.y - 82);
      rect(ctx, x - 1, y - 1, box + 2, 26, "#293339");
      rect(ctx, x, y, box, 24, "#ffebbd");
      rect(ctx, anchor - 2, y + 24, 5, 2, "#293339");
      ctx.fillStyle = "#3e3538";
      ctx.textAlign = "left";
      lines.forEach((line, i) => ctx.fillText(line, x + 5, y + 10 + i * 10));
      ctx.restore();
    }
    const traffic = this.vehicle();
    if (
      this.chapter > 0 &&
      this.crossing >= this.start &&
      this.crossing < this.length &&
      traffic.pass !== this.rammedPass &&
      traffic.phase >= 0.78 &&
      traffic.phase <= 3.1
    )
      badge(traffic.position, traffic.car ? 42 : 57);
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
    for (const [i, anchor] of streetWalkers[this.chapter].entries()) {
      if (this.mapId === "vong-tap") break;
      if (
        !this.clearFootprint(anchor, 34 + i * 5) ||
        this.shopfronts.some((x) => Math.abs(x - anchor) < 68 + i * 5) ||
        !visible(anchor, 92)
      )
        continue;
      const phase = time * (0.37 + i * 0.035) + i * 1.78;
      const x = Math.round(anchor + Math.sin(phase) * (20 + i * 5));
      const lane = -16 - (i % 2) * 4;
      if (
        this.mapId &&
        Math.abs(x - this.x) < 98 &&
        this.elapsed > this.nextTalk &&
        !this.rideLeft &&
        this.hearts > 0 &&
        !this.near()
      ) {
        const lines = streetTalk[this.chapter];
        const choice =
          this.lastQuip < 0
            ? Math.floor(Math.random() * lines.length)
            : (this.lastQuip +
                1 +
                Math.floor(Math.random() * (lines.length - 1))) %
              lines.length;
        this.lastQuip = choice;
        this.speaker = i;
        this.speech = lines[choice];
        this.speechUntil = this.elapsed + 3.0;
        this.nextTalk = this.speechUntil + 7 + Math.random() * 5;
      }
      if (i === this.speaker) this.speechX = x;

      groundShadow(ctx, x, lane, 11, 3, this.chapter);
      ctx.save();
      ctx.translate(x, lane);
      const size = 0.74 + ((i + this.chapter) % 4) * 0.036;
      ctx.scale(size * (i % 3 === 0 ? 1.12 : 0.95), size);
      person(
        ctx,
        0,
        0,
        time * (0.93 + i * 0.05) + i * 1.83,
        Math.cos(phase) < 0 ? -1 : 1,
        i % 2 ? "Dũng" : "Trang",
        Math.abs(Math.cos(phase)) > 0.25 ? "walk" : "idle",
        true,
      );
      const variant = (this.chapter + i) % 5,
        left = Math.cos(phase) < 0 ? -1 : 1;
      if (variant === 1) {
        rect(ctx, -5 * left, -20, 6, 10, "#315b60");
        rect(ctx, -4 * left, -19, 4, 2, "#69978e");
      }
      if (variant === 2) {
        rect(ctx, 2 * left, -17, 7, 5, "#9d574c");
        rect(ctx, 3 * left, -16, 5, 1, "#dbc295");
      }
      ctx.restore();
    }
    if (this.chapter === 2) {
      [1140, 1310, 1480].forEach((x, i) => {
        if (!visible(x)) return;
        groundShadow(ctx, x, -5, 8, 4, this.chapter);
        ctx.save();
        ctx.translate(0, -5);
        rect(ctx, x, -46, 3, 46, "#43535a");
        rect(ctx, x, -45, 1, 44, "#8b927d");
        rect(ctx, x - 2, -3, 7, 3, "#655d55");
        rect(ctx, x + 1, -48, 9, 2, "#a39575");
        pigment(ctx, "#786747", [
          [x + 5, -47],
          [x + 14, -47],
          [x + 12, -39],
          [x + 8, -39],
        ]);
        const isLit = i < this.lampCount || !this.rideLeft;
        pigment(ctx, isLit ? "#eda64f" : "#919982", [
          [x + 6, -46],
          [x + 13, -46],
          [x + 11, -40],
          [x + 9, -40],
        ]);
        rect(ctx, x + 8, -45, 3, 4, isLit ? "#ffdc87" : "#cac29f");
        if (isLit) {
          ctx.save();
          ctx.globalAlpha = 0.13;
          pigment(ctx, "#ffc977", [
            [x + 9, -38],
            [x + 12, -38],
            [x + 28, 1],
            [x - 9, 1],
          ]);
          ctx.restore();
        }
        ctx.restore();
      });
    }
    if (
      (this.chapter === 1 || this.chapter === 3) &&
      visible(this.chapter === 1 ? 343 : 881)
    ) {
      const sx = this.chapter === 1 ? 343 : 881;
      groundShadow(ctx, sx, -4, 8, 4, this.chapter);
      ctx.save();
      ctx.translate(0, -4);
      rect(ctx, sx, -26, 2, 26, "#685248");
      rect(ctx, sx - 10, -29, 23, 14, "#674735");
      rect(ctx, sx - 9, -28, 21, 12, "#e7bc79");
      rect(ctx, sx + 3, -23, 6, 2, "#72452d");
      rect(ctx, sx + 7, -24, 2, 4, "#72452d");
      if (this.chapter === 1) {
        rect(ctx, sx - 7, -22, 7, 2, "#684945");
        rect(ctx, sx - 6, -20, 1, 2, "#684945");
        rect(ctx, sx - 2, -20, 1, 2, "#684945");
        rect(ctx, sx - 6, -25, 2, 3, "#c46841");
        rect(ctx, sx - 3, -26, 2, 4, "#b95436");
      } else {
        pigment(ctx, "#587d72", [
          [sx - 8, -23],
          [sx, -23],
          [sx - 2, -19],
          [sx - 6, -19],
        ]);
        rect(ctx, sx - 5, -26, 1, 3, "#ab7750");
        rect(ctx, sx - 3, -27, 1, 3, "#ab7750");
      }
      ctx.restore();
    }
    if (this.gap && visible(this.gap.left, 50)) {
      const l = this.gap.left,
        r = this.gap.right;
      // The culvert opens in the kerb, under the deck. The traffic lane stays continuous.
      rect(ctx, l, -4, r - l, 9, night ? "#233445" : "#456569");
      rect(ctx, l, 0, r - l, 3, "#263e43");
      for (let x = l + 2; x < r - 2; x += 9)
        rect(ctx, x, 2 + ((x + Math.floor(time)) % 2), 5, 1, "#739193");
      rect(ctx, l - 4, -2, 4, 7, "#978d80");
      rect(ctx, r, -2, 4, 7, "#978d80");
    }
    for (const p of this.platforms) {
      if (p.right < start - 3 || p.left > start + w + 3) continue;
      const pw = p.right - p.left;
      groundShadow(
        ctx,
        (p.left + p.right) / 2,
        0,
        pw + 3,
        p.style === "crate" ? 4 : 3,
        this.chapter,
      );
      if (p.style === "crate") {
        rect(ctx, p.left, p.y, pw, -p.y, INK);
        rect(ctx, p.left + 2, p.y + 2, pw - 4, -p.y - 4, "#a77b55");
        for (let n = p.y + 6; n < -2; n += 5)
          rect(ctx, p.left + 2, n, pw - 4, 1, "#785945");
        rect(ctx, p.left + 4, p.y + 1, 3, -p.y - 2, "#d0a577");
        rect(ctx, p.right - 7, p.y + 1, 3, -p.y - 2, "#c29162");
        rect(ctx, p.left, p.y, pw, 2, "#efd19a");
        pigment(ctx, "#b88c64", [
          [p.left + 8, -3],
          [p.left + 10, -3],
          [p.right - 7, p.y + 3],
          [p.right - 9, p.y + 3],
        ]);
        for (const x of [p.left + 5, p.right - 6])
          for (const y of [p.y + 3, -4]) {
            rect(ctx, x, y, 1, 1, "#72574a");
          }
        for (let j = 8; j < pw - 8; j += 9)
          rect(ctx, p.left + j, p.y + 5 + (j % 3) * 5, 3, 1, "#c5996c");
      } else if (p.style === "approach") {
        rect(ctx, p.left, p.y, pw, -p.y, "#75685f");
        rect(ctx, p.left, p.y, pw, 2, "#e7c28e");
        rect(ctx, p.left, p.y + 2, 1, -p.y - 2, "#9a8776");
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
        if (bridge) {
          rect(ctx, p.left, p.y - 10, pw, 2, "#517172");
          rect(ctx, p.left, p.y + 4, pw, 4, "#465b59");
          for (let x = p.left + 4; x < p.right - 4; x += 12)
            rect(ctx, x, p.y + 5, 2, 2, "#b6ab88");
          for (const x of [p.left, p.right - 9]) {
            rect(ctx, x, p.y + 7, 9, -p.y - 6, "#827c70");
            rect(ctx, x + 1, p.y + 8, 3, -p.y - 8, "#ad9b81");
          }
        }
        if (p.style === "bench") {
          for (const n of [3, pw - 6])
            rect(ctx, p.left + n, p.y - 9, 2, 10, INK);
          rect(ctx, p.left, p.y - 9, pw, 4, steel);
          rect(ctx, p.left, p.y - 9, pw, 1, "#f4bc7d");
          rect(ctx, p.left + 1, p.y - 7, pw - 2, 1, "#ad7151");
          rect(ctx, p.left + 2, p.y + 3, pw - 4, 1, "#ac7a55");
          for (const n of [4, pw - 6]) {
            rect(ctx, p.left + n, p.y - 8, 1, 1, "#705248");
            rect(ctx, p.left + n, p.y + 5, 2, -p.y - 6, "#73675c");
            rect(ctx, p.left + n - 1, -2, 4, 2, "#675e53");
          }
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
    if (
      this.chapter > 0 &&
      this.crossing >= this.start &&
      this.crossing < this.length &&
      visible(this.crossing, 180)
    ) {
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
      if (
        Math.abs(vehicle.position - this.crossing) < 157 &&
        vehicle.pass !== this.rammedPass
      ) {
        ctx.save();
        // Riders enter from a side street and recede behind the curb at its far end.
        const intoStreet = Math.min(
          1,
          Math.max(0, (148 - Math.abs(vehicle.position - this.crossing)) / 58),
        );
        ctx.translate(vehicle.position, 0);
        ctx.scale(0.45 + 0.55 * intoStreet, 0.45 + 0.55 * intoStreet);
        ctx.translate(-vehicle.position, -(1 - intoStreet) * 36);
        ctx.globalAlpha = intoStreet;
        if (vehicle.car) {
          taxi(ctx, vehicle.position);
        } else if (this.chapter === 3) {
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
          riderBike(ctx, vehicle.position, 0, "#9c605a", time);
        }
        ctx.restore();
      }
    }
    if (this.calledBike && !this.rideLeft) {
      const x = this.x + this.facing * 26;
      groundShadow(ctx, x, -2, 28, 4, this.chapter);
      ctx.save();
      ctx.shadowColor = "#ffe795";
      ctx.shadowBlur = 3 + 2 * Math.sin(time * 5);
      riderBike(ctx, x, -2, "#6cb59c");
      ctx.restore();
    }
    for (const s of this.spots) {
      if (!visible(s.x) || ["selfie", "job", "pet"].includes(s.kind)) continue;
      if (s.kind === "camera") {
        if (!this.hasCamera) {
          groundShadow(ctx, s.x, s.y, 15, 2, this.chapter);
          const y = s.y - 18 + Math.round(Math.sin(time * 2.4) * 2);
          rect(ctx, s.x - 9, s.y - 2, 17, 2, "#665348");
          rect(ctx, s.x - 5, y - 2, 7, 2, "#51443d");
          rect(ctx, s.x - 7, y, 16, 10, "#463c3c");
          rect(ctx, s.x - 7, y, 15, 2, "#dfc8a3");
          rect(ctx, s.x - 6, y + 3, 13, 5, "#ad7952");
          rect(ctx, s.x - 6, y + 2, 3, 1, "#f4debb");
          rect(ctx, s.x - 1, y + 2, 6, 6, "#34484a");
          rect(ctx, s.x, y + 3, 4, 4, "#70969a");
          rect(ctx, s.x + 1, y + 3, 2, 1, "#daf2d3");
          rect(ctx, s.x + 6, y - 1, 2, 1, "#faeacf");
          pigment(ctx, "#97664d", [
            [s.x + 8, y + 2],
            [s.x + 12, y + 5],
            [s.x + 12, y + 10],
            [s.x + 10, y + 12],
            [s.x + 8, y + 10],
            [s.x + 10, y + 9],
            [s.x + 11, y + 6],
            [s.x + 8, y + 4],
          ]);
        }
        continue;
      }
      if (s.kind === "food") {
        const counterLane = s.y ? 0 : -16;
        groundShadow(ctx, s.x + 1, counterLane, 52, 4, this.chapter);
        if (s.y < 0) {
          // The upper serving window belongs to a masonry shop at sidewalk level.
          const left = s.x - 23,
            top = s.y - 1;
          rect(ctx, left, top, 48, -top, "#857764");
          rect(ctx, left + 2, top + 3, 44, -top - 6, "#ac9170");
          rect(ctx, left + 5, top + 7, 17, -top - 7, "#6e6157");
          rect(ctx, left + 24, top + 7, 16, -top - 7, "#7c7364");
          for (let slat = top + 9; slat < -2; slat += 3) {
            rect(ctx, left + 6, slat, 15, 1, "#927f69");
            rect(ctx, left + 25, slat, 14, 1, "#9b8d77");
          }
          rect(ctx, left + 1, -3, 45, 2, "#a6a08c");
        }
        stall(
          ctx,
          s.x,
          s.y + counterLane,
          this.chapter * 2 + Number(s.id.slice(-1)),
          time,
          night,
        );
        interactionLight(ctx, s.x + 18, s.y + counterLane - 46, time + 0.5);
        continue;
      }
      if (s.kind === "secret") {
        if (this.collectedSecrets.has(s.id)) continue;
        groundShadow(ctx, s.x, s.y, 12, 2, this.chapter, 8);
        const y = s.y - 12 + Math.round(Math.sin(time * 3) * 2);
        rect(ctx, s.x - 6, y, 12, 8, INK);
        rect(ctx, s.x - 5, y + 1, 10, 6, "#f4dfad");
        rect(ctx, s.x - 3, y + 2, 4, 3, "#72948c");
        rect(ctx, s.x + 2, y + 1, 2, 2, "#bd665b");
        continue;
      }
      if (s.kind === "ride") {
        if (!this.rideLeft) {
          groundShadow(ctx, s.x, -4, 30, 4, this.chapter);
          riderBike(ctx, s.x, -4, "#65a295");
          if (!this.fuelWait()) interactionLight(ctx, s.x + 7, -27, time + 1.3);
        }
        continue;
      }
      const signOffset = s.id === this.mapId ? -25 : 0;
      groundShadow(ctx, s.x + signOffset, -12, 14, 3, this.chapter);
      ctx.save();
      ctx.translate(signOffset, -12);
      if (s.kind === "exit") {
        // Paint the direction on the curb; keep the route through the doorway open.
        rect(ctx, s.x - 9, 8, 14, 2, "#ffdb93");
        for (let i = 0; i < 4; i++)
          rect(ctx, s.x + 2 + i, 5 + i, 2, 8 - i * 2, "#ffdb93");
      } else {
        const enamel = ["#38675a", "#814e49", "#3b5a78", "#855144", "#63556a"][
          this.chapter
        ];
        rect(ctx, s.x - 7, -17, 15, 13, "#57483f");
        rect(ctx, s.x - 6, -16, 13, 11, enamel);
        rect(ctx, s.x - 8, -18, 16, 2, "#e4c786");
        rect(ctx, s.x - 5, -5, 2, 5, "#82674f");
        rect(ctx, s.x + 4, -5, 2, 5, "#665345");
        drawMapSeal(
          ctx,
          this.chapter,
          s.x - 5,
          -14,
          this.stamped.includes(s.id) ? "#c5bfa9" : "#ffe1a3",
          s.id,
        );
      }
      ctx.restore();
    }
    const post = this.spots.find((s) => s.id === this.mapId);
    if (post) {
      const px = Math.round(post.x),
        py = post.y - 25 + Math.round(Math.sin(time * 2.8) * 1.5);
      if (visible(px)) {
        const ink = "#432f36",
          paper = this.stamped.includes(post.id) ? "#e8d8ac" : "#ffe799";
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(0.74, 0.74);
        ctx.translate(-px, -py);
        rect(ctx, px - 9, py - 6, 19, 13, ink);
        rect(ctx, px - 8, py - 5, 17, 10, paper);
        for (let i = 0; i < 8; i++) {
          rect(ctx, px - 8 + i, py - 5 + Math.floor(i * 0.62), 2, 1, ink);
          rect(ctx, px + 7 - i, py - 5 + Math.floor(i * 0.62), 2, 1, ink);
        }
        rect(ctx, px - 1, py, 4, 3, "#a54445");
        rect(ctx, px + 1, py, 1, 1, "#f7ab75");
        ctx.restore();
      }
    }
    if (!this.dogAway && visible(this.dogX)) {
      groundShadow(ctx, this.dogX, -2, 23, 4, this.chapter);
      ctx.save();
      ctx.translate(0, -2);
      hound(
        ctx,
        this.dogX,
        this.dogDir,
        time,
        this.dogActive || Math.abs(this.dogX - this.dogHome) > 2,
      );
      ctx.restore();
    }
    if (
      Number.isFinite(this.thiefHome) &&
      visible(this.thiefX, 45) &&
      !this.thiefSpent
    ) {
      const x = this.thiefX,
        arc =
          this.thiefPhase === "dash"
            ? Math.sin(Math.PI * (1 - this.thiefTimer / 1.45)) * 7
            : 0,
        dir =
          this.thiefPhase === "waiting" ? (this.x < x ? -1 : 1) : this.thiefDir;
      groundShadow(ctx, x, -3, 12, 4, this.chapter);
      ctx.save();
      ctx.translate(x, -3 + arc);
      if (this.thiefPhase === "dash") {
        ctx.save();
        ctx.scale(dir, 1);
        for (let i = 0; i < 3; i++)
          rect(
            ctx,
            -19 - i * 3,
            -25 + i * 7,
            8 + i * 3,
            1,
            i === 1 ? "#a6a8ab" : "#e1cba6",
          );
        ctx.restore();
      }
      ctx.scale(0.92, 0.92);
      ctx.translate(-x, 0);
      person(
        ctx,
        x,
        0,
        time,
        dir,
        "Dũng",
        this.thiefPhase === "dash"
          ? "walk"
          : this.thiefPhase === "warning"
            ? "lift"
            : "idle",
        true,
      );
      ctx.save();
      ctx.translate(x, 0);
      ctx.scale(dir, 1);
      pigment(ctx, "#47515a", [
        [-2, -29],
        [6, -28],
        [8, -27],
        [6, -24],
        [2, -24],
        [-2, -26],
      ]);
      pigment(ctx, "#243043", [
        [-7, -40],
        [-3, -45],
        [4, -44],
        [6, -40],
        [11, -38],
        [10, -36],
        [-5, -36],
      ]);
      rect(ctx, -4, -41, 8, 2, "#a95353");
      rect(ctx, 0, -28, 6, 1, "#828484");
      pigment(ctx, "#605060", [
        [-5, -21],
        [0, -20],
        [3, -15],
        [2, -9],
        [-5, -10],
        [-6, -14],
      ]);
      rect(ctx, -4, -17, 6, 1, "#977a74");
      rect(ctx, -3, -14, 5, 1, "#977a74");
      ctx.restore();
      ctx.restore();
    }
    for (const a of this.knocked) {
      const k = a.elapsed,
        x = a.x + a.dir * k * 305,
        y = -14 - 210 * k + 92 * k * k;
      if (!visible(x, 48)) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a.dir * k * 5.4);
      ctx.globalAlpha = Math.min(1, (1.15 - k) * 4);
      if (a.kind === "dog") hound(ctx, 0, a.dir, time, true);
      else if (a.kind === "thief")
        person(ctx, 0, 0, time, a.dir, "Dũng", "lift", true);
      else riderBike(ctx, 0, 0, "#9c605a", time);
      ctx.restore();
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
    // A jumping character casts onto the nearest support under the soles.
    ctx.save();
    if (this.entryTime > 0)
      ctx.translate(
        -Math.round(this.entryDistance * (this.entryTime / 0.9) ** 1.45),
        0,
      );
    let surface = 0;
    for (const p of this.platforms) {
      if (this.x >= p.left - 2 && this.x <= p.right + 2 && p.y >= this.y - 0.1)
        surface = Math.min(surface, p.y);
    }
    if (
      this.delivery < 1.12 &&
      (this.hearts > 0 || this.rescueLeft > 1.51) &&
      (surface < 0 ||
        !this.gap ||
        this.x < this.gap.left ||
        this.x > this.gap.right)
    ) {
      groundShadow(
        ctx,
        this.x,
        surface,
        riding ? 30 : 14,
        riding ? 4 : 3,
        this.chapter,
        Math.max(0, surface - this.y),
      );
    }
    if ((this.hearts > 0 && this.delivery < 1.12) || this.rescueLeft > 1.51) {
      ctx.save();
      if (this.hearts === 0) {
        const age = 3.65 - this.rescueLeft;
        const load = Math.min(1, Math.max(0, (age - 1.45) / 0.68));
        ctx.translate(-13 * load, -5 * load);
        const roll = Math.min(1, age * 3.7);
        ctx.translate(this.x, this.y);
        ctx.rotate(-this.facing * roll * 1.28);
        ctx.translate(-this.x, -this.y);
      }
      if (this.hearts > 0 && this.grace > 0 && Math.floor(this.grace * 10) % 2)
        ctx.globalAlpha = 0.74;
      if (
        this.lastHit === "dog" &&
        this.hurtFlash > 0.19 &&
        this.hurtFlash < 0.61
      ) {
        ctx.translate(this.x, this.y - 3);
        ctx.scale(this.facing, 1);
        ctx.rotate(-1.1);
        ctx.scale(this.facing, 1);
        ctx.translate(-this.x, -this.y);
      }
      person(
        ctx,
        this.x + Math.max(0, this.delivery - 0.25) * 11,
        this.y - (riding ? 4 : 0),
        time,
        this.delivery > 0.25 ? -1 : this.facing,
        this.hero,
        riding
          ? "bike"
          : this.delivery > 0.25
            ? "walk"
            : this.hearts === 0 || this.hurtFlash > 0.27
              ? "land"
              : this.grounded
                ? this.landing > 0
                  ? "land"
                  : this.entryTime > 0 || Math.abs(this.vx) > 6
                    ? "walk"
                    : "idle"
                : this.lift > 0
                  ? "lift"
                  : this.vy < 0
                    ? "jump"
                    : "fall",
        false,
        this.outfit,
        this.hearts === 0 ? 3 : this.hurtFlash > 0.27 ? 2 : this.landing,
      );
      if (riding) {
        ctx.save();
        ctx.translate(Math.round(this.x), Math.round(this.y));
        ctx.scale(this.facing, 1);
        riderBike(ctx, 0, 0, "#519585", Math.abs(this.vx) > 1 ? time : 0);
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
    if (this.lastHit === "dog" && this.hurtFlash > 0.6) {
      const phase = (0.84 - this.hurtFlash) / 0.24;
      for (let i = 0; i < 7; i++) {
        const angle = i * 2.4 + phase * 1.8;
        const x = this.x + Math.cos(angle) * (7 + phase * 9),
          y = this.y - 11 + Math.sin(angle) * 7;
        rect(ctx, x - 4, y - 3, 9, 6, "#9a7564");
        rect(ctx, x - 4, y - 4, 8, 6, i % 2 ? "#e2c4a0" : "#ffe0ae");
        rect(ctx, x - 2, y - 5, 5, 1, "#fff0c1");
      }
    } else if (this.lastHit === "dog" && this.hurtFlash > 0.11) {
      for (let i = 0; i < 3; i++) {
        const phase = time * 7 + i * 2.09,
          x = this.x + Math.cos(phase) * 11,
          y = this.y - 20 + Math.sin(phase) * 3;
        rect(ctx, x - 2, y, 5, 1, "#fff3ac");
        rect(ctx, x, y - 2, 1, 5, "#ffd564");
      }
    } else if (this.lastHit === "thief" && this.hurtFlash > 0.08) {
      const x = Math.round(this.x + 8),
        y = Math.round(this.y - 52 - this.hurtFlash * 2);
      const rows = ["###", "#.#", "..#", ".##", ".#.", "...", ".#."];
      rows.forEach((row, j) =>
        [...row].forEach((c, i) => {
          if (c === "#") {
            rect(ctx, x + i * 2 + 1, y + j * 2 + 1, 2, 2, INK);
            rect(ctx, x + i * 2, y + j * 2, 2, 2, "#ffe69b");
          }
        }),
      );
    } else if (this.hurtFlash > 0.08) {
      rect(ctx, this.x - 3, this.y - 47, 3, 3, "#ffd5a5");
      rect(ctx, this.x + 1, this.y - 47, 3, 3, "#ffd5a5");
      rect(ctx, this.x - 3, this.y - 44, 7, 2, "#d16b55");
      rect(ctx, this.x - 1, this.y - 42, 3, 2, "#a44841");
    }
    if ((this.rescueLeft > 0 || this.delivery > 0) && visible(this.x, 120)) {
      const receiving = this.delivery > 0;
      const age = receiving
        ? (2.65 - this.delivery) * 1.38
        : 3.65 - this.rescueLeft;
      const travel = Math.min(1, age / 1.42),
        leave = Math.max(0, (age - 2.44) / 1.21);
      const x =
        this.x +
        (receiving ? 34 : 16) -
        (w * 0.72 + 110) * (1 - travel) ** 2 +
        (w * 0.9 + 120) * leave * leave;
      const doors = Math.max(0, Math.min(1, (age - 1.4) * 5, (2.45 - age) * 5));
      groundShadow(ctx, x, 6, 59, 5, this.chapter);
      ctx.save();
      ctx.translate(Math.round(x), 6);
      rect(ctx, -33, -32, 55, 27, "#273342");
      rect(ctx, -32, -30, 52, 23, "#e8e4cc");
      rect(ctx, -31, -19, 49, 3, "#ba4e41");
      rect(ctx, -27, -28, 13, 8, "#537383");
      rect(ctx, -8, -26, 4, 12, "#b63e42");
      rect(ctx, -12, -22, 12, 4, "#b63e42");
      taxi(ctx, 10, true);
      rect(ctx, -29, -31, 27, 23, "#e8e4cc");
      rect(ctx, -19, -28, 4, 11, "#bb4544");
      rect(ctx, -23, -24, 12, 4, "#bb4544");
      rect(ctx, -30, -16, 28, 2, "#bd5144");
      rect(ctx, -31, -29, Math.round(doors * 11), 21, "#354958");
      if (doors > 0.4) {
        rect(ctx, -35, -7, 13, 2, "#aeb4b0");
        rect(ctx, -30, -5, 4, 2, "#4e6170");
      }
      rect(ctx, -9, -35, 11, 3, (time * 6) % 2 < 1 ? "#fe7768" : "#81cbee");
      ctx.restore();
    }
    ctx.restore();
  }
}
