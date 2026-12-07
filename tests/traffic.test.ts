import assert from "node:assert/strict";
import test from "node:test";
import { lightWheelsNear } from "../src/streetlife.ts";

test("only a bicycle or scooter on the near lane makes a quiet pass", () => {
  for (const x of [273, 698]) assert.equal(lightWheelsNear(x, 0, 0), true);
  for (const [x, seconds] of [[300, 0], [81, 0], [1283, 5], [1548, 0], [2398, 0]]) {
    assert.equal(lightWheelsNear(x, 0, seconds), false);
  }
});
