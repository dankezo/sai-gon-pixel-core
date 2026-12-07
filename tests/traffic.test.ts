import assert from "node:assert/strict";
import test from "node:test";
import { nearestMotor } from "../src/streetlife.ts";

test("cargo bikes, taxis and buses pass without an engine sound", () => {
  // Passes on the near lane of the first chapter, with no scooter in earshot.
  for (const [position, seconds] of [[1283, 5], [1548, 0], [2398, 0]]) {
    assert.equal(nearestMotor(position, 0, seconds).level, 0);
  }
});

test("the bicycle freewheel is local and a passing scooter pans with its position", () => {
  const bicycle = nearestMotor(273, 0, 0);
  assert.equal(bicycle.bicycleNear, true);
  assert.equal(bicycle.level, 0);
  assert.equal(nearestMotor(300, 0, 0).bicycleNear, false);
  const scooter = nearestMotor(698, 0, 0);
  const approaching = nearestMotor(675, 0, 0);
  assert.equal(scooter.pan, 0);
  assert.ok(approaching.pan > 0 && approaching.level > 0 && approaching.level < scooter.level);
});
