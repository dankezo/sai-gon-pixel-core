import type { Save } from "./save";
import type { LocationMap } from "./locations";
import type { Spot, World } from "./world";
import { streetChallenges, streetTrees } from "./world";
import { streetJobs, jobNames } from "./activities";
export function objectives(map: LocationMap, spots: Spot[], save: Save) {
  const id = map.site.id;
  const groups = [
    { name: "Dấu", done: Number(save.stamps.includes(id)), total: 1 },
    { name: "Selfie", done: Number(save.viewpoints.includes(id)), total: 1 },
  ];
  for (const [kind, name, held] of [
    ["food", "Điểm ăn", save.foods],
    ["secret", "Thư", save.secrets],
  ] as const) {
    const local = spots.filter(
      (s) => s.kind === kind && s.x >= map.start && s.x < map.end,
    );
    if (local.length)
      groups.push({
        name,
        done: local.filter((s) => held.includes(s.id)).length,
        total: local.length,
      });
  }
  const job = streetJobs[id];
  if (job)
    groups.push({
      name: jobNames[job],
      done: Number(save.jobs.includes(job)),
      total: 1,
    });
  const chapterTask = ["dinh", "nhahat", "bason", "thienhau", "nharong"][
    map.chapter
  ];
  if (id === chapterTask) {
    const task = streetChallenges[map.chapter];
    groups.push({
      name: task.name,
      done: Number(save.challenges.includes(task.id)),
      total: 1,
    });
  }
  return groups;
}
export function checklist(map: LocationMap, spots: Spot[], save: Save) {
  return objectives(map, spots, save).flatMap(task => {
    if (task.name === "Dấu") return [{ ...task, name: "Đóng dấu" }];
    if (task.name === "Selfie") return [{ ...task, name: "Chụp selfie" }];
    if (task.name !== "Điểm ăn" && task.name !== "Thư") return [task];
    const food = task.name === "Điểm ăn";
    const collected = food ? save.foods : save.secrets;
    return spots.filter(s => s.kind === (food ? "food" : "secret") && s.x >= map.start && s.x < map.end)
      .map(s => ({ name: food ? "Thử " + s.name.charAt(0).toLocaleLowerCase("vi") + s.name.slice(1) : "Thư · " + s.name,
        done: Number(collected.includes(s.id)), total: 1 }));
  });
}
export function addStreetStops(w: World, m: LocationMap) {
  function position(target: number) {
    let best = m.start + 58,
      high = -Infinity;
    for (let x = m.start + 78; x < m.end - 78; x += 4) {
      const clearance = Math.min(
        100,
        Math.abs(x-w.checkpoint)-15,
        w.encounterClearance(x),
        ...w.photoGuests.map(offset => Math.abs(x-w.photoX-offset)-14),
        ...w.spots.map(
          (s) =>
            Math.abs(s.x - x) -
            (s.kind === "selfie" ? 35 : s.kind === "food" ? 32 : 8),
        ),
        ...w.platforms.map((p) => Math.max(p.left - x, x - p.right)),
        ...streetTrees[m.chapter].map((tree) => Math.abs(tree.x - x) - 12),
      );
      const score = Math.min(62, clearance) - Math.abs(x - target) * 0.05;
      if (score > high) {
        high = score;
        best = x;
      }
    }
    return best;
  }
  const job = streetJobs[m.site.id];
  if (job)
    w.spots.push({
      kind: "job",
      id: job,
      name: jobNames[job],
      x: position(m.site.x + (job === "dance" ? 105 : -115)),
      y: 0,
      note: "",
    });
  if (!w.spots.some(s => s.kind === "camera")) {
    w.spots.push({kind:"camera", id:"may-anh-" + m.site.id, name:"Máy ảnh", note:"Cuộn phim hai kiểu.",
      x:position(m.start + (m.end-m.start)*0.34), y:0});
  }
  for (const desired of [m.start + 76, m.end - 100]) {
    let winner: number | undefined,
      score = Infinity;
    for (let x = m.start + 55; x < m.end - 45; x += 6) {
      if (
        !w.clearFootprint(x, 48) ||
        w.shopfronts.some((other) => Math.abs(other - x) < 130)
      )
        continue;
      if (
        streetTrees[m.chapter].some(
          (tree) => w.showStreetTree(tree.x) && Math.abs(x - tree.x) < 57,
        )
      )
        continue;
      const d = Math.abs(x - desired);
      if (d < score) {
        winner = x;
        score = d;
      }
    }
    if (winner !== undefined) w.shopfronts.push(winner);
  }
}
