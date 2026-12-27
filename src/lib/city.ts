/**
 * A drawing of Barcelona's Eixample, computed rather than traced: Cerdà's grid
 * of chamfered blocks with a courtyard in each, cut by the Diagonal, with the
 * Sagrada Família on its own block. Shared by the server render and the page
 * script, which redraws a block while it is being knocked down or rebuilt.
 */
export type Pt = [number, number];
export type Block = { id: number; shape: Pt[]; courtyard: boolean; height: number; depth: number; project?: string };

/** Screen size of one street-to-street step, and the drawing's origin. */
const A = 100;
const B = 53;
const Z = 112;
/** Wide on purpose: the page centres it and crops the sides. */
export const VIEW = { w: 2600, h: 940 };
const ORIGIN: Pt = [1570, 520];

export const project = ([u, v]: Pt, z = 0): Pt => [
  ORIGIN[0] + (u - v) * A,
  ORIGIN[1] + (u + v) * B - z * Z,
];

const r = (n: number) => Math.round(n * 10) / 10;
const path = (pts: Pt[], z = 0) =>
  "M" + pts.map((p) => project(p, z)).map(([x, y]) => `${r(x)} ${r(y)}`).join("L") + "Z";

/** Keep the part of a convex polygon where n·p >= d. */
function clip(poly: Pt[], n: Pt, d: number): Pt[] {
  const side = (p: Pt) => p[0] * n[0] + p[1] * n[1] - d;
  const out: Pt[] = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    const a = side(p);
    const b = side(q);
    if (a >= 0) out.push(p);
    if (a >= 0 !== b >= 0) {
      const t = a / (a - b);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  });
  return out;
}

const area = (p: Pt[]) =>
  Math.abs(p.reduce((s, [x, y], i) => {
    const [a, b] = p[(i + 1) % p.length];
    return s + x * b - a * y;
  }, 0)) / 2;

const centre = (p: Pt[]): Pt => [
  p.reduce((s, q) => s + q[0], 0) / p.length,
  p.reduce((s, q) => s + q[1], 0) / p.length,
];

/** A square with its corners cut, clockwise in (u, v). */
function octagon(cu: number, cv: number, half: number, cut: number): Pt[] {
  const h = half;
  const c = half - cut;
  return [
    [cu - c, cv - h], [cu + c, cv - h], [cu + h, cv - c], [cu + h, cv + c],
    [cu + c, cv + h], [cu - c, cv + h], [cu - h, cv + c], [cu - h, cv - c],
  ];
}

const HALF = 0.4;
const CUT = 0.115;
const YARD = 0.22;

/** The Diagonal: a strip at an angle to the grid. */
const SLOPE = Math.atan(0.42);
const DN: Pt = [-Math.sin(SLOPE), Math.cos(SLOPE)];
const DOFF = 1.3;
const DW = 0.17;

export const SAGRADA: Pt = [0, 0];
const PARKS: Pt[] = [[1, 0], [-1, 0]];

/** Which block belongs to which project, in grid coordinates. */
export const SITES: Record<string, Pt> = {
  "webapp-operator": [0, 3],
  "idp-backstage": [0, -2],
  "provenance-gate": [2, 3],
  "llm-gateway": [3, 1],
  birdvision: [-2, -3],
};

const same = (a: Pt, b: Pt) => a[0] === b[0] && a[1] === b[1];

/** The drawing leaves the headline and the menu clear. */
function inFrame([x, y]: Pt): boolean {
  if (x < -100 || x > VIEW.w + 100 || y < 170 || y > VIEW.h + 60) return false;
  return !(x < 1420 && y < 690 - Math.max(0, x - 1120) * 0.35);
}

function build(): Block[] {
  const blocks: Block[] = [];
  const add = (shape: Pt[], courtyard: boolean, height: number, name?: string) => {
    const [u, v] = centre(shape);
    blocks.push({ id: 0, shape, courtyard, height, depth: u + v, project: name });
  };
  for (let u = -14; u <= 14; u++) {
    for (let v = -14; v <= 14; v++) {
      const cell: Pt = [u, v];
      if (!inFrame(project(cell)) || same(cell, SAGRADA) || PARKS.some((p) => same(p, cell))) continue;
      const name = Object.keys(SITES).find((k) => same(SITES[k], cell));
      // Small, repeatable differences in height keep the roofs from looking printed.
      const height = 0.135 + (((u * 7 + v * 13) % 5) + 5) % 5 * 0.014;
      const full = octagon(u, v, HALF, CUT);
      const over = clip(full, DN, DOFF + DW);
      const under = clip(full, [-DN[0], -DN[1]], -(DOFF - DW));
      const whole = area(full);
      if (area(over) > whole * 0.999 || area(under) > whole * 0.999) add(full, true, height, name);
      else for (const part of [over, under]) if (part.length > 2 && area(part) > 0.07) add(part, false, height);
    }
  }
  blocks.sort((a, b) => a.depth - b.depth);
  blocks.forEach((b, i) => (b.id = i));
  return blocks;
}

