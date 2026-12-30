/**
 * The recognisable buildings, each reduced to the two or three things that make
 * it that building. Same projection, same light and same line as every block.
 */
import { arch, centre, clip, CUT, HALF, octagon, project, r } from "./city.ts";
import type { Block, Pt, Wall } from "./city.ts";

/** `g` puts a run of parts in one group, for the few that move. */
export type Part = { c: string; d: string; g?: string };
type P3 = [number, number, number];

const kit = (block: Block, [cu, cv]: Pt) => {
  const parts: Part[] = [];
  const lift = block.project ? 0.07 : 0;
  const at = (u: number, v: number, z = 0) => project([cu + u, cv + v], z + lift);
  const line = (pts: Pt[]) => pts.map(([x, y]) => `${r(x)} ${r(y)}`).join("L");
  let g: string | undefined;
  const add = (c: string, d: string) => parts.push({ c, d, g });
  const group = (name: string, draw: () => void) => {
    g = name;
    draw();
    g = undefined;
  };
  const face = (c: string, pts: P3[]) => add(c, `M${line(pts.map((p) => at(...p)))}Z`);
  const stroke = (c: string, pts: P3[]) => add(c, `M${line(pts.map((p) => at(...p)))}`);
  const box = (u0: number, u1: number, v0: number, v1: number, z0: number, z1: number, roof = "roof") => {
    face("left", [[u0, v1, z1], [u1, v1, z1], [u1, v1, z0], [u0, v1, z0]]);
    face("right", [[u1, v0, z1], [u1, v1, z1], [u1, v1, z0], [u1, v0, z0]]);
    face(roof, [[u0, v0, z1], [u1, v0, z1], [u1, v1, z1], [u0, v1, z1]]);
  };
  const ellipse = (c: string, [x, y]: Pt, rx: number, ry = rx) =>
    add(c, `M${r(x - rx)} ${r(y)}a${r(rx)} ${r(ry)} 0 1 0 ${r(rx * 2)} 0a${r(rx)} ${r(ry)} 0 1 0 ${r(-rx * 2)} 0Z`);
  /** A circle on the ground plane is an ellipse on the page. */
  const disc = (c: string, u: number, v: number, z: number, radius: number) => ellipse(c, at(u, v, z), radius * 141, radius * 75);
  const drum = (u: number, v: number, radius: number, z0: number, z1: number) => {
    const [x, y0] = at(u, v, z0);
    const [, y1] = at(u, v, z1);
    const [a, b] = [radius * 141, radius * 75];
    add("left", `M${r(x - a)} ${r(y1)}V${r(y0)}A${r(a)} ${r(b)} 0 0 0 ${r(x + a)} ${r(y0)}V${r(y1)}Z`);
    add("shade", `M${r(x + a * 0.25)} ${r(y1)}V${r(y0 + b * 0.96)}A${r(a)} ${r(b)} 0 0 0 ${r(x + a)} ${r(y0)}V${r(y1)}Z`);
    disc("roof", u, v, z1, radius);
  };
  const cone = (c: string, u: number, v: number, radius: number, z0: number, z1: number) => {
    const [x, y0] = at(u, v, z0);
    const [, y1] = at(u, v, z1);
    const [a, b] = [radius * 141, radius * 75];
    add(c, `M${r(x - a)} ${r(y0)}A${r(a)} ${r(b)} 0 0 0 ${r(x + a)} ${r(y0)}L${r(x)} ${r(y1)}Z`);
  };
  const onLeft = (v: number): Wall => (along, z) => at(along, v, z);
  const onRight = (u: number): Wall => (along, z) => at(u, along, z);
  // A project keeps a solid block under its building, so it still reads as one.
  const plaza = () => {
    if (!block.project) return face("lawn", octagon(0, 0, HALF, CUT).map(([u, v]): P3 => [u, v, 0]));
    const plot = octagon(0, 0, HALF, CUT);
    plot.forEach((p, i) => {
      const q = plot[(i + 1) % plot.length];
      if (q[1] - p[1] + p[0] - q[0] > 0.001) face("base", [[...p, 0], [...q, 0], [...q, -0.07], [...p, -0.07]]);
    });
    face("base", plot.map(([u, v]): P3 => [u, v, 0]));
  };
  return { parts, at, add, group, face, stroke, box, ellipse, disc, drum, cone, onLeft, onRight, plaza, block };
};
type Kit = ReturnType<typeof kit>;

