/**
 * Barcelona taxis for the city drawing: a small car drawn at any angle in the
 * same projection as the blocks, and a route through the grid. Used by the
 * server render, the page script and the 404 page.
 */
import { inFrame, project, type Pt } from "./city.ts";

type P3 = [number, number, number];
export type Part = { cls: string; d: string };

const [OX, OY] = project([0, 0]);
const r = (n: number) => Math.round(n * 10) / 10;

/** Car parts in paint order, centred on the ground point 0,0, heading at an angle in the (u, v) plane. */
export function taxi(angle: number, scale = 1.5): Part[] {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const at = ([x, y, z]: P3): Pt => {
    const [sx, sy] = project([(x * cos - y * sin) * scale, (x * sin + y * cos) * scale], z * scale);
    return [sx - OX, sy - OY];
  };
  const out: Part[] = [];
  const poly = (cls: string, pts: P3[]) =>
    out.push({ cls, d: "M" + pts.map(at).map(([x, y]) => `${r(x)} ${r(y)}`).join("L") + "Z" });
  /** Only faces turned to the viewer have this winding on screen. */
  const seen = (pts: P3[]) => {
    const s = pts.map(at);
    return s.reduce((sum, [x, y], i) => {
      const [a, b] = s[(i + 1) % s.length];
      return sum + x * b - a * y;
    }, 0) < -0.01;
  };
  /** A patch of a four cornered face: 0 to 1 along the bottom, 0 to 1 up. */
  const patch = (q: P3[], a0: number, a1: number, b0: number, b1: number): P3[] => {
    const mix = (p: P3, s: P3, t: number) => p.map((n, i) => n + (s[i] - n) * t) as P3;
    const on = (a: number, b: number) => mix(mix(q[0], q[1], a), mix(q[3], q[2], a), b);
    return [on(a0, b0), on(a1, b0), on(a1, b1), on(a0, b1)];
  };
  type Rect = [number, number, number, number];
  /** Sides and top of a box that may be narrower at the top. */
  const box = ([a0, a1, aw, az]: Rect, [b0, b1, bw, bz]: Rect) => ({
    front: [[a1, aw, az], [a1, -aw, az], [b1, -bw, bz], [b1, bw, bz]] as P3[],
    back: [[a0, -aw, az], [a0, aw, az], [b0, bw, bz], [b0, -bw, bz]] as P3[],
    near: [[a0, aw, az], [a1, aw, az], [b1, bw, bz], [b0, bw, bz]] as P3[],
    far: [[a1, -aw, az], [a0, -aw, az], [b0, -bw, bz], [b1, -bw, bz]] as P3[],
    top: [[b0, bw, bz], [b1, bw, bz], [b1, -bw, bz], [b0, -bw, bz]] as P3[],
  });

  poly("beam", [[0.15, 0.045, 0], [0.42, 0.1, 0], [0.42, -0.1, 0], [0.15, -0.045, 0]]);

  const body = box([-0.15, 0.15, 0.06, 0.018], [-0.146, 0.142, 0.056, 0.068]);
  const cabin = box([-0.1, 0.07, 0.054, 0.068], [-0.07, 0.03, 0.043, 0.115]);
  const sign = box([-0.03, -0.012, 0.024, 0.115], [-0.03, -0.012, 0.024, 0.131]);

  for (const [side, y] of [["near", 0.061], ["far", -0.061]] as const) {
    if (!seen(body[side])) continue;
    for (const x of [-0.092, 0.092])
      poly("tyre", Array.from({ length: 12 }, (_, i): P3 => [x + Math.cos((i * Math.PI) / 6) * 0.027, y, 0.026 + Math.sin((i * Math.PI) / 6) * 0.027]));
  }
  for (const side of ["back", "far", "near", "front", "top"] as const) if (seen(body[side])) poly("coach", body[side]);
  if (seen(body.near)) poly("door", patch(body.near, 0.24, 0.7, 0.12, 0.98));
  if (seen(body.far)) poly("door", patch(body.far, 0.3, 0.76, 0.12, 0.98));
  poly("door", [[-0.142, 0.046, 0.068], [-0.104, 0.046, 0.068], [-0.104, -0.046, 0.068], [-0.142, -0.046, 0.068]]);
  if (seen(body.front)) for (const a of [0.06, 0.72]) poly("head", patch(body.front, a, a + 0.22, 0.5, 0.82));
  if (seen(body.back)) {
    poly("door", patch(body.back, 0.24, 0.76, 0.35, 0.95));
    for (const a of [0.04, 0.8]) poly("tail", patch(body.back, a, a + 0.16, 0.5, 0.85));
  }
  for (const side of ["back", "far", "near", "front"] as const) {
    if (!seen(cabin[side])) continue;
    poly("coach", cabin[side]);
    if (side === "front" || side === "back") poly("glass", patch(cabin[side], 0.1, 0.9, 0.12, 0.88));
    else for (const a of [0.1, 0.54]) poly("glass", patch(cabin[side], a, a + 0.36, 0.14, 0.88));
  }
  if (seen(cabin.top)) poly("coach", cabin.top);
  for (const side of ["back", "far", "near", "front", "top"] as const) if (seen(sign[side])) poly("sign", sign[side]);
  return out;
}

/** Streets run between blocks. The lane keeps to the side the buildings do not hide. */
const LANE = 0.45;
const key = (a: number, b: number) => `${a},${b}`;
const STEPS: Pt[] = [[1, 0], [0, 1], [-1, 0], [0, -1]];

