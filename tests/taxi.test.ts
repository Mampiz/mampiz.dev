import { test } from "node:test";
import assert from "node:assert/strict";
import { crossings, Drive, fleet, taxi } from "../src/lib/taxi.ts";

test("taxis stay on the streets for a long drive and never jump", () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  assert.equal(fleet.length, 10);
  for (const { from, to } of fleet) {
    const drive = new Drive(from, to, random);
    let last = drive.pose.at;
    for (let i = 0; i < 20000; i++) {
      drive.move(0.02);
      const { at, angle } = drive.pose;
      const off = at.map((n) => Math.abs(n - 0.45 - Math.round(n - 0.45)));
      assert.ok(Math.min(...off) < 0.06, `left the street at ${at}`);
      assert.ok(Math.hypot(at[0] - last[0], at[1] - last[1]) < 0.05, "jumped");
      assert.ok(Number.isFinite(angle));
      last = at;
    }
  }
});

test("every crossing has a way out", () => {
  for (const [u, v] of crossings.values()) {
    const ways = [[1, 0], [0, 1], [-1, 0], [0, -1]].filter(([a, b]) => crossings.has(`${u + a},${v + b}`));
    assert.ok(ways.length >= 2);
  }
});

test("a taxi shows its yellow doors from any side", () => {
  for (let a = 0; a < 6.28; a += 0.1) assert.ok(taxi(a).filter((p) => p.cls === "door").length >= 2);
});