/** A former factory: two ribbons of glass, the name between them, a dark ground floor. */
export const CLUB = { u0: -0.34, u1: 0.33, v: 0.29, sign: 0.206 };
function razzmatazz(k: Kit) {
  const { u0, u1, v } = CLUB;
  k.plaza();
  k.box(u0, u1, -0.28, v, 0, 0.37);
  k.face("board", [[u0, v, 0.292], [u1, v, 0.292], [u1, v, 0.183], [u0, v, 0.183]]);
  const glass = (z0: number, z1: number) => {
    k.face("pane", [[u0 + 0.02, v, z1], [u1 - 0.02, v, z1], [u1 - 0.02, v, z0], [u0 + 0.02, v, z0]]);
    for (let i = 1; i < 12; i++) {
      const u = u0 + 0.02 + ((u1 - u0 - 0.04) * i) / 12;
      k.stroke("bars", [[u, v, z0], [u, v, z1]]);
    }
  };
  glass(0.295, 0.35);
  glass(0.12, 0.18);
  k.face("portal", [[u0 + 0.03, v, 0.085], [u1 - 0.03, v, 0.085], [u1 - 0.03, v, 0], [u0 + 0.03, v, 0]]);
  for (const a of [-0.18, -0.02, 0.14]) k.face("right", [[a, v, 0.085], [a + 0.03, v, 0.085], [a + 0.03, v, 0], [a, v, 0]]);
}

/** The bullring: a round wall of arches and towers carrying tiled eggs. */
function monumental(k: Kit) {
  const R = 0.36;
  const H = 0.27;
  k.plaza();
  const tower = (deg: number, top: number) => {
    const a = (deg * Math.PI) / 180;
    const [u, v] = [Math.cos(a) * R, Math.sin(a) * R];
    k.box(u - 0.045, u + 0.045, v - 0.045, v + 0.045, 0, top);
    const [x, y] = k.at(u, v, top);
    k.ellipse("egg", [x, y - 8], 6, 8.5);
    k.add("bands", `M${r(x - 5.6)} ${r(y - 6)}q5.6 3.5 11.2 0M${r(x - 5.4)} ${r(y - 11)}q5.4 3 10.8 0`);
  };
  tower(225, 0.36);
  k.drum(0, 0, R, 0, H);
  k.disc("yard", 0, 0, H, 0.29);
  k.disc("bands", 0, 0, H - 0.03, 0.245);
  k.disc("garden", 0, 0, H - 0.06, 0.18);
  const wall: Wall = (deg, z) => {
    const a = (deg * Math.PI) / 180;
    return k.at(Math.cos(a) * R, Math.sin(a) * R, z);
  };
  for (let deg = -22; deg <= 112; deg += 13.4) k.add("pane", arch(wall, deg, 3.6, 0.05, 0.2));
  tower(8, 0.42);
  tower(82, 0.42);
}

/** The iron market: four gabled halls to the corners of the block and a lantern. */
function santAntoni(k: Kit) {
  k.plaza();
  const s = Math.SQRT1_2;
  const W = 0.095;
  const [EAVE, RIDGE] = [0.17, 0.29];
  const hall = (a: Pt, p: Pt) => {
    const at = (along: number, side: number, z: number): P3 => [a[0] * along + p[0] * side, a[1] * along + p[1] * side, z];
    const L = 0.42;
    k.face("shadow-side", [at(0, -W, EAVE), at(L, -W, EAVE), at(L, 0, RIDGE), at(0, 0, RIDGE)]);
    k.face("roof", [at(0, W, EAVE), at(L, W, EAVE), at(L, 0, RIDGE), at(0, 0, RIDGE)]);
    return { at, L };
  };
  hall([-s, -s], [s, -s]);
  for (const a of [[-s, s], [s, -s]] as Pt[]) {
    const { at, L } = hall(a, [s, s]);
    k.face("front", [at(0, W, EAVE), at(L, W, EAVE), at(L, W, 0), at(0, W, 0)]);
    for (let t = 0.13; t < L - 0.02; t += 0.045) k.stroke("windows", [at(t, W, 0.04), at(t, W, 0.13)]);
  }
  const { at, L } = hall([s, s], [s, -s]);
  k.face("left", [at(L, -W, 0), at(L, -W, EAVE), at(L, 0, RIDGE), at(L, W, EAVE), at(L, W, 0)]);
  const gable: Wall = (side, z) => k.at(...at(L, side, z));
  k.add("pane", arch(gable, 0, 0.045, 0.02, 0.21));
  // The lantern where the halls meet.
  const ring = (radius: number, z: number): P3[] => Array.from({ length: 8 }, (_, i) => {
    const t = ((i + 0.5) * Math.PI) / 4;
    return [Math.cos(t) * radius, Math.sin(t) * radius, z];
  });
  const [low, high, cap] = [ring(0.15, 0.24), ring(0.15, 0.4), ring(0.035, 0.52)];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const lean = low[i][0] + low[j][0] - low[i][1] - low[j][1];
    if (low[i][0] + low[j][0] + low[i][1] + low[j][1] <= 0.01) continue;
    k.face(lean < -0.1 ? "left" : lean > 0.1 ? "right" : "front", [low[i], low[j], high[j], high[i]]);
    for (const t of [0.3, 0.7]) {
      const p = (z: number): P3 => [low[i][0] + (low[j][0] - low[i][0]) * t, low[i][1] + (low[j][1] - low[i][1]) * t, z];
      k.stroke("windows", [p(0.29), p(0.37)]);
    }
  }
  const order = [...Array(8).keys()].sort((a, b) => low[a][0] + low[a][1] - low[b][0] - low[b][1]);
  for (const i of order) {
    const j = (i + 1) % 8;
    k.face("roof", [high[i], high[j], cap[j], cap[i]]);
  }
  k.cone("tip", 0, 0, 0.035, 0.52, 0.6);
}

