import test from "node:test";
import assert from "node:assert/strict";
import { World, foodOrder, streetTrees } from "../src/world.ts";
import { locationMaps } from "../src/locations.ts";
import type { Input } from "../src/world.ts";

const dt = 1 / 60;
const idle: Input = { dir: 0, jump: false, pressed: false };
function arc(held: number) {
  const world = new World(0, "Trang");
  let height = 0,
    airtime = 0;
  for (let t = 0; t < 100; t++) {
    world.step(dt, { dir: 1, jump: t < held, pressed: t === 0 });
    height = Math.max(height, -world.y);
    if (world.grounded) break;
    airtime++;
  }
  return { height, airtime, distance: world.x - 116 };
}
test("Cung nhảy cao và nhảy ngắn có khoảng cách rõ", () => {
  const full = arc(60),
    tap = arc(3);
  assert.ok(full.height > 34 && full.height < 38);
  assert.ok(full.height / tap.height > 1.8);
  assert.ok(full.airtime > 32 && full.airtime < 39);
  console.log("Cung nhảy thật", { full, tap });
});
test("Nội dung có 12 dấu chính, 2 dấu thưởng, 10 món và 10 bí mật", () => {
  const worlds = Array.from({ length: 5 }, (_, i) => new World(i, "Dũng"));
  const all = worlds.flatMap((w) => w.spots);
  assert.equal(new Set(all.map((s) => s.id)).size, all.length);
  for (const [kind, n] of [
    ["stamp", 12],
    ["bonus", 2],
    ["food", 10],
    ["secret", 10],
    ["exit", 5],
    ["ride", 5],
    ["camera", 1],
  ] as const) {
    assert.equal(all.filter((s) => s.kind === kind).length, n);
  }
  assert.ok(
    worlds[4].spots.find((s) => s.kind === "exit")!.x >
      worlds[4].spots.find((s) => s.kind === "bonus")!.x,
  );
});
test("Thùng đặc chặn từ bên, có thể nhảy lên thùng rồi nhảy lên mái", () => {
  const w = new World(0, "Dũng", 660);
  for (let t = 0; t < 30; t++)
    w.step(dt, { dir: 1, jump: false, pressed: false });
  assert.equal(w.x, 677);
  for (let t = 0; t < 40; t++)
    w.step(dt, { dir: t < 28 ? 1 : 0, jump: true, pressed: t === 0 });
  assert.equal(w.y, -23);
  for (let t = 0; t < 45; t++)
    w.step(dt, { dir: 1, jump: true, pressed: t === 0 });
  assert.equal(w.y, -54);
  assert.ok(
    w.platforms.some((p) => p.y === w.y && w.x >= p.left && w.x <= p.right),
  );
});
test("Bưu thiếp mái hiên đòi đứng được trên mái", () => {
  const w = new World(0, "Dũng", 779);
  for (let t = 0; t < 50; t++) {
    w.step(dt, { dir: 0, jump: true, pressed: t === 0 });
    assert.equal(w.takePickups().length, 0);
  }
});
test("Lệnh nhảy sau mép bậc và ngay trước khi đáp đều được tiếp nhận", () => {
  const edge = new World(0, "Dũng");
  edge.x = 822;
  edge.y = -54;
  edge.vx = 120;
  for (let t = 0; t < 5; t++) edge.step(dt, { ...idle, dir: 1 });
  assert.equal(edge.grounded, false);
  edge.step(dt, { dir: 1, jump: true, pressed: true });
  assert.ok(edge.vy < 0);
  const buf = new World(0, "Trang");
  buf.y = -3;
  buf.vy = 90;
  buf.grounded = false;
  buf.step(dt, { dir: 0, jump: true, pressed: true });
  buf.step(dt, { dir: 0, jump: true, pressed: false });
  buf.step(dt, { dir: 0, jump: true, pressed: false });
  assert.ok(buf.vy < 0);
});
test("Khe nước có thể nhảy qua, rớt thì mất một tim và lên bờ gần nhất", () => {
  const run = new World(2, "Dũng", 927);
  for (let t = 0; t < 65; t++)
    run.step(dt, { dir: 1, jump: t >= 12, pressed: t === 12 });
  assert.ok(run.x > 1000);
  assert.equal(run.resets, 0);
  const fall = new World(2, "Trang", 222);
  fall.x = 970;
  for (let t = 0; t < 80; t++) fall.step(dt, idle);
  assert.equal(fall.resets, 0);
  assert.equal(fall.hearts, 2);
  assert.equal(fall.x, 944);
  assert.equal(fall.y, 0);
});
test("Xe Cúp gọi được từ mọi vị trí và nhanh hơn chạy bộ", () => {
  const w = new World(2, "Dũng");
  assert.equal(w.ride(), true);
  assert.equal(w.rideLeft, 10);
  for (let t = 0; t < 26; t++)
    w.step(dt, { dir: 1, jump: false, pressed: false });
  assert.ok(w.rideLeft > 0);
  assert.ok(w.vx > 120);
});
test("Xe chạy đúng 10 giây và dùng cùng mốc hồi xăng sau khi đổi phố, tải lại", () => {
  const w = new World(0, "Dũng", 568),
    start = 1_800_000_000_000;
  assert.equal(w.ride(start), true);
  assert.equal(w.ride(start + 80), false);
  for (let i = 1; i <= 599; i++) w.step(dt, idle, start + (i * 1000) / 60);
  assert.ok(w.rideLeft > 0 && w.rideLeft < 0.017);
  w.step(dt, idle, start + 10_000);
  assert.equal(w.rideLeft, 0);
  assert.equal(w.fuelReadyAt, start + 70_000);
  const restored = new World(2, "Trang", 568);
  restored.fuelReadyAt = w.fuelReadyAt;
  assert.equal(restored.fuelWait(start + 55_000), 15);
  assert.equal(restored.ride(start + 69_999), false);
  assert.equal(restored.ride(start + 70_000), true);
  for (let i = 0; i < 20; i++)
    restored.step(dt, { dir: 1, pressed: i === 0, jump: true }, start + 70_000);
  assert.equal(restored.vx, 156);
  assert.ok(restored.y < -20);
});
test("Nhặt máy ảnh trên bậc, chụp lại ở cùng bậc không cấp máy lần hai", () => {
  const w = new World(0, "Trang", 400);
  assert.equal(w.takePickups().length, 0);
  for (let i = 0; i < 60; i++)
    w.step(dt, { ...idle, pressed: i === 0, jump: true });
  assert.equal(w.y, -13);
  assert.deepEqual(
    w.takePickups().map((s) => s.kind),
    ["camera"],
  );
  assert.equal(w.hasCamera, true);
  assert.equal(w.takePickups().length, 0);
});
test("Chó cắn dưới đất, bậc cao an toàn, xe Cúp đẩy chó ra khỏi lối", () => {
  const ground = new World(3, "Dũng", 1114);
  ground.step(dt, idle);
  assert.equal(ground.resets, 0);
  assert.equal(ground.hearts, 2);
  assert.equal(ground.x, 1114);
  assert.ok(ground.takeEvents().includes("hurt"));
  const high = new World(3, "Dũng", 1049);
  high.y = -26;
  for (let i = 0; i < 360; i++) high.step(dt, idle);
  assert.equal(high.resets, 0);
  assert.equal(high.y, -26);
  const ride = new World(3, "Dũng", 568);
  ride.ride();
  ride.x = 1114;
  ride.step(dt, idle);
  assert.equal(ride.resets, 0);
  assert.ok(ride.takeEvents().includes("ram"));
});
test("Cướp báo trước rồi chạy lướt qua, có thể nhảy né hoặc húc bằng Cúp", () => {
  const hit = new World(3, "Trang", 1220);
  hit.step(dt, idle);
  assert.deepEqual(hit.takeEvents(), ["thiefWarning"]);
  for (let i = 0; i < 30; i++) hit.step(dt, idle);
  assert.equal(hit.hearts, 3);
  for (let i = 0; i < 130; i++) hit.step(dt, idle);
  assert.equal(hit.hearts, 2);
  assert.equal(hit.lastHit, "thief");
  assert.equal(hit.x, 1220);
  assert.deepEqual(hit.takeEvents(), ["hurt"]);
  const evade = new World(3, "Dũng", 1220);
  for (let i = 0; i < 135; i++)
    evade.step(dt, { ...idle, pressed: i === 34, jump: i >= 34 && i < 64 });
  assert.equal(evade.hearts, 3);
  assert.deepEqual(evade.takeEvents(), ["thiefWarning", "dodgedThief"]);
  const ride = new World(3, "Trang", 568);
  ride.ride();
  ride.x = 1220;
  for (let i = 0; i < 140; i++) ride.step(dt, idle);
  assert.equal(ride.hearts, 3);
  assert.deepEqual(ride.takeEvents(), ["thiefWarning", "ram", "dodgedThief"]);
});
test("Xe Cúp vượt xe máy, ô tô làm mất một tim và dừng xe tại chỗ", () => {
  for (const [seconds, event] of [
    [2.3, "ram"],
    [13.9, "hurt"],
  ] as const) {
    const w = new World(1, "Trang", 568);
    w.x = 300;
    for (let i = 0; i < Math.round(seconds / dt); i++) w.step(dt, idle);
    w.x = 568;
    assert.equal(w.ride(), true);
    w.x = 582;
    w.step(dt, idle);
    assert.ok(w.takeEvents().includes(event));
    assert.equal(w.resets, 0);
    assert.equal(w.hearts, event === "hurt" ? 2 : 3);
    assert.ok(w.x >= 582 && w.x < 583);
  }
});
test("Ba lần chó cắn mới gọi xe cứu thương, sau đó chỉ phát một lần chuyển phố", () => {
  const w = new World(3, "Trang", 1114);
  w.step(dt, idle);
  assert.equal(w.hearts, 2);
  assert.equal(w.x, 1114);
  for (let i = 0; i < 45; i++) w.step(dt, idle);
  assert.equal(w.hearts, 2);
  for (let i = 0; i < 400 && w.hearts > 0; i++) w.step(dt, idle);
  assert.equal(w.hearts, 0);
  const atZero = w.takeEvents();
  assert.equal(atZero.filter((e) => e === "hurt").length, 3);
  assert.ok(!atZero.includes("rescue"));
  for (let i = 0; i < 240; i++) w.step(dt, { ...idle, dir: 1 });
  assert.deepEqual(w.takeEvents(), ["rescue"]);
  assert.equal(w.x, 1114);
  assert.equal(w.resets, 1);
});
test("Mười quầy nhận diện theo dụng cụ và món ăn; quầy phở nằm trên vỉa hè sau kệ", () => {
  const foods = Array.from(
    { length: 5 },
    (_, i) => new World(i, "Dũng"),
  ).flatMap((w) => w.spots.filter((s) => s.kind === "food"));
  assert.equal(new Set(foods.map((s) => foodOrder(s).prompt)).size, 10);
  const pho = foods.find(s => s.name === "Phở")!;
  assert.equal(pho.y, 0);
  assert.ok(pho.x > 1073 + 30);
  for (const f of foods) {
    const order = foodOrder(f);
    assert.equal(new Set(order.choices).size, 3);
    assert.ok(order.choices[order.correct]);
  }
});
test("Qua ba ngọn đèn sau khi lấy xe ven sông mở thử thách đúng một lần", () => {
  const w = new World(2, "Dũng", 568);
  assert.equal(w.ride(0), true);
  const events = [];
  for (let i = 0; i < 1200 && w.x < 1530; i++) {
    const ahead = w.platforms.some(
      (p) => p.y < w.y && p.left - w.x > 0 && p.left - w.x < 27,
    );
    const jump = w.grounded && (ahead || (w.x > 925 && w.x < 949));
    w.step(dt, { dir: 1, jump: true, pressed: jump }, (i * 1000) / 60);
    events.push(...w.takeEvents());
  }
  assert.ok(w.x > 1480);
  assert.equal(w.resets, 0);
  assert.equal(events.filter((e) => e === "riverLights").length, 1);
});
test("Đi xuyên năm chương bằng điều khiển thật, chạm được mọi dấu và hòm thư", () => {
  for (let c = 0; c < 5; c++) {
    const w = new World(c, "Dũng");
    const touched = new Set<string>();
    for (let t = 0; t < 3600 && w.x < w.length - 16; t++) {
      const ahead = w.platforms.some(
        (p) => p.y < w.y && p.left - w.x >= 0 && p.left - w.x < 23,
      );
      const takeoff =
        w.grounded &&
        (ahead || ((c === 2 || c === 4) && w.x > 927 && w.x < 954));
      w.step(dt, { dir: 1, jump: true, pressed: takeoff });
      const s = w.near();
      if (s) touched.add(s.id);
    }
    const missed = w.spots
      .filter(
        (s) => s.kind === "stamp" || s.kind === "bonus" || s.kind === "exit",
      )
      .filter((s) => !touched.has(s.id));
    assert.deepEqual(
      missed.map((s) => s.id),
      [],
      "Chương " + (c + 1),
    );
  }
});

