import assert from "node:assert/strict";
import { test } from "node:test";
import { RULES, Serving } from "../src/lib/demos/serving.ts";
import { admit } from "../src/lib/demos/provenance.ts";
import { deal, fooled, VISITORS, WANT } from "../src/lib/demos/door.ts";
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

test("breaking one piece of a running platform leaves the rest alone", () => {
  let c = empty();
  while (!settled(c)) c = advance(c);
  c = { ...c, "webapp-operator": "stuck" };
  c = advance(c, new Set(["webapp-operator"]));
  assert.equal(c.workloads, "healthy");
  assert.ok(settled(advance(c)));
});

test("a broken cert-manager stops every later wave until it is fixed", () => {
  let c = empty();
  for (let i = 0; i < 20; i++) c = advance(c, new Set(["cert-manager"]));
  assert.equal(c["cert-manager"], "stuck");
  assert.equal(c["metrics-server"], "healthy");
  assert.equal(c["secret-store"], "missing");
  for (let i = 0; i < 20; i++) c = advance(c);
  assert.ok(settled(c));
});

test("a shift at the door has two good images, and a signature alone lets four bad ones in", () => {
  assert.deepEqual(VISITORS.filter((v) => admit(v.image, WANT).admitted).map((v) => v.id), ["own", "odd"]);
  assert.equal(fooled(VISITORS), 4);
  for (let seed = 0; seed < 50; seed++) {
    let n = seed;
    const round = deal(() => ((n = (n * 16807 + 7) % 2147483647) / 2147483647));
    assert.equal(new Set(round.map((v) => v.id)).size, VISITORS.length);
    assert.notEqual(round[0].id, "own");
  }
});
