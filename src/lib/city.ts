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

const HALF = 0.365;
const CUT = 0.11;
const YARD = 0.2;

/** The Diagonal: a strip at an angle to the grid. */
const SLOPE = Math.atan(0.42);
const DN: Pt = [-Math.sin(SLOPE), Math.cos(SLOPE)];
const DOFF = 1.3;
const DW = 0.17;

export const SAGRADA: Pt = [0, 0];
const PARKS: Pt[] = [[1, 0], [-1, 0]];
const GLORIES: Pt = [4, 3];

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
export function inFrame([x, y]: Pt): boolean {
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
      if (!inFrame(project(cell)) || same(cell, SAGRADA) || [...PARKS, GLORIES].some((p) => same(p, cell))) continue;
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

export type BlockPaths = Record<(typeof PARTS)[number], string>;
/** Paint order of a block. The street front is lit from the left. */
export const PARTS = ["left", "front", "right", "windows", "roof", "yard", "garden"] as const;

/** Paths for a block standing at a fraction of its full height. */
export function blockPaths(block: Block, grown = 1): BlockPaths {
  const h = Math.max(0.001, block.height * grown);
  const { shape } = block;
  const out: BlockPaths = { left: "", front: "", right: "", windows: "", roof: path(shape, h), yard: "", garden: "" };
  shape.forEach((p, i) => {
    const q = shape[(i + 1) % shape.length];
    // Outward normal of a clockwise edge; only faces turned to us are drawn.
    const n: Pt = [q[1] - p[1], p[0] - q[0]];
    if (n[0] + n[1] <= 0.001) return;
    const length = Math.hypot(...n);
    const lean = (n[0] - n[1]) / length;
    const face = lean < -0.5 ? "left" : lean > 0.5 ? "right" : "front";
    out[face] += "M" + [project(p, h), project(q, h), project(q), project(p)].map(([x, y]) => `${r(x)} ${r(y)}`).join("L") + "Z";
    const count = Math.floor(length / 0.085);
    if (grown < 0.6 || count < 2) return;
    for (let k = 1; k < count; k++) {
      const t = k / count;
      const [x, y] = project([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], h * 0.72);
      out.windows += `M${r(x)} ${r(y)}v${r(h * Z * 0.36)}`;
    }
  });
  if (block.courtyard) {
    const [u, v] = centre(shape);
    const hole = octagon(u, v, YARD, 0.035);
    out.yard = path(hole, h);
    // The courtyard floor sits h lower, which on screen is a shift along u+v.
    const shift = (h * Z) / (2 * B);
    let floor = hole.map(([a, b]): Pt => [a + shift, b + shift]);
    hole.forEach((p, i) => {
      const q = hole[(i + 1) % hole.length];
      const n: Pt = [-(q[1] - p[1]), q[0] - p[0]];
      floor = clip(floor, n, n[0] * p[0] + n[1] * p[1]);
    });
    if (floor.length > 2) out.garden = path(floor, h);
  }
  return out;
}

export const parks = PARKS.map(([u, v]) => ({
  lawn: path(octagon(u, v, HALF, CUT)),
  trees: [[-0.24, -0.2], [0.05, -0.27], [0.26, -0.05], [-0.28, 0.1], [0.2, 0.22], [-0.05, 0.26]].map(([a, b]) => {
    const [x, y] = project([u + a, v + b]);
    return { x: r(x), y: r(y) };
  }),
}));

/** Footprint of a site, and the point its label pole stands on. */
export const siteTop = (name: string): Pt => project([SITES[name][0] - 0.28, SITES[name][1] - 0.28], 0.16);

export type Spire = { body: string; shade: string; slits: string; x: number; top: number; finial: "cross" | "star" | "tip"; depth: number };

/** Towers by position on the footprint, half width and height. The tallest is Jesus Christ. */
const TOWERS: [number, number, number, number, Spire["finial"]?][] = [
  [-0.22, -0.38, 7.5, 1.5], [-0.08, -0.38, 8.5, 1.72], [0.07, -0.38, 8.5, 1.72], [0.21, -0.38, 7.5, 1.5],
  [-0.34, 0, 14, 2.2, "star"],
  [-0.13, -0.13, 11, 2.12], [0.14, -0.13, 11, 2.12],
  [0, 0, 18, 2.85, "cross"],
  [-0.13, 0.14, 11, 2.12], [0.14, 0.14, 11, 2.12],
  [-0.29, 0.38, 8, 1.42], [-0.15, 0.38, 9, 1.66], [-0.01, 0.38, 9, 1.66], [0.13, 0.38, 8, 1.42],
];

const outline = (x: number, y: number, H: number, half: (t: number) => number) => {
  const left: string[] = [];
  const right: string[] = [];
  const mid = [`${r(x)} ${r(y)}`, `${r(x)} ${r(y - H)}`];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    left.push(`${r(x - half(t))} ${r(y - H * t)}`);
    right.unshift(`${r(x + half(t))} ${r(y - H * t)}`);
  }
  return { body: `M${left.join("L")}L${right.join("L")}Z`, shade: `M${mid.join("L")}L${right.join("L")}Z` };
};