/** Stone in waves, one floor out of step with the next, and the warriors on the roof. */
function pedrera(k: Kit) {
  const N = 96;
  const curve = (z: number, phase: number, grow = 1): P3[] => Array.from({ length: N }, (_, i) => {
    const t = (i / N) * Math.PI * 2;
    const [c, s] = [Math.cos(t), Math.sin(t)];
    // Between a circle and a square, like a chamfered block with soft corners.
    const base = 0.345 / (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** 0.2;
    const radius = (base + 0.011 * Math.sin(11 * t + phase)) * grow;
    return [c * radius, s * radius, z];
  });
  /** The half of a curve that faces us, from its left end to its right end. */
  const near = (pts: P3[]) => {
    const x = (p: P3) => p[0] - p[1];
    const left = pts.reduce((m, p, i) => (x(p) < x(pts[m]) ? i : m), 0);
    const right = pts.reduce((m, p, i) => (x(p) > x(pts[m]) ? i : m), 0);
    const out: P3[] = [];
    for (let i = left; i !== right; i = (i + N - 1) % N) out.push(pts[i]);
    return [...out, pts[right]];
  };
  const H = 0.33;
  const FLOORS = 4;
  // Solid stone behind the floors, so nothing shows between two waves.
  k.face("shade", [...near(curve(0, 0, 0.96)), ...near(curve(H, 0, 0.96)).reverse()]);
  for (let f = 0; f < FLOORS; f++) {
    const [z0, z1] = [(H * f) / FLOORS, (H * (f + 1)) / FLOORS];
    const low = near(curve(z0, f * 1.1));
    const high = near(curve(z1, f * 1.1));
    k.face("left", [...low, ...[...high].reverse()]);
    const from = low.findIndex((p) => p[0] - p[1] > 0.02);
    const to = high.findIndex((p) => p[0] - p[1] > 0.02);
    k.face("shade", [...low.slice(from), ...high.slice(to).reverse()]);
    for (let i = 5; i < low.length - 3; i += 3) {
      const [u, v] = low[i];
      k.stroke("windows", [[u, v, z0 + 0.022], [u, v, z0 + 0.058]]);
    }
  }
  k.face("roof", curve(H, (FLOORS - 1) * 1.1));
  k.disc("yard", -0.12, 0.1, H, 0.085);
  k.disc("yard", 0.1, -0.12, H, 0.085);
  // Chimneys with helmets, and two fatter stairwells.
  const warrior = (u: number, v: number, w: number, h: number) => {
    const [x, y] = k.at(u, v, H);
    k.add("spire", `M${r(x - w)} ${r(y)}Q${r(x - w * 0.3)} ${r(y - h * 0.5)} ${r(x - w * 0.55)} ${r(y - h * 0.66)}Q${r(x - w)} ${r(y - h)} ${r(x)} ${r(y - h)}Q${r(x + w)} ${r(y - h)} ${r(x + w * 0.55)} ${r(y - h * 0.66)}Q${r(x + w * 0.3)} ${r(y - h * 0.5)} ${r(x + w)} ${r(y)}Z`);
    k.add("slits", `M${r(x - w * 0.35)} ${r(y - h * 0.8)}h${r(w * 0.7)}`);
  };
  for (const [u, v, w, h] of [[-0.24, -0.22, 4, 15], [-0.13, -0.24, 4, 17], [0.26, -0.24, 4, 14], [-0.02, 0, 6.5, 22], [-0.26, 0.24, 4, 15], [0.2, 0.02, 4, 16], [0.27, 0.1, 4, 14], [0.06, 0.22, 6.5, 21], [0.17, 0.25, 4, 14]]) warrior(u, v, w, h);
}

/** The arch at the end of a promenade, between two rows of palms. */
function triomf(k: Kit) {
  k.plaza();
  const palm = (u: number, v: number) => {
    const [x, y] = k.at(u, v);
    k.add("trunk", `M${r(x)} ${r(y)}v-17`);
    k.add("frond", `M${r(x)} ${r(y - 17)}q-6 -6 -9 1M${r(x)} ${r(y - 17)}q6 -6 9 1M${r(x)} ${r(y - 17)}q-3 -8 -8 -6M${r(x)} ${r(y - 17)}q3 -8 8 -6M${r(x)} ${r(y - 17)}v-7`);
  };
  if (!k.block.project) for (const u of [-0.24, 0.24]) palm(u, -0.27);
  const [W, T, H, V] = [0.25, 0.12, 0.46, 0.065];
  k.box(-W, W, V - T, V, 0, H);
  const hole = (): Pt[] => {
    const pts: Pt[] = [[-0.095, 0]];
    for (let i = 0; i <= 12; i++) {
      const t = Math.PI - (i * Math.PI) / 12;
      pts.push([Math.cos(t) * 0.095, 0.24 + Math.sin(t) * 0.095]);
    }
    return [...pts, [0.095, 0]];
  };
  const front = hole();
  k.face("right", front.map(([a, z]): P3 => [a, V, z]));
  // The far opening, moved to where it shows on the near face, cut to the near one.
  const lift = (2 * T * 53) / 112;
  let through = hole().map(([a, z]): Pt => [a + T, z + lift]);
  front.forEach((p, i) => {
    const q = front[(i + 1) % front.length];
    // Clockwise with z upwards, so the inside is on the right.
    const n: Pt = [q[1] - p[1], p[0] - q[0]];
    if (through.length) through = clip(through, n, n[0] * p[0] + n[1] * p[1]);
  });
  // Below the far sill there is only ground.
  const ground: Pt[] = [[-0.095, 0], [0.095, 0], [0.095, lift], [-0.095 + T, lift]];
  k.face("lawn", ground.map(([a, z]): P3 => [a, V, z]));
  if (through.length > 2) k.face("lawn", through.map(([a, z]): P3 => [a, V, z]));
  k.stroke("bands", [[-W, V, 0.385], [W, V, 0.385], [W, V - T, 0.385]]);
  k.face("frieze", [[-0.12, V, 0.47], [0.12, V, 0.47], [0.12, V, 0.41], [-0.12, V, 0.41]]);
  for (const u of [-0.225, -0.15, 0.15, 0.225]) {
    k.drum(u, V + 0.01, 0.021, 0, H + 0.02);
    const [x, y] = k.at(u, V + 0.01, H + 0.02);
    k.ellipse("fruit", [x, y - 3], 2.6);
  }
  for (const u of k.block.project ? [0.26] : [-0.26, 0.26]) palm(u, 0.27);
}

/** A brick castle on the Diagonal: gables along the front, a needle on each corner. */
function punxes(k: Kit, centreOf: Pt) {
  const shape = k.block.shape.map(([u, v]): Pt => [u - centreOf[0], v - centreOf[1]]);
  const H = 0.24;
  const edges = shape.map((p, i) => [p, shape[(i + 1) % shape.length]] as [Pt, Pt]);
  // One tower a corner, skipping corners that are almost the same.
  const corners: Pt[] = [];
  for (const p of shape) if (corners.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.2)) corners.push(p);
  const tower = ([u, v]: Pt) => {
    k.drum(u * 0.93, v * 0.93, 0.05, 0, H + 0.07);
    const [x, y] = k.at(u * 0.93, v * 0.93, H * 0.8);
    k.add("windows", `M${r(x - 3)} ${r(y)}v6M${r(x + 2)} ${r(y + 0.5)}v6`);
    k.cone("tip", u * 0.93, v * 0.93, 0.062, H + 0.07, H + 0.27);
  };
  // In front of the walls if it stands at either end of a wall we can see.
  const facing = (c: Pt) => edges.some(([p, q]) => (p === c || q === c) && q[1] - p[1] + p[0] - q[0] > 0.001);
  corners.filter((p) => !facing(p)).sort((a, b) => a[0] + a[1] - b[0] - b[1]).forEach(tower);
  for (const [p, q] of edges) {
    const n: Pt = [q[1] - p[1], p[0] - q[0]];
    if (n[0] + n[1] <= 0.001) continue;
    const length = Math.hypot(...n);
    const lean = (n[0] - n[1]) / length;
    const on = (t: number, z: number): P3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, z];
    const c = lean < -0.5 ? "left" : lean > 0.5 ? "right" : "front";
    k.face(c, [on(0, 0), on(0, H), on(1, H), on(1, 0)]);
    const count = Math.floor(length / 0.075);
    for (let i = 1; i < count; i++) for (const z of [0.03, 0.1, 0.17]) k.stroke("windows", [on(i / count, z), on(i / count, z + 0.04)]);
  }
  k.face("roof", shape.map(([u, v]): P3 => [u, v, H]));
  for (const [p, q] of edges) {
    const n: Pt = [q[1] - p[1], p[0] - q[0]];
    const length = Math.hypot(...n);
    if (n[0] + n[1] <= 0.001 || length < 0.3) continue;
    const on = (t: number, z: number): P3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, z];
    for (const t of length > 0.5 ? [0.33, 0.66] : [0.5]) {
      const w = 0.095 / length;
      k.face(n[0] > n[1] ? "right" : "left", [on(t - w, H), on(t, H + 0.09), on(t + w, H)]);
    }
  }
  corners.filter(facing).sort((a, b) => a[0] + a[1] - b[0] - b[1]).forEach(tower);
}