export const blocks = build();

export type BlockPaths = { walls: string; roof: string; yard: string; garden: string };

/** Paths for a block standing at a fraction of its full height. */
export function blockPaths(block: Block, grown = 1): BlockPaths {
  const h = Math.max(0.001, block.height * grown);
  const { shape } = block;
  let walls = "";
  shape.forEach((p, i) => {
    const q = shape[(i + 1) % shape.length];
    // Outward normal of a clockwise edge; only faces turned to us are drawn.
    if (q[1] - p[1] - (q[0] - p[0]) <= 0.001) return;
    const pts = [project(p, h), project(q, h), project(q), project(p)];
    walls += "M" + pts.map(([x, y]) => `${r(x)} ${r(y)}`).join("L") + "Z";
  });
  let yard = "";
  let garden = "";
  if (block.courtyard) {
    const [u, v] = centre(shape);
    const hole = octagon(u, v, YARD, 0.035);
    yard = path(hole, h);
    // The courtyard floor sits h lower, which on screen is a shift along u+v.
    const shift = (h * Z) / (2 * B);
    let floor = hole.map(([a, b]): Pt => [a + shift, b + shift]);
    hole.forEach((p, i) => {
      const q = hole[(i + 1) % hole.length];
      const n: Pt = [-(q[1] - p[1]), q[0] - p[0]];
      floor = clip(floor, n, n[0] * p[0] + n[1] * p[1]);
    });
    if (floor.length > 2) garden = path(floor, h);
  }
  return { walls, roof: path(shape, h), yard, garden };
}

export const parks = PARKS.map(([u, v]) => ({
  lawn: path(octagon(u, v, HALF, CUT)),
  trees: [[-0.24, -0.2], [0.05, -0.27], [0.26, -0.05], [-0.28, 0.1], [0.2, 0.22], [-0.05, 0.26]].map(([a, b]) => {
    const [x, y] = project([u + a, v + b]);
    return { x: r(x), y: r(y) };
  }),
}));

/** Footprint of a site, and the point its label pole stands on. */
export const siteTop = (name: string): Pt => project([SITES[name][0] - 0.31, SITES[name][1] - 0.31], 0.16);

export type Spire = { body: string; rings: string[]; x: number; top: number; cross?: boolean };

/** Towers by position on the footprint, half width and height. Tallest is Jesus Christ. */
const TOWERS: [number, number, number, number, boolean?][] = [
  [0.02, -0.36, 9, 1.55], [-0.12, -0.36, 8, 1.4], [0.13, -0.36, 9, 1.5], [0.25, -0.36, 8, 1.35],
  [-0.3, 0, 17, 2.12],
  [-0.13, -0.13, 13, 2.1], [0.13, -0.13, 13, 2.1],
  [0, 0, 21, 2.72, true],
  [-0.13, 0.13, 13, 2.1], [0.13, 0.13, 13, 2.1],
  [-0.12, 0.36, 9, 1.5], [0.01, 0.36, 9, 1.65], [0.14, 0.36, 9, 1.65], [0.26, 0.36, 8, 1.5],
];

export const nave = (() => {
  const box: Pt[] = [[-0.32, -0.3], [0.4, -0.3], [0.4, 0.3], [-0.32, 0.3]];
  return blockPaths({ id: -1, shape: box, courtyard: false, height: 0.55, depth: 0 });
})();
export const plinth = path(octagon(0, 0, HALF, CUT));

export const spires: Spire[] = TOWERS.map((t) => t)
  .sort((a, b) => a[0] + a[1] - b[0] - b[1])
  .map(([u, v, w, h, cross]) => {
    const [x, y] = project([u, v]);
    const H = h * Z;
    const half = (t: number) => w * Math.sqrt(1 - t) * (1 - 0.15 * t);
    const left: string[] = [];
    const right: string[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      left.push(`${r(x - half(t))} ${r(y - H * t)}`);
      right.unshift(`${r(x + half(t))} ${r(y - H * t)}`);
    }
    const rings: string[] = [];
    for (let t = 0.3; t < 0.92; t += 0.09) {
      const k = half(t);
      rings.push(`M${r(x - k)} ${r(y - H * t)}q${r(k)} ${r(k * 0.5)} ${r(k * 2)} 0`);
    }
    return { body: `M${left.join("L")}L${right.join("L")}Z`, rings, x: r(x), top: r(y - H), cross };
  });

/** One block on its own, for the replicas in the operator demo. */
export const single = blockPaths({ id: -1, shape: octagon(0, 0, HALF, CUT), courtyard: true, height: 0.2, depth: 0 });
export const SINGLE_BOX = `${ORIGIN[0] - 72} ${ORIGIN[1] - 68} 144 116`;
