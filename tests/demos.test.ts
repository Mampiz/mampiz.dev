import test from "node:test";
import assert from "node:assert/strict";
import { Breaker, route, type Provider, type Step } from "../src/lib/demos/breaker.ts";
import { reconcile, type Cluster } from "../src/lib/demos/reconcile.ts";
import { admit, type Identity } from "../src/lib/demos/provenance.ts";
import { scaffold, validate, type World } from "../src/lib/demos/scaffold.ts";
import { fileDigest, jobKey } from "../src/lib/demos/jobs.ts";

test("the circuit opens on the fifth failure and lets one probe through", () => {
  let t = 0;
  const b = new Breaker(5, 100, () => t);
  for (let i = 0; i < 4; i++) b.failure();
  assert.equal(b.current(), "closed");
  b.failure();
  assert.equal(b.current(), "open");
  assert.equal(b.allow(), false);
  t = 100;
  assert.equal(b.current(), "half-open");
  assert.equal(b.allow(), true);
  assert.equal(b.allow(), false, "only one probe at a time");
  b.failure();
  assert.equal(b.current(), "open");
  t = 200;
  assert.equal(b.allow(), true);
  b.success();
  assert.equal(b.current(), "closed");
});

test("a dead provider is retried, failed over, then skipped", async () => {
  const now = () => 0;
  const chain: Provider[] = [
    { name: "openai", model: "a", up: false, breaker: new Breaker(5, 100, now) },
    { name: "anthropic", model: "b", up: true, breaker: new Breaker(5, 100, now) },
  ];
  const run = async () => {
    const steps: Step[] = [];
    const served = await route(chain, (s) => void steps.push(s), async () => {});
    return { served: served?.name, results: steps.map((s) => s.result) };
  };
  const failover = { served: "anthropic", results: ["failed", "failed", "ok"] };
  assert.deepEqual(await run(), failover);
  assert.deepEqual(await run(), failover);
  await run();
  assert.equal(chain[0].breaker.current(), "open");
  assert.deepEqual(await run(), { served: "anthropic", results: ["skipped", "ok"] });
  chain[1].up = false;
  assert.equal((await run()).served, undefined);
});

test("reconcile repairs drift and respects the autoscaler", () => {
  const spec = { replicas: 3, port: 8080, autoscaling: false };
  const c: Cluster = {};
  assert.equal(reconcile(spec, c).length, 3);
  assert.equal(reconcile(spec, c).length, 0, "nothing to do the second time");
  c.deployment!.replicas = 9;
  delete c.service;
  assert.equal(reconcile(spec, c).length, 2);
  assert.equal(c.deployment!.replicas, 3);
  spec.autoscaling = true;
  reconcile(spec, c);
  c.deployment!.replicas = 7;
  assert.equal(reconcile(spec, c).length, 0);
  assert.equal(c.deployment!.replicas, 7);
  spec.autoscaling = false;
  reconcile(spec, c);
  assert.equal(c.hpa, undefined);
});

test("a genuine signature from the wrong workflow is refused", () => {
  const built = { source: "repo", workflow: "release.yml", ref: "main" };
  const want: Identity = { ...built, repositories: ["app", "decoy"] };
  assert.equal(admit({ repository: "app", attestation: built }, want).admitted, true);
  const none = admit({ repository: "app", attestation: null }, want);
  assert.deepEqual(none.checks.map((c) => c.result), ["pass", "fail", "skipped", "skipped", "skipped"]);
  const decoy = admit({ repository: "decoy", attestation: { ...built, workflow: "testdata.yml" } }, want);
  assert.equal(decoy.admitted, false);
  assert.match(decoy.reason, /testdata\.yml/);
  assert.equal(admit({ repository: "other", attestation: built }, want).checks[0].result, "fail");
});

test("scaffolding again after a half failure reuses the repository", () => {
  const world: World = { repos: new Map(), apps: new Map() };
  const req = { name: "shop", image: "nginx:1.27-alpine" };
  assert.equal(scaffold(req, world, false).status, 207);
  assert.equal(world.repos.get("shop"), "incomplete");
  const again = scaffold(req, world, true);
  assert.equal(again.status, 201);
  assert.match(again.lines[0], /reusing/);
  assert.equal(world.repos.size, 1);
  assert.ok(validate({ name: "-bad", image: "nginx:latest" }).name);
  assert.ok(validate({ name: "ok", image: "nginx:latest" }).image);
});

test("the same clip and settings give the same job", async () => {
  const d = await fileDigest(new TextEncoder().encode("abc"));
  assert.equal(d, "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.equal(await jobKey(d, 0.25, 2), await jobKey(d, 0.25, 2));
  assert.notEqual(await jobKey(d, 0.25, 2), await jobKey(d, 0.3, 2));
});