/** The flea market: stalls in the open under a roof folded like paper. */
function encants(k: Kit) {
  k.plaza();
  for (const u of [-0.22, 0.02, 0.22]) for (const v of [-0.18, 0.06, 0.27]) k.box(u - 0.075, u + 0.075, v - 0.06, v + 0.06, 0, 0.07, (u + v) * 100 % 2 > 0 ? "roof" : "pane");
  const us = [-0.38, -0.12, 0.14, 0.38];
  const vs = [-0.36, -0.02, 0.36];
  const z = [
    [0.36, 0.5, 0.38],
    [0.5, 0.36, 0.56],
    [0.35, 0.47, 0.36],
    [0.45, 0.33, 0.47],
  ];
  const point = (i: number, j: number): P3 => [us[i], vs[j], z[i][j]];
  for (const [i, j] of [[1, 0], [3, 0], [0, 1], [2, 1], [0, 2], [1, 2], [3, 1], [2, 2], [3, 2]]) k.stroke("strut", [[us[i] * 0.92, vs[j] * 0.92, 0], [us[i] * 0.92, vs[j] * 0.92, z[i][j]]]);
  const folds = ["roof", "right", "front", "roof", "front", "right"];
  const cells = [[0, 0], [1, 0], [0, 1], [2, 0], [1, 1], [2, 1]];
  cells.forEach(([i, j], n) => {
    const [a, b, c, d] = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)];
    const flip = (i + j) % 2;
    k.face(folds[n], flip ? [a, b, c] : [a, b, d]);
    k.face(folds[(n + 2) % 6] === folds[n] ? "left" : folds[(n + 2) % 6], flip ? [a, c, d] : [b, c, d]);
  });
}

