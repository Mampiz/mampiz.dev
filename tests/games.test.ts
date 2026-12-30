import assert from "node:assert/strict";
import { test } from "node:test";
import { faults, Shift, SHIFT, REPAIR } from "../src/lib/demos/shift.ts";
import { fits, PIECES } from "../src/lib/demos/tower.ts";
import { BURSTS, DAY, RULES, Serving } from "../src/lib/demos/serving.ts";

test("the operator loses exactly its repair time on every fault, and doing nothing loses the shift", () => {
  const plan = faults(() => 0.4);
  const [auto, idle] = [new Shift(plan, true), new Shift(plan, false)];
  auto.step(SHIFT);
  idle.step(SHIFT);
  assert.ok(Math.abs(auto.good - (SHIFT - plan.length * REPAIR)) <= plan.length * 20, String(auto.good));
  assert.ok(idle.good < 1000);
  assert.ok(auto.over);
});

test("the tower can be built in the listed order, and every other piece explains itself", () => {
  const placed: string[] = [];
  for (const p of PIECES) {
    assert.ok(fits(p.id, placed), p.id);
    placed.push(p.id);
    if (p.needs.length) assert.ok(p.why && !fits(p.id, []));
  }
});

function day(m: Serving, at: (m: Serving) => void = () => {}) {
  for (let t = 0; t < DAY; t++) {
    for (const b of BURSTS) if (b.at === t) m.send(b.count, true);
    at(m);
    m.step(1);
  }
  return m;
}

test("the autoscaler answers everybody in a day and sleeps in between", () => {
  let slept = false;
  const m = day(new Serving(), (s) => (slept ||= s.now > 60 && s.now < 105 && !s.replicas.length));
  assert.equal(m.answered, 24);
  assert.ok(slept);
  assert.ok(m.gpuSeconds < DAY * RULES.max * 0.7, String(m.gpuSeconds));
});

test("by hand nothing starts alone, and turning a GPU off loses nobody", () => {
  const m = new Serving();
  m.auto = false;
  assert.equal(day(m).answered, 0);
  m.turn(0);
  m.step(12);
  assert.equal(m.running, 2);
  m.turn(0);
  assert.equal(m.running + m.held + m.answered, 24);
  assert.equal(m.replicas.length, 0);
});
