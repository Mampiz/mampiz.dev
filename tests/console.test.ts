import assert from "node:assert/strict";
import { test } from "node:test";
import { kebab, run, type View } from "../src/lib/console.ts";
import { isFireworksNight } from "../src/lib/festes.ts";

const view: View = {
  wanted: 147,
  standing: 146,
  buildings: [{ id: 4, name: "La Pedrera", down: false }, { id: 9, name: "Park Güell", down: true }],
  projects: [{ slug: "webapp-operator", home: "Tres Xemeneies" }],
};

test("names become valid Kubernetes names", () => {
  assert.equal(kebab("Park Güell"), "park-guell");
  assert.equal(kebab("Peix d'Or"), "peix-d-or");
});

test("a building can be deleted by name, in either spelling", () => {
  for (const line of ["kubectl delete block la-pedrera", "k delete block/la-pedrera", "delete blocks LA-PEDRERA"])
    assert.deepEqual(run(line, view).effect, { do: "knock", ids: [4] });
  assert.equal(run("kubectl delete block park-guell", view).effect, undefined);
  assert.match(run("kubectl delete block nou-camp", view).lines[0], /NotFound/);
});

test("projects cannot be deleted, by slug or by building", () => {
  for (const line of ["kubectl delete project webapp-operator", "kubectl delete block tres-xemeneies", "kubectl delete webapp-operator"]) {
    const reply = run(line, view);
    assert.equal(reply.effect, undefined);
    assert.match(reply.lines[0], /Forbidden/);
  }
});

test("everything else answers something and never throws", () => {
  assert.deepEqual(run("kubectl delete blocks --all", view).effect, { do: "knock-all" });
  assert.deepEqual(run("open webapp-operator", view).effect, { do: "open", slug: "webapp-operator" });
  assert.match(run("kubectl get blocks", view).lines.join("\n"), /park-guell +Rebuilding/);
  assert.deepEqual(run("   ", view).lines, []);
  for (const line of ["kubectl", "sudo rm -rf /", "get", "get pods", "delete", "delete block", "open", "<b>"]) assert.ok(run(line, view).lines.length);
});

test("fireworks only on the right nights, past midnight included", () => {
  assert.ok(isFireworksNight(new Date("2026-12-31T22:59:00Z")));
  assert.ok(isFireworksNight(new Date("2027-01-01T00:30:00Z")));
  assert.ok(isFireworksNight(new Date("2027-06-23T21:00:00Z")));
  assert.ok(!isFireworksNight(new Date("2027-01-01T01:30:00Z")));
  assert.ok(!isFireworksNight(new Date("2026-12-31T12:00:00Z")));
  assert.ok(!isFireworksNight(new Date("2026-12-30T22:00:00Z")));
});
