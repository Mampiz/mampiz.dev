import assert from "node:assert/strict";
import { test } from "node:test";
import { blocks, HOMES, ICONS, SITES } from "../src/lib/city.ts";
import { landmark } from "../src/lib/landmarks.ts";

test("every known building stands on exactly one block", () => {
  for (const name of [...Object.keys(ICONS), ...Object.values(HOMES)]) assert.equal(blocks.filter((b) => b.icon === name).length, 1, name);
});

test("known buildings leave the projects alone and never touch each other", () => {
  const cells = Object.values(ICONS);
  cells.forEach(([u, v], i) => {
    for (const [a, b] of Object.values(SITES)) assert.ok(a !== u || b !== v);
    cells.slice(i + 1).forEach(([a, b]) => assert.ok(Math.abs(a - u) + Math.abs(b - v) > 1));
  });
});

test("their drawings have no broken numbers", () => {
  for (const block of blocks.filter((b) => b.icon))
    for (const { d } of landmark(block)) assert.doesNotMatch(d, /NaN|undefined|Infinity/);
});

test("every project has a building of its own", () => {
  assert.deepEqual(Object.keys(HOMES).sort(), Object.keys(SITES).sort());
  for (const [slug, home] of Object.entries(HOMES)) assert.equal(blocks.find((b) => b.project === slug)?.icon, home);
});
