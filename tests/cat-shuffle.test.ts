import { test } from "node:test";
import assert from "node:assert/strict";
import { catShuffle } from "../src/cat-shuffle.ts";

test("Giỏ chứa Mướp có thể theo dõi từ lúc hé giỏ đến khi dừng", () => {
  for (let seed = 1; seed <= 48; seed++) {
    let state = seed * 9301;
    const round = catShuffle(() => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    });
    const track = (t: number) => round.covers(t).find(p => p.piece === round.first)!.slot;
    assert.equal(track(0), round.first);
    assert.equal(track(round.reveal), round.first);
    assert.equal(track(round.end + .01), round.destination);
    assert.notEqual(round.destination, round.first);
    let previous = round.first;
    for (let t = 0; t <= round.end; t += 1/60) {
      const slot = track(t);
      assert.ok(Math.abs(slot - previous) < .13);
      previous = slot;
    }
  }
});