/** Crossings a taxi can use: on the drawing, and never a dead end. */
export const crossings = (() => {
  const open = new Map<string, Pt>();
  for (let u = -14; u <= 14; u++)
    for (let v = -14; v <= 14; v++) {
      const [x, y] = project([u + LANE, v + LANE]);
      if (inFrame([x, y - 50]) && inFrame([x - 60, y - 30]) && x > 40 && x < 2560) open.set(key(u, v), [u, v]);
    }
  for (let changed = true; changed; ) {
    changed = false;
    for (const [k, [u, v]] of open)
      if (STEPS.filter(([a, b]) => open.has(key(u + a, v + b))).length < 2) changed = open.delete(k);
  }
  return open;
})();

/**
 * The street with the barrier. One taxi goes round and round the block beside
 * it, and the rest keep away, so nobody queues behind a taxi that is refused.
 */
export const GATE: Pt = [1.95, 3.385];
const ROUND: Pt[] = [[1, 4], [1, 3], [2, 3], [2, 4]];
const guarded = (a: Pt, b: Pt) => [key(...a), key(...b)].sort().join(" ") === "1,3 2,3";

const point = ([u, v]: Pt): Pt => [u + LANE, v + LANE];
export type Pose = { at: Pt; angle: number };
const RADIUS = 0.17;

/** One taxi driving for ever: straight on or a turn at each crossing, never back. */
export class Drive {
  private from: Pt;
  private to: Pt;
  private next: Pt;
  private before: Pt | null = null;
  private along = 0;
  private random: () => number;

  private round: boolean;

  constructor(from: Pt, to: Pt, round = false, random: () => number = Math.random) {
    this.round = round;
    this.from = from;
    this.to = to;
    this.random = random;
    this.next = this.choose();
  }

  private choose(): Pt {
    const [a, b] = this.to;
    if (this.round) {
      const i = ROUND.findIndex(([u, v]) => u === a && v === b);
      const [one, other] = [ROUND[(i + 1) % 4], ROUND[(i + 3) % 4]];
      return key(...one) === key(...this.from) ? other : one;
    }
    const ahead: Pt = [a - this.from[0], b - this.from[1]];
    const ways = STEPS.filter(([x, y]) => !(x === -ahead[0] && y === -ahead[1]) && crossings.has(key(a + x, b + y)) && !guarded(this.to, [a + x, b + y]));
    const straight = ways.find(([x, y]) => x === ahead[0] && y === ahead[1]);
    const [x, y] = straight && this.random() < 0.55 ? straight : ways[Math.floor(this.random() * ways.length)];
    return [a + x, b + y];
  }

  /** The crossing ahead, so two taxis do not share it. */
  get crossing(): string {
    return key(...this.to);
  }
  get entering(): boolean {
    return this.along > 1 - RADIUS * 2.2;
  }

  /** Still on the crossing behind. */
  get leaving(): boolean {
    return this.along < RADIUS * 1.5;
  }

  /** Go back the way it came. */
  turnBack(): void {
    [this.from, this.to] = [this.to, this.from];
    this.along = 1 - this.along;
    this.before = null;
    this.next = this.choose();
  }

  move(distance: number): void {
    this.along += distance;
    if (this.along < 1) return;
    this.along -= 1;
    this.before = point(this.from);
    this.from = this.to;
    this.to = this.next;
    this.next = this.choose();
  }

  /** Position now, with the corners rounded. */
  get pose(): Pose {
    const a = point(this.from);
    const b = point(this.to);
    const c = point(this.next);
    const corner = (p: Pt, q: Pt, s: Pt, t: number): Pose => {
      const start: Pt = [q[0] - (q[0] - p[0]) * RADIUS, q[1] - (q[1] - p[1]) * RADIUS];
      const end: Pt = [q[0] + (s[0] - q[0]) * RADIUS, q[1] + (s[1] - q[1]) * RADIUS];
      const w = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
      const at: Pt = [w[0] * start[0] + w[1] * q[0] + w[2] * end[0], w[0] * start[1] + w[1] * q[1] + w[2] * end[1]];
      const du = (1 - t) * (q[0] - start[0]) + t * (end[0] - q[0]);
      const dv = (1 - t) * (q[1] - start[1]) + t * (end[1] - q[1]);
      return { at, angle: Math.atan2(dv, du) };
    };
    if (this.along > 1 - RADIUS) return corner(a, b, c, (this.along - 1 + RADIUS) / (2 * RADIUS));
    if (this.along < RADIUS && this.before) return corner(this.before, a, b, 0.5 + this.along / (2 * RADIUS));
    return { at: [a[0] + (b[0] - a[0]) * this.along, a[1] + (b[1] - a[1]) * this.along], angle: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  }
}

/** Where the taxis start. Some are free, and show it with a green light. */
const STARTS: { from: Pt; to: Pt; free: boolean; round?: boolean }[] = [
  { from: [1, -1], to: [2, -1], free: true },
  { from: [1, 4], to: [1, 3], free: false, round: true },
  { from: [4, -2], to: [4, -3], free: true },
  { from: [-1, 6], to: [0, 6], free: true },
  { from: [5, 1], to: [5, 0], free: false },
];
export const fleet = STARTS.filter((s) => crossings.has(key(...s.from)) && crossings.has(key(...s.to)));

/** Screen offset and paint depth for a point on the ground. */
export const place = ([u, v]: Pt) => {
  const [x, y] = project([u, v]);
  return { x: r(x), y: r(y), depth: u + v };
};
