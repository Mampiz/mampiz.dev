/**
 * The recognisable buildings, each reduced to the two or three things that make
 * it that building. Same projection, same light and same line as every block.
 */
import { arch, centre, clip, CUT, HALF, octagon, project, r } from "./city.ts";
import type { Block, Pt, Wall } from "./city.ts";

export type Part = { c: string; d: string };
type P3 = [number, number, number];

const kit = (block: Block, [cu, cv]: Pt) => {
  const parts: Part[] = [];
  const at = (u: number, v: number, z = 0) => project([cu + u, cv + v], z);
  const line = (pts: Pt[]) => pts.map(([x, y]) => `${r(x)} ${r(y)}`).join("L");
  const add = (c: string, d: string) => parts.push({ c, d });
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
  const plaza = () => face("lawn", octagon(0, 0, HALF, CUT).map(([u, v]): P3 => [u, v, 0]));
  return { parts, at, add, face, stroke, box, ellipse, disc, drum, cone, onLeft, onRight, plaza, block };
};
type Kit = ReturnType<typeof kit>;

/** A former factory: two ribbons of glass, the name between them, a dark ground floor. */
export const CLUB = { u0: -0.34, u1: 0.33, v: 0.29, sign: 0.206 };
function razzmatazz(k: Kit) {
  const { u0, u1, v } = CLUB;
  k.box(u0, u1, -0.28, v, 0, 0.37);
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
  for (const u of [-0.24, 0.24]) palm(u, -0.27);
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
  for (const u of [-0.26, 0.26]) palm(u, 0.27);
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
  for (const [i, j] of [[1, 0], [3, 0], [0, 1], [2, 1], [0, 2], [1, 2], [3, 1], [2, 2], [3, 2]]) k.stroke("mast", [[us[i] * 0.92, vs[j] * 0.92, 0], [us[i] * 0.92, vs[j] * 0.92, z[i][j]]]);
  const folds = ["roof", "right", "front", "roof", "front", "right"];
  const cells = [[0, 0], [1, 0], [0, 1], [2, 0], [1, 1], [2, 1]];
  cells.forEach(([i, j], n) => {
    const [a, b, c, d] = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)];
    const flip = (i + j) % 2;
    k.face(folds[n], flip ? [a, b, c] : [a, b, d]);
    k.face(folds[(n + 2) % 6] === folds[n] ? "left" : folds[(n + 2) % 6], flip ? [a, c, d] : [b, c, d]);
  });
}

const DRAW: Record<string, (k: Kit, c: Pt) => void> = {
  Razzmatazz: razzmatazz,
  "La Monumental": monumental,
  "Mercat de Sant Antoni": santAntoni,
  "La Pedrera": pedrera,
  "Arc de Triomf": triomf,
  "Casa de les Punxes": punxes,
  "Els Encants": encants,
};

export function landmark(block: Block): Part[] {
  const middle = centre(block.shape);
  const k = kit(block, middle);
  DRAW[block.icon!](k, middle);
  return k.parts;
}

/** The name on the club, and the people waiting under it at night. */
export function club(block: Block) {
  const [cu, cv] = centre(block.shape);
  const put = (u: number, v: number, z = 0) => project([cu + u, cv + v], z).map(r) as Pt;
  const step = 0.055;
  const [a, b] = [put(0, 0), put(-step, 0)];
  return {
    sign: put(CLUB.u0 + 0.05, CLUB.v, CLUB.sign),
    width: (CLUB.u1 - CLUB.u0 - 0.1) * 100,
    queue: Array.from({ length: 8 }, (_, i) => put(-0.02 + i * step, CLUB.v + 0.07)),
    step: [r(b[0] - a[0]), r(b[1] - a[1])] as Pt,
  };
}
