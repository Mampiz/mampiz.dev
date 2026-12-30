import assert from "node:assert/strict";
import { test } from "node:test";
import { RULES, Serving } from "../src/lib/demos/serving.ts";
import { advance, empty, settled, WAVES } from "../src/lib/demos/waves.ts";

test("forty requests at zero replicas are all answered, on at most three GPUs", () => {
  const s = new Serving();
  s.send(40, true);
  let peak = 0;
  for (let i = 0; i < 80 && s.answered < 40; i++) {
    s.step(1);
    peak = Math.max(peak, s.replicas.length);
  }
  assert.deepEqual([s.answered, s.lost, peak], [40, 0, 3]);
  // CI measured 21.3 s for the first one, with the same settings.
  assert.ok(s.first! > RULES.load && s.first! < 25, String(s.first));
  s.step(60);
  assert.equal(s.replicas.length, 0);
});

test("without the router they are lost, and nothing ever wakes up", () => {
  const s = new Serving();
  s.send(40, false);
  s.step(60);
  assert.deepEqual([s.answered, s.lost, s.replicas.length], [0, 40, 0]);
});

test("the clock does not depend on how it is stepped", () => {
  const [a, b] = [new Serving(), new Serving()];
  a.send(9, true);
  b.send(9, true);
  a.step(40);
  for (let i = 0; i < 400; i++) b.step(0.1);
  assert.equal(a.answered, b.answered);
});

test("every wave waits for the one before", () => {
  let c = empty();
  for (let i = 0; i < 40 && !settled(c); i++) {
    c = advance(c);
    const started = WAVES.findLastIndex((w) => w.some((app) => c[app] !== "missing"));
    for (const wave of WAVES.slice(0, started)) for (const app of wave) assert.equal(c[app], "healthy");
  }
  assert.ok(settled(c));
});

test("a broken cert-manager stops every later wave until it is fixed", () => {
  let c = empty();
  for (let i = 0; i < 20; i++) c = advance(c, "cert-manager");
  assert.equal(c["cert-manager"], "stuck");
  assert.equal(c["metrics-server"], "healthy");
  assert.equal(c["secret-store"], "missing");
  for (let i = 0; i < 20; i++) c = advance(c);
  assert.ok(settled(c));
});
