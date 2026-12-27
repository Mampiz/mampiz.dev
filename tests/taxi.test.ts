import { test } from "node:test";
import assert from "node:assert/strict";
import { crossings, Drive, fleet, GATE, taxi } from "../src/lib/taxi.ts";

test("taxis stay on the streets for a long drive and never jump", () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  assert.equal(fleet.length, 5);
  for (const { from, to, round } of fleet) {
    const drive = new Drive(from, to, round, random);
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

test("only the taxi on its round uses the street with the barrier", () => {
  let seed = 3;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const { from, to, round } of fleet) {
    const drive = new Drive(from, to, round, random);
    let visits = 0;
    for (let i = 0; i < 20000; i++) {
      drive.move(0.02);
      const [u, v] = drive.pose.at;
      if (Math.abs(u - GATE[0]) < 0.15 && Math.abs(v - 3.45) < 0.03) visits++;
    }
    assert.equal(visits > 0, Boolean(round));
  }
});

test("a refused taxi goes back along the same street", () => {
  const drive = new Drive([1, 3], [2, 3], true);
  drive.move(0.23);
  const [u, v] = drive.pose.at;
  drive.turnBack();
  assert.ok(Math.hypot(drive.pose.at[0] - u, drive.pose.at[1] - v) < 1e-9);
  assert.ok(Math.cos(drive.pose.angle) < -0.99);
  drive.move(0.1);
  assert.ok(drive.pose.at[0] < u);
});
