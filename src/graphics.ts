const sprites: Record<string, string[]> = {
  bag: [
    ".....####.....",
    "....#ooyo#....",
    "....######....",
    "..##########..",
    ".#yyyyyyyyyo#.",
    "#ywwyyyyyyyyo#",
    "#yyooyyyyooor#",
    "#oooggggggoor#",
    "#rrrgwwwwgrrr#",
    "#oyy#ywwy#yyr#",
    "#oyy######yyr#",
    "#ooyyyyyyyyyr#",
    "#rooooooooor##",
    ".############.",
  ],
  bike: [
    "..........##..",
    ".........#yy#.",
    "..####....#w..",
    "..#ss#####yw..",
    "....#ggg#y#w..",
    ".####gbby##ww.",
    "#yooybbbbooyw#",
    "#o##oyyyoo##o#",
    ".#bb#....#bb#.",
    "..##......##..",
  ],
  camera: [
    "....####......",
    "..##wwww#..##.",
    ".############.",
    "#wwwwwwwwwwws#",
    "#ws########ss#",
    "#ggg#bttb#ggg#",
    "#gg#btwwwb#gg#",
    "#gg#btgbtb#gg#",
    "#gg#bbgggb#gg#",
    "#ggg#bbbb#ggg#",
    "#ssss####ssss#",
    ".############.",
  ],
  gear: [
    ".....####.....",
    "..##.#ww#.##..",
    ".#ww##ww##ww#.",
    ".#swwwwwwwws#.",
    "..#ww####ws#..",
    "##ww#yyyy#ws##",
    "#wws#y##o#www#",
    "#ssw#y##o#wss#",
    "##sw#oooo#ss##",
    "..#sw####ss#..",
    ".#wwswwwwssw#.",
    ".#ss##ss##ss#.",
    "..##.#ss#.##..",
    ".....####.....",
  ],
  map: [
    "...###....###.",
    "###wyy####wg#.",
    "#ywwyy#gggwg#.",
    "#ygygw#ggwyg#.",
    "#ggygw#wwyyw#.",
    "#ggwwy#yyrrw#.",
    "#gwwyy#yrrrr#.",
    "#wwyyr#yyrry#.",
    "#wyyry#rryyy#.",
    "#gyrwy#yywgg#.",
    "#yywww#ywggg#.",
    "###ygg#wgg###.",
    "...#######...",
  ],
  pause: [
    ".#####..#####.",
    ".#www#..#www#.",
    ".#wyy#..#wyy#.",
    ".#wyy#..#wyy#.",
    ".#wyy#..#wyy#.",
    ".#wyy#..#wyy#.",
    ".#wyy#..#wyy#.",
    ".#wyy#..#wyy#.",
    ".#woo#..#woo#.",
    ".#####..#####.",
  ],
  play: [
    "...##.........",
    "...#w##.......",
    "...#www##.....",
    "...#wwyyy##...",
    "...#wyyyyyo#..",
    "...#wyyyyo#...",
    "...#wyyo##....",
    "...#yo##......",
    "...###........",
  ],
  stamp: [
    "....######....",
    "...#wyyyyy#...",
    "...#yooooo#...",
    "....#yoor#....",
    ".....#or#.....",
    "....#yyo#.....",
    "..##yyyyoo##..",
    ".#yoooooooor#.",
    ".############.",
    "..............",
    "..rrrrrrrrrr..",
  ],
  food: [
    "...w...w......",
    "..w...w...w...",
    "...w...w.w....",
    "..........oo..",
    "...g.yy.oo....",
    ".#yggyyoyyy#..",
    "#wwwwwwwwwww#.",
    ".#trrtttrrt#..",
    "..#wwwwwww#...",
    "...#sssss#....",
    "....#####.....",
  ],
  mail: [
    ".############.",
    "#wwwwwwwwwwww#",
    "#woowwwwwwoow#",
    "#wwroowwoorww#",
    "#wwwwoooowwww#",
    "#wwworrrowwww#",
    "#wwowrrrwowww#",
    "#wowwwwwwwoww#",
    "#ssssssssssss#",
    ".############.",
  ],
  music: [
    ".....########.",
    ".....#yyyyyy#.",
    ".....#y####y#.",
    ".....#y#..#y#.",
    ".....#y#..#y#.",
    ".....#y#..#y#.",
    "...###y#.##y#.",
    "..#wwoy##wyo#.",
    "..#yyo##oyo#..",
    "..####..###...",
  ],
  sound: [
    ".......#......",
    "......#y#..w..",
    ".....#yy#...w.",
    "..###yyy#.w..w",
    ".#wwsyyy#..w.w",
    ".#sssyyy#..w.w",
    "..###yyo#.w..w",
    ".....#yo#...w.",
    "......#o#..w..",
    ".......#......",
  ],
  motion: [
    ".......ww.....",
    "....ww.wwww...",
    "....ww...www..",
    "wwwwwwwwwwwwww",
    "...yyyyyyyyyy.",
    ".....yy..yyy..",
    ".....yy.yyy...",
    "........yy....",
  ],
  close: [
    ".ww......ww.",
    ".www....www.",
    "..www..www..",
    "...wwwwww...",
    "....wwww....",
    "...wwwwww...",
    "..www..www..",
    ".www....www.",
    ".ww......ww.",
  ],
  left: [
    "......ww......",
    ".....www......",
    "....wwww......",
    "...wwwwwwwwww.",
    "..wwwwwwwwwww.",
    ".wwwwwwwwwwww.",
    "..yyyyyyyyyyy.",
    "...yyyyyyyyyy.",
    "....yyyy......",
    ".....yyy......",
    "......yy......",
  ],
};
const colors: Record<string, string> = {
  "#": "#1b1d31",
  w: "#fff6ce",
  y: "#ffce62",
  o: "#d98038",
  r: "#ad473e",
  b: "#233650",
  t: "#6fdad1",
  g: "#308b82",
  s: "#92acac",
};
export function icon(key: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 16;
  c.className = "pixel-icon";
  c.setAttribute("aria-hidden", "true");
  const g = c.getContext("2d")!;
  const sprite = sprites[key] ?? sprites.left;
  if (key === "right" || key === "jump") {
    g.translate(8, 8);
    g.rotate(key === "right" ? Math.PI : Math.PI / 2);
    g.translate(-8, -8);
  }
  const dy = Math.floor((16 - sprite.length) / 2);
  sprite.forEach((line, y) => {
    for (let x = 0; x < line.length; x++) {
      const color = colors[line[x]];
      if (color) {
        g.fillStyle = color;
        g.fillRect(x + 1, y + dy, 1, 1);
      }
    }
  });
  return c;
}
export function decorate(root: ParentNode = document) {
  for (const el of root.querySelectorAll<HTMLElement>("i[data-icon]")) {
    if (!el.firstChild) el.append(icon(el.dataset.icon!));
  }
}