test("Đi bộ qua hai đầu cầu, đế giày theo bậc lên xuống", () => {
  for (const ch of [2, 4]) {
    const w = new World(ch, "Trang", 867);
    let onDeck = false;
    for (let i = 0; i < 160 && w.x < 1096; i++) {
      w.step(dt, { ...idle, dir: 1 });
      if (w.x >= 954 && w.x <= 988) {
        assert.equal(w.y, ch === 2 ? -19 : -18);
        onDeck = true;
      }
    }
    assert.ok(onDeck);
    assert.ok(w.x > 1090);
  }
});
test("Bưu thiếp vào túi ngay khi chạm và không cấp lại", () => {
  const w = new World(1, "Trang");
  const item = w.spots.find((s) => s.kind === "secret")!;
  w.x = item.x;
  w.y = item.y;
  w.step(dt, idle);
  assert.deepEqual(
    w.takePickups().map((s) => s.id),
    [item.id],
  );
  w.step(dt, idle);
  assert.deepEqual(w.takePickups(), []);
  assert.equal(w.near(), undefined);
});

test("Mũi xe tự lăn bánh và mỗi địa điểm có mép, điểm chụp và xe riêng", () => {
  const w = new World(1, "Trang", 2680);
  w.useMap("buivien", 2210, w.length, 2700);
  assert.deepEqual(
    w.spots.filter((s) => s.kind === "place").map((s) => s.id),
    ["buivien"],
  );
  assert.equal(w.spots.filter((s) => s.kind === "selfie").length, 1);
  assert.ok(!w.spots.some((s) => s.kind === "ride"));
  const startX=w.x;
  assert.ok(w.ride());
  for (let i = 0; i < 12; i++) w.step(dt, idle);
  assert.ok(w.x > startX + 10);
  assert.ok(w.checkpoint > 2210 && w.photoX < w.length);
});