/** The three chimneys by the Besòs: a fat drum, a shoulder and a thin stack each. */
function xemeneies(k: Kit) {
  k.plaza();
  const hall: Pt[] = [[-0.3, 0.16], [-0.16, 0.3], [0.3, -0.16], [0.16, -0.3]];
  k.face("front", [[...hall[1], 0], [...hall[2], 0], [...hall[2], 0.1], [...hall[1], 0.1]]);
  k.face("roof", hall.map((p): P3 => [...p, 0.1]));
  const stack = (d: number) => {
    const [x, y] = k.at(-d, d, 0.1);
    k.drum(-d, d, 0.082, 0.1, 0.36);
    // The shoulder and the stack are one tapering shape.
    const top = y - 0.72 * 112;
    const neck = y - 0.34 * 112;
    k.add("left", `M${r(x - 11.6)} ${r(y - 29)}Q${r(x - 5)} ${r(neck)} ${r(x - 4)} ${r(neck - 5)}L${r(x - 2.6)} ${r(top)}h5.200L${r(x + 4)} ${r(neck - 5)}Q${r(x + 5)} ${r(neck)} ${r(x + 11.6)} ${r(y - 29)}A11.600 6.200 0 0 1 ${r(x - 11.6)} ${r(y - 29)}Z`);
    k.add("windows", `M${r(x - 5)} ${r(y - 18)}v7M${r(x)} ${r(y - 17)}v7M${r(x + 5)} ${r(y - 18)}v7`);
    k.add("bands", `M${r(x - 2.9)} ${r(top + 7)}h5.800M${r(x - 3.3)} ${r(top + 14)}h6.600`);
  };
  stack(0.19);
  k.group("replica", () => stack(0));
  stack(-0.19);
}

/** The old water tank: brick arches all round, and a lake for a roof. */
function diposit(k: Kit) {
  const [E, H] = [0.3, 0.36];
  k.plaza();
  k.box(-E, E, -E, E, 0, H);
  for (let i = 0; i < 5; i++) {
    const mid = -E + (E * 2 * (i + 0.5)) / 5;
    k.add("portal", arch(k.onLeft(E), mid, 0.04, 0, 0.27));
    k.add("portal", arch(k.onRight(E), mid, 0.04, 0, 0.27));
  }
  k.stroke("bands", [[-E, E, 0.31], [E, E, 0.31], [E, -E, 0.31]]);
  const rim = 0.235;
  k.face("pane", [[-rim, -rim, H], [rim, -rim, H], [rim, rim, H], [-rim, rim, H]]);
  for (const d of [-0.1, 0.04]) k.stroke("current", [[d - 0.06, d + 0.1, H], [d + 0.06, d + 0.02, H], [d + 0.12, d - 0.1, H]]);
}

/** Montjuïc's fountain: three basins. The water is drawn by Signs.astro. */
function font(k: Kit) {
  k.plaza();
  k.drum(0, 0, 0.32, 0, 0.05);
  k.disc("pane", 0, 0, 0.05, 0.285);
  k.drum(0, 0, 0.19, 0.05, 0.11);
  k.disc("pane", 0, 0, 0.11, 0.16);
  k.drum(0, 0, 0.09, 0.11, 0.18);
  k.disc("pane", 0, 0, 0.18, 0.065);
}

