import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../src/world.ts";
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
    ["ride", 1],
  ] as const) {
    assert.equal(all.filter((s) => s.kind === kind).length, n);
  }
  assert.ok(
    worlds[4].spots.find((s) => s.kind === "exit")!.x <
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
  assert.equal(w.near()?.kind, "secret");
});
test("Bưu thiếp mái hiên đòi đứng được trên mái", () => {
  const w = new World(0, "Dũng", 779);
  for (let t = 0; t < 50; t++) {
    w.step(dt, { dir: 0, jump: true, pressed: t === 0 });
    assert.notEqual(w.near()?.kind, "secret");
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
test("Khe nước có thể nhảy qua, rớt thì trở về mốc", () => {
  const run = new World(2, "Dũng", 927);
  for (let t = 0; t < 65; t++)
    run.step(dt, { dir: 1, jump: t >= 12, pressed: t === 12 });
  assert.ok(run.x > 1000);
  assert.equal(run.resets, 0);
  const fall = new World(2, "Trang", 222);
  fall.x = 970;
  for (let t = 0; t < 80; t++) fall.step(dt, idle);
  assert.equal(fall.resets, 1);
  assert.equal(fall.x, 222);
  assert.equal(fall.y, 0);
});
test("Xe cúp được kích hoạt từ chỗ để xe và nhanh hơn chạy bộ", () => {
  const w = new World(2, "Dũng");
  w.ride();
  assert.equal(w.rideLeft, 0);
  w.x = 568;
  w.ride();
  for (let t = 0; t < 26; t++)
    w.step(dt, { dir: 1, jump: false, pressed: false });
  assert.ok(w.rideLeft > 0);
  assert.ok(w.vx > 120);
});
test("Đi xuyên năm chương bằng điều khiển thật, chạm được mọi dấu và hòm thư", () => {
  for (let c = 0; c < 5; c++) {
    const w = new World(c, "Dũng");
    const touched = new Set<string>();
    for (let t = 0; t < 3600 && w.x < w.length - 16; t++) {
      const ahead = w.platforms.some(
        (p) => p.style === "crate" && p.left - w.x >= 0 && p.left - w.x < 23,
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