export const spires: Spire[] = TOWERS.map(([u, v, w, h, finial = "tip"]) => {
  const [x, y] = project([u, v]);
  const H = h * Z;
  const half = (t: number) => w * Math.sqrt(1 - t) * (1 - 0.1 * t);
  let slits = "";
  // Rows of tall openings, the way the bell towers are pierced.
  for (let t = 0.3; t < 0.84; t += 0.085)
    for (const k of w > 10 ? [-0.55, 0, 0.55] : [-0.42, 0.42]) slits += `M${r(x + half(t) * k)} ${r(y - H * t)}v${r(-H * 0.045)}`;
  return { ...outline(x, y, H, half), slits, x: r(x), top: r(y - H), finial, depth: u + v };
}).sort((a, b) => a.depth - b.depth);

const NAVE: Pt[] = [[-0.36, -0.32], [0.38, -0.32], [0.38, 0.32], [-0.36, 0.32]];
export const nave = blockPaths({ id: -1, shape: NAVE, courtyard: false, height: 0.62, depth: 0 });
export const plinth = path(octagon(0, 0, HALF, CUT));

/** A pointed doorway standing on a wall between two footprint points. */
function portal(a: Pt, b: Pt, height: number): string {
  const [x1, y1] = project(a);
  const [x2, y2] = project(b);
  const H = height * Z;
  const tip = [(x1 + x2) / 2, (y1 + y2) / 2 - H];
  return `M${r(x1)} ${r(y1)}V${r(y1 - H * 0.45)}Q${r(x1)} ${r(y1 - H * 0.8)} ${r(tip[0])} ${r(tip[1])}Q${r(x2)} ${r(y2 - H * 0.8)} ${r(x2)} ${r(y2 - H * 0.45)}V${r(y2)}Z`;
}
export const portals = [
  portal([-0.27, 0.42], [-0.17, 0.42], 0.34),
  portal([-0.14, 0.42], [-0.02, 0.42], 0.5),
  portal([0.01, 0.42], [0.11, 0.42], 0.34),
  portal([0.38, 0.14], [0.38, 0.02], 0.4),
  portal([0.38, -0.02], [0.38, -0.14], 0.4),
];

/** Torre Glòries, where the Diagonal meets the grid lower down. */
export const glories = (() => {
  const [x, y] = project(GLORIES);
  const H = 1.75 * Z;
  const half = (t: number) => 23 * (t < 0.45 ? 1 : Math.sqrt(1 - ((t - 0.45) / 0.55) ** 2));
  const panels: { x: number; y: number; tone: number }[] = [];
  for (let row = 0; row < 17; row++)
    for (let col = -3; col <= 3; col++) {
      const t = 0.05 + row * 0.053;
      const tone = (row * 5 + col * 3 + row * col + 63) % 7;
      if (Math.abs(col * 6) + 3 < half(t) && tone < 4) panels.push({ x: r(x + col * 6 - 2), y: r(y - H * t - 3), tone });
    }
  return { ...outline(x, y, H, half), panels, plaza: path(octagon(...GLORIES, HALF, CUT)), depth: GLORIES[0] + GLORIES[1] };
})();

/** The double row of trees along the Diagonal. */
export const avenue = (() => {
  const along: Pt = [Math.cos(SLOPE), Math.sin(SLOPE)];
  const trees: { x: number; y: number; depth: number }[] = [];
  for (let t = -2; t < 7; t += 0.27)
    for (const side of [-0.075, 0.075]) {
      const p: Pt = [DN[0] * (DOFF + side) + along[0] * t, DN[1] * (DOFF + side) + along[1] * t];
      const [x, y] = project(p);
      if (inFrame([x - 30, y - 30])) trees.push({ x: r(x), y: r(y), depth: p[0] + p[1] });
    }
  return trees;
})();

/** Where a crane stands while a block is rebuilt. */
export const craneAt = (block: Block): Pt => {
  const [u, v] = centre(block.shape);
  return project([u - 0.44, v + 0.1]).map(r) as Pt;
};

/** One block on its own, for the replicas in the operator demo. */
export const single = blockPaths({ id: -1, shape: octagon(0, 0, HALF, CUT), courtyard: true, height: 0.2, depth: 0 });
export const SINGLE_BOX = `${ORIGIN[0] - 72} ${ORIGIN[1] - 68} 144 116`;