/** Montjuïc's leaning needle and the tower on Collserola, held by cables. */
function antennas(k: Kit) {
  k.plaza();
  {
    const [x, y] = k.at(0.15, -0.15);
    k.add("cable", `M${r(x)} ${r(y - 34)}L${r(x - 17)} ${r(y - 2)}M${r(x)} ${r(y - 34)}L${r(x + 17)} ${r(y - 2)}M${r(x)} ${r(y - 34)}L${r(x)} ${r(y + 12)}`);
    k.add("left", `M${r(x - 1.8)} ${r(y)}v-60l1 -34h1.600l1 34v60z`);
    k.add("roof", `M${r(x - 6)} ${r(y - 34)}v-29q6 -4 12 0v29q-6 4 -12 0z`);
    k.add("windows", `M${r(x - 6)} ${r(y - 57)}h12M${r(x - 6)} ${r(y - 51)}h12M${r(x - 6)} ${r(y - 45)}h12M${r(x - 6)} ${r(y - 39)}h12`);
  }
  const [x, y] = k.at(-0.13, 0.13);
  k.ellipse("roof", [x, y], 13, 6.5);
  // The stem leans back, the ring opens to the right and holds the needle.
  k.add("left", `M${r(x - 7)} ${r(y + 1)}Q${r(x + 1)} ${r(y - 12)} ${r(x - 7)} ${r(y - 44)}l5 -2Q${r(x + 7)} ${r(y - 14)} ${r(x + 8)} ${r(y + 1)}Z`);
  k.add("roof", `M${r(x + 1.4)} ${r(y - 30)}l-1.200 -56l-1.200 56z`);
  for (const c of ["ring edge", "ring"]) k.add(c, `M${r(x + 10)} ${r(y - 53)}A12.500 7.500 0 1 0 ${r(x + 11)} ${r(y - 44)}`);
}

/** Columbus on his column. The bird is drawn by Signs.astro. */
function colom(k: Kit) {
  k.plaza();
  k.drum(0, 0, 0.21, 0, 0.05);
  k.drum(0, 0, 0.14, 0.05, 0.13);
  k.drum(0, 0, 0.075, 0.13, 0.22);
  const [x, y] = k.at(0, 0, 0.22);
  k.add("left", `M${r(x - 3.6)} ${r(y)}l1 -34h5.200l1 34z`);
  k.add("roof", `M${r(x - 6)} ${r(y - 38)}h12l-2.600 5h-6.800z`);
  k.ellipse("roof", [x, y - 41], 3.2);
  k.add("statue", `M${r(x - 2)} ${r(y - 43)}l.5 -9q1.500 -2 3 0l9 -2.500l.5 1.800l-8.500 3.200l.5 6.500z`);
  k.ellipse("statue", [x, y - 55], 2);
}

/** The old arcade under a roof that ripples, tiled like a fruit stall. */
function santaCaterina(k: Kit) {
  k.plaza();
  const [E, WALL] = [0.33, 0.13];
  k.box(-E, E, -E, E, 0, WALL);
  for (let a = -0.26; a < 0.3; a += 0.13) {
    k.add("pane", arch(k.onLeft(E), a, 0.038, 0, 0.1));
    k.add("pane", arch(k.onRight(E), a, 0.038, 0, 0.1));
  }
  const O = 0.385;
  const height = (v: number) => 0.17 + 0.085 * Math.abs(Math.sin(((v + O) / (2 * O)) * Math.PI * 3)) + 0.02 * Math.sin(v * 9);
  const steps = 36;
  const vs = Array.from({ length: steps + 1 }, (_, i) => -O + (i * 2 * O) / steps);
  for (let i = 0; i < steps; i++) {
    const [a, b] = [vs[i], vs[i + 1]];
    const falling = height(b) < height(a);
    k.face(falling ? "ripple" : "ripple dark", [[-O, a, height(a)], [O, a, height(a)], [O, b, height(b)], [-O, b, height(b)]]);
    // Tiles, scattered by a fixed rule so the server and the page agree.
    for (let t = 0; t < 9; t++) {
      if ((i * 5 + t * 7 + i * t) % 6 > 1) continue;
      const u = -O + 0.03 + t * 0.082;
      k.face((i + t) % 2 ? "tile" : "tile dark", [[u, a, height(a)], [u + 0.06, a, height(a)], [u + 0.06, b, height(b)], [u, b, height(b)]]);
    }
  }
  k.face("portal", [...vs.map((v): P3 => [O, v, height(v)]), ...[...vs].reverse().map((v): P3 => [O, v, height(v) - 0.025])]);
  k.stroke("bands", [[-O, O, height(O)], [O, O, height(O)]]);
  k.stroke("bands", [[O, -O, height(-O)], [-O, -O, height(-O)], ...vs.map((v): P3 => [-O, v, height(v)])]);
}