test("Hai bên góc chụp thông thoáng và lối ra của cả 20 phố nằm ngoài vật cản", () => {
  const chapters = Array.from({ length: 5 }, (_, i) => new World(i, "Trang"));
  const maps = locationMaps(chapters.map(w => w.spots), chapters.map(w => w.length)).flat();
  assert.equal(maps.length, 20);
  for (const map of maps) {
    const w = new World(map.chapter, "Trang");
    w.useMap(map.site.id, map.start, map.end, map.site.x);
    for (const s of w.spots.filter(s=>s.kind!=="exit"))
      assert.ok(Math.min(s.x-map.start,map.end-s.x)>=70,s.id+" · vật tương tác sát mép");
    assert.ok(Math.min(w.photoX-map.start,map.end-w.photoX)>=88,map.site.id+" · khoảng lùi góc ảnh");
    assert.ok(Math.abs(w.photoX - map.site.x) >= 100, map.site.id);
    const exit = w.spots.find(s => s.kind === "exit")!;
    assert.ok(w.photoGuests.length > 0, map.site.id + ": thiếu người đứng chụp ảnh");
    assert.ok(Math.abs(w.photoX-exit.x)>=49,map.site.id + ": khách chụp chắn lối ra");
    for(const offset of w.photoGuests){
      const x=w.photoX+offset;
      for(const p of w.platforms)assert.ok(Math.max(p.left-x,x-p.right)>=11,map.site.id+": khách đứng trong "+p.style);
      for(const s of w.spots.filter(s=>s.kind==="food"))assert.ok(Math.abs(s.x-x)>=43,map.site.id+": khách đứng trong quầy");
    }
    for (const tree of streetTrees[map.chapter])
      assert.ok(!w.showStreetTree(tree.x) || Math.abs(tree.x - w.photoX) >= 38, map.site.id + ": thân cây che khách chụp");
    for (const p of w.platforms)
      assert.ok(Math.max(p.left - exit.x, exit.x - p.right) >= 14, map.site.id + ": lối ra nằm sát " + p.style);
  }
});