/** The two gatehouses, with roofs like icing and the tall chequered spire. */
function guell(k: Kit) {
  k.plaza();
  const house = (u: number, v: number, w: number, h: number) => {
    const [x, y] = k.at(u, v);
    k.add("left", `M${r(x - w)} ${r(y - h)}V${r(y)}Q${r(x)} ${r(y + w * 0.75)} ${r(x + w)} ${r(y)}V${r(y - h)}Z`);
    k.add("shade", `M${r(x + w * 0.2)} ${r(y - h)}V${r(y + w * 0.36)}Q${r(x + w * 0.7)} ${r(y + w * 0.25)} ${r(x + w)} ${r(y)}V${r(y - h)}Z`);
    k.add("pane", `M${r(x - w * 0.55)} ${r(y - h * 0.35)}v-6h5v6zM${r(x + w * 0.3)} ${r(y - h * 0.3)}v-6h5v6z`);
    k.add("roof", `M${r(x - w - 4)} ${r(y - h + 2)}Q${r(x - w * 0.8)} ${r(y - h - 9)} ${r(x - w * 0.4)} ${r(y - h - 8)}Q${r(x - w * 0.2)} ${r(y - h - 18)} ${r(x + w * 0.2)} ${r(y - h - 13)}Q${r(x + w * 0.6)} ${r(y - h - 13)} ${r(x + w + 4)} ${r(y - h + 2)}Q${r(x)} ${r(y - h + w * 0.8)} ${r(x - w - 4)} ${r(y - h + 2)}Z`);
    k.add("bands", `M${r(x - w * 0.8)} ${r(y - h - 1)}Q${r(x)} ${r(y - h + 6)} ${r(x + w * 0.8)} ${r(y - h - 1)}`);
  };
  const [x, y] = k.at(-0.16, 0.06);
  k.add("spire", `M${r(x - 6)} ${r(y)}L${r(x - 3.5)} ${r(y - 66)}Q${r(x)} ${r(y - 74)} ${r(x + 3.5)} ${r(y - 66)}L${r(x + 6)} ${r(y)}Z`);
  for (let row = 0; row < 7; row++) {
    const t = row / 7;
    const w = 5 - t * 2;
    k.add("tip", `M${r(x + (row % 2 ? -w : 0))} ${r(y - 26 - row * 5.6)}h${r(w)}v-5.600h${r(-w)}z`);
  }
  k.add("cross", `M${r(x - 1.2)} ${r(y - 70)}v-5h-4v-2.600h4v-5h2.400v5h4v2.600h-4v5z`);
  house(-0.1, 0.16, 18, 13);
  house(0.17, -0.13, 21, 17);
  for (const [u, v] of [[0.26, 0.2], [0.14, 0.28], [-0.27, -0.2]]) {
    const [a, b] = k.at(u, v);
    k.add("trunk", `M${r(a)} ${r(b)}v-7`);
    k.ellipse("tree", [a, b - 11], 5.5);
  }
}

/** The church on the hill over the city, and the big wheel beside it. */
function tibidabo(k: Kit) {
  // A hill in contour lines, with pines on it.
  const [cx, cy] = k.at(0, 0);
  const slope = (w: number, h: number, up: number) =>
    k.add("lawn", `M${r(cx - w)} ${r(cy - up)}Q${r(cx - w * 0.8)} ${r(cy + h * 0.7 - up)} ${r(cx - w * 0.2)} ${r(cy + h - up)}Q${r(cx + w * 0.7)} ${r(cy + h * 0.95 - up)} ${r(cx + w)} ${r(cy + h * 0.1 - up)}Q${r(cx + w * 0.75)} ${r(cy - h * 0.85 - up)} ${r(cx + w * 0.1)} ${r(cy - h - up)}Q${r(cx - w * 0.75)} ${r(cy - h * 0.9 - up)} ${r(cx - w)} ${r(cy - up)}Z`);
  slope(52, 29, 0);
  slope(46, 25, 6);
  slope(40, 21, 13);
  for (const [dx, dy, z] of [[-44, 4, 6], [-34, 17, 4], [-19, 22, 2], [-4, 25, 1], [14, 24, 1], [30, 17, 3], [43, 6, 5], [-37, 7, 13], [34, 5, 13]]) {
    k.add("trunk", `M${r(cx + dx)} ${r(cy + dy - z)}v-5`);
    k.ellipse("tree", [cx + dx, cy + dy - z - 8], 4);
  }
  const top = 0.18;
  k.box(-0.2, 0.06, -0.12, 0.14, top, top + 0.17);
  k.add("portal", arch(k.onLeft(0.14), -0.07, 0.06, top, top + 0.14));
  k.add("pane", arch(k.onRight(0.06), 0.01, 0.045, top + 0.02, top + 0.13));
  k.box(-0.15, 0.01, -0.07, 0.09, top + 0.17, top + 0.3);
  const spike = (u: number, v: number, z: number, w: number, h: number) => {
    const [x, y] = k.at(u, v, z);
    k.add("spire", `M${r(x - w)} ${r(y)}l${r(w * 0.3)} ${r(-h * 0.6)}L${r(x)} ${r(y - h)}L${r(x + w * 0.7)} ${r(y - h * 0.6)}L${r(x + w)} ${r(y)}Z`);
    k.add("slits", `M${r(x)} ${r(y - h * 0.3)}v${r(-h * 0.2)}`);
  };
  spike(-0.15, -0.07, top + 0.3, 3.6, 24);
  spike(-0.07, 0.01, top + 0.3, 6.5, 40);
  spike(0.01, -0.07, top + 0.3, 3.6, 24);
  spike(-0.15, 0.09, top + 0.3, 3.6, 24);
  spike(0.01, 0.09, top + 0.3, 3.6, 24);
  const [x, y] = k.at(-0.07, 0.01, top + 0.3);
  // Christ with open arms.
  k.add("statue", `M${r(x - 1.3)} ${r(y - 39)}v-6h-4.500v-2h4.500q1.300 -4.500 2.600 0h4.500v2h-4.500v6z`);
}

/** A sail of glass by the sea. */
function vela(k: Kit) {
  k.plaza();
  const [B, F, TOP] = [-0.03, 0.1, 0.86];
  const edge = (z: number) => 0.18 - 0.4 * Math.sqrt(Math.max(0, 1 - (z / TOP) ** 2.4));
  const rows = Array.from({ length: 25 }, (_, i) => (i * TOP) / 24);
  k.box(-0.3, 0.3, -0.26, -0.06, 0, 0.13);
  k.face("right", [[0.18, B, 0], [0.18, F, 0], [0.18, F, TOP], [0.18, B, TOP - 0.03]]);
  k.face("shadow-side", [...rows.map((z): P3 => [edge(z), B, z]), ...[...rows].reverse().map((z): P3 => [edge(z), F, z])]);
  k.face("left", [...rows.map((z): P3 => [edge(z), F, z]), [0.18, F, 0]]);
  for (let z = 0.07; z < TOP - 0.05; z += 0.065) k.stroke("bands", [[edge(z), F, z], [0.18, F, z]]);
  for (const [u, z] of [[0, 0.1], [0.09, 0.23], [-0.1, 0.23], [0.03, 0.36], [0.12, 0.49], [-0.05, 0.49], [0.06, 0.62], [-0.14, 0.1]])
    k.face("pane", [[u, F, z], [u + 0.045, F, z], [u + 0.045, F, z + 0.035], [u, F, z + 0.035]]);
  k.box(0.02, 0.32, 0.16, 0.3, 0, 0.09);
}

/** Gehry's fish, woven in metal and held up on struts. */
function peix(k: Kit) {
  k.plaza();
  k.box(-0.3, 0.3, -0.12, 0.12, 0, 0.08);
  const [x, y] = k.at(0, 0, 0.08);
  const p = (d: string) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${r(x + Number(a))} ${r(y + Number(b))}`);
  k.add("strut", p("M-22 -6L-16 -20M-10 0L-16 -20M-10 0L0 -20M10 8L0 -20M10 8L16 -22M22 4L16 -22"));
  k.add("fish", p("M-42 -30Q-36 -56 -12 -50Q8 -46 22 -56Q30 -64 42 -74Q42 -48 32 -34Q14 -12 -12 -16Q-34 -17 -42 -30Z"));
  k.add("weave", p("M-34 -43Q-24 -30 -26 -18M-24 -50Q-12 -34 -12 -16M-10 -50Q4 -34 4 -17M6 -50Q18 -36 18 -24M20 -55Q30 -44 30 -32M-40 -34Q-10 -44 38 -62M-36 -24Q0 -28 40 -50M-26 -18Q-30 -34 -22 -50M-10 -16Q-16 -34 -8 -50M8 -18Q0 -34 8 -50M22 -26Q16 -40 22 -56"));
}

const DRAW: Record<string, (k: Kit, c: Pt) => void> = {
  "Dipòsit de les Aigües": diposit,
  "Font Màgica": font,
  Razzmatazz: razzmatazz,
  "La Monumental": monumental,
  "Mercat de Sant Antoni": santAntoni,
  "La Pedrera": pedrera,
  "Arc de Triomf": triomf,
  "Casa de les Punxes": punxes,
  "Els Encants": encants,
  "Tres Xemeneies": xemeneies,
  "Calatrava and Collserola towers": antennas,
  "Monument a Colom": colom,
  "Mercat de Santa Caterina": santaCaterina,
  "Park Güell": guell,
  Tibidabo: tibidabo,
  "Hotel Vela": vela,
  "Peix d'Or": peix,
};

export function landmark(block: Block): Part[] {
  const middle = centre(block.shape);
  const k = kit(block, middle);
  DRAW[block.icon!](k, middle);
  return k.parts;
}

/** The big wheel on the hill: where its hub is, in screen units. */
export const wheel = (block: Block): Pt => {
  const [u, v] = centre(block.shape);
  return project([u + 0.21, v], 0.18 + 0.16).map(r) as Pt;
};

/** The name on the club, and the people waiting under it at night. */
export function club(block: Block) {
  const [cu, cv] = centre(block.shape);
  const put = (u: number, v: number, z = 0) => project([cu + u, cv + v], z).map(r) as Pt;
  const lift = block.project ? 0.07 : 0;
  const step = 0.055;
  const [a, b] = [put(0, 0), put(-step, 0)];
  return {
    sign: put(CLUB.u0 + 0.05, CLUB.v, CLUB.sign + lift),
    width: (CLUB.u1 - CLUB.u0 - 0.1) * 100,
    queue: Array.from({ length: 8 }, (_, i) => put(-0.02 + i * step, CLUB.v + 0.11)),
    step: [r(b[0] - a[0]), r(b[1] - a[1])] as Pt,
  };
}
