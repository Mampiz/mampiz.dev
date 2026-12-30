/**
 * A drawing of Barcelona's Eixample, computed rather than traced: Cerdà's grid
 * of chamfered blocks with a courtyard in each, cut by the Diagonal, with the
 * Sagrada Família on its own block. Shared by the server render and the page
 * script, which redraws a block while it is being knocked down or rebuilt.
 */
export type Pt = [number, number];
export type Block = { id: number; shape: Pt[]; courtyard: boolean; height: number; depth: number; project?: string; icon?: string };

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

export const r = (n: number) => Math.round(n * 10) / 10;
export const path = (pts: Pt[], z = 0) =>
  "M" + pts.map((p) => project(p, z)).map(([x, y]) => `${r(x)} ${r(y)}`).join("L") + "Z";

/** Keep the part of a convex polygon where n·p >= d. */
export function clip(poly: Pt[], n: Pt, d: number): Pt[] {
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

export const centre = (p: Pt[]): Pt => [
  p.reduce((s, q) => s + q[0], 0) / p.length,
  p.reduce((s, q) => s + q[1], 0) / p.length,
];

/** A square with its corners cut, clockwise in (u, v). */
export function octagon(cu: number, cv: number, half: number, cut: number): Pt[] {
  const h = half;
  const c = half - cut;
  return [
    [cu - c, cv - h], [cu + c, cv - h], [cu + h, cv - c], [cu + h, cv + c],
    [cu + c, cv + h], [cu - c, cv + h], [cu - h, cv + c], [cu - h, cv - c],
  ];
}

export const HALF = 0.365;
export const CUT = 0.11;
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
  "platform-infra": [-2, -1],
  "inference-platform": [0, -4],
  "idp-backstage": [0, -2],
  "provenance-gate": [2, 3],
  "llm-gateway": [3, 1],
  birdvision: [-2, -3],
};

/** The building each project lives in. There is a reason for every pair. */
export const HOMES: Record<string, string> = {
  // Three equal towers: lose one and it comes back.
  "webapp-operator": "Tres Xemeneies",
  // The water tank of the Ciutadella: arches that exist to carry what is on top.
  "platform-infra": "Dipòsit de les Aigües",
  // Still most of the time, until everybody comes at once.
  "inference-platform": "Font Màgica",
  // A club, for the backstage.
  "idp-backstage": "Razzmatazz",
  // A gate, with somebody checking who comes in.
  "provenance-gate": "Arc de Triomf",
  // Two telecom towers: when one goes quiet the other answers.
  "llm-gateway": "Calatrava and Collserola towers",
  // Colom is Catalan for Columbus, and for pigeon.
  birdvision: "Monument a Colom",
};

/** The reason, in a line a visitor can read. */
export const WHY: Record<string, string> = {
  "Tres Xemeneies": "Lose one of the three and it comes back.",
  "Dipòsit de les Aigües": "Built to carry everything that sits on top.",
  "Font Màgica": "Off until a crowd arrives, then off again.",
  Razzmatazz: "A club, because the project is a backstage.",
  "Arc de Triomf": "A gate, with somebody checking who comes in.",
  "Calatrava and Collserola towers": "When one goes quiet, the other answers.",
  "Monument a Colom": "In Catalan, colom is also a pigeon.",
};

/**
 * Other blocks with a building you would recognise. Few, spread out and kept
 * low, so the church and the projects still lead. The ones that are far from
 * the centre in Barcelona are far from it here. Drawn in landmarks.ts.
 */
export const ICONS: Record<string, Pt> = {
  "La Monumental": [1, -1],
  "Mercat de Sant Antoni": [-1, 5],
  "La Pedrera": [3, -1],
  "Casa de les Punxes": [0, 1],
  "Els Encants": [4, 2],
  "Mercat de Santa Caterina": [-2, 7],
  "Park Güell": [-4, 8],
  Tibidabo: [1, -5],
  "Peix d'Or": [3, -3],
  "Hotel Vela": [6, -1],
};

const same = (a: Pt, b: Pt) => a[0] === b[0] && a[1] === b[1];

/** The drawing leaves the headline and the menu clear. */
export function inFrame([x, y]: Pt): boolean {
  if (x < -100 || x > VIEW.w + 100 || y < 170 || y > VIEW.h + 60) return false;
  return !(x < 1420 && y < 690 - Math.max(0, x - 1120) * 0.35);
}

function build(): Block[] {
  const blocks: Block[] = [];
  const add = (shape: Pt[], courtyard: boolean, height: number, name?: string, icon?: string) => {
    const [u, v] = centre(shape);
    blocks.push({ id: 0, shape, courtyard: courtyard && !icon, height, depth: u + v, project: name, icon });
  };
  for (let u = -14; u <= 14; u++) {
    for (let v = -14; v <= 14; v++) {
      const cell: Pt = [u, v];
      if (!inFrame(project(cell)) || same(cell, SAGRADA) || [...PARKS, GLORIES].some((p) => same(p, cell))) continue;
      const name = Object.keys(SITES).find((k) => same(SITES[k], cell));
      const icon = name ? HOMES[name] : Object.keys(ICONS).find((k) => same(ICONS[k], cell));
      // Small, repeatable differences in height keep the roofs from looking printed.
      const height = 0.135 + (((u * 7 + v * 13) % 5) + 5) % 5 * 0.014;
      const full = octagon(u, v, HALF, CUT);
      const over = clip(full, DN, DOFF + DW);
      const under = clip(full, [-DN[0], -DN[1]], -(DOFF - DW));
      const whole = area(full);
      if (area(over) > whole * 0.999 || area(under) > whole * 0.999) add(full, true, height, name, icon);
      else {
        const main = area(over) > area(under) ? over : under;
        for (const part of [over, under]) if (part.length > 2 && area(part) > 0.07) add(part, false, height, undefined, part === main ? icon : undefined);
      }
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

/** Where a project's label is fixed to its building, and how long the pole is. */
const TOPS: Record<string, [number, number, number, number, "left"?]> = {
  "platform-infra": [-0.2, -0.2, 0.42, 20, "left"],
  "inference-platform": [0, 0, 0.72, 8, "left"],
  "webapp-operator": [0, 0, 0.9, 8],
  "idp-backstage": [-0.3, -0.24, 0.37, 26],
  "provenance-gate": [0, 0, 0.5, 18],
  "llm-gateway": [0.15, -0.15, 0.92, 8],
  birdvision: [0, 0, 0.83, 8],
};
export const labelAt = (name: string) => {
  const [u, v, z, pole, side] = TOPS[name];
  const [x, y] = project([SITES[name][0] + u, SITES[name][1] + v], z);
  return { x: r(x), y: r(y), pole, side };
};

export type Spire = { body: string; shade: string; slits: string; bands: string; x: number; top: number; finial: "cross" | "star" | "tip"; group: "back" | "roof" | "front" };

const outline = (x: number, y: number, H: number, half: (t: number) => number) => {
  const left: string[] = [];
  const right: string[] = [];
  const mid = [`${r(x)} ${r(y)}`, `${r(x)} ${r(y - H)}`];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    left.push(`${r(x - half(t))} ${r(y - H * t)}`);
    right.unshift(`${r(x + half(t))} ${r(y - H * t)}`);
  }
  return { body: `M${left.join("L")}L${right.join("L")}Z`, shade: `M${mid.join("L")}L${right.join("L")}Z` };
};

/** The church, in steps: outer walls, then the raised nave the central towers stand on. */
const LOW = 0.46;
const HIGH = 0.74;
const slab = (u0: number, u1: number, v0: number, v1: number, z0: number, z1: number) => {
  const wall = (p: Pt, q: Pt) =>
    "M" + [project(p, z1), project(q, z1), project(q, z0), project(p, z0)].map(([x, y]) => `${r(x)} ${r(y)}`).join("L") + "Z";
  return { left: wall([u0, v1], [u1, v1]), right: wall([u1, v0], [u1, v1]), roof: path([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], z1) };
};
export const aisles = slab(-0.35, 0.35, -0.3, 0.3, 0, LOW);
export const nave = slab(-0.31, 0.27, -0.18, 0.18, LOW, HIGH);

/**
 * Towers by position, half width, foot and tip. Four bell towers on each side
 * facade; on the roof the four Evangelists, Mary and, tallest, Jesus Christ.
 */
const TOWERS: [number, number, number, number, number, Spire["group"], Spire["finial"]?][] = [
  [-0.24, -0.35, 8, 0, 1.42, "back"], [-0.09, -0.35, 9, 0, 1.62, "back"], [0.06, -0.35, 9, 0, 1.62, "back"], [0.21, -0.35, 8, 0, 1.42, "back"],
  [-0.24, 0, 12, HIGH, 2.12, "roof", "star"],
  [-0.1, -0.11, 9.5, HIGH, 2, "roof"], [0.14, -0.11, 9.5, HIGH, 2, "roof"],
  [0.02, 0, 15, HIGH, 2.72, "roof", "cross"],
  [-0.1, 0.11, 9.5, HIGH, 2, "roof"], [0.14, 0.11, 9.5, HIGH, 2, "roof"],
  [-0.24, 0.35, 8, 0, 1.42, "front"], [-0.09, 0.35, 9, 0, 1.62, "front"], [0.06, 0.35, 9, 0, 1.62, "front"], [0.21, 0.35, 8, 0, 1.42, "front"],
];

export const spires: Spire[] = TOWERS.map(([u, v, w, foot, tip, group, finial = "tip"]) => {
  const [x, y] = project([u, v], foot);
  const H = (tip - foot) * Z;
  // A paraboloid: nearly straight walls that close quickly at the top.
  const half = (t: number) => Math.max(1.3 * (1 - t), w * (1 - t ** 1.9) * (1 - 0.12 * t));
  let slits = "";
  let bands = "";
  const from = foot ? 0.12 : 0.34;
  // Rows of tall openings, the way the bell towers are pierced.
  for (let t = from; t < 0.8; t += foot ? 0.1 : 0.075)
    for (const k of w > 10 ? [-0.6, -0.2, 0.2, 0.6] : [-0.5, 0, 0.5]) slits += `M${r(x + half(t) * k)} ${r(y - H * t)}v${r(-H * 0.04)}`;
  for (const t of [from - 0.04, 0.82, 0.89]) bands += `M${r(x - half(t))} ${r(y - H * t)}q${r(half(t))} ${r(half(t) * 0.5)} ${r(half(t) * 2)} 0`;
  return { ...outline(x, y, H, half), slits, bands, x: r(x), top: r(y - H), finial, group };
});
export const plinth = path(octagon(0, 0, HALF, CUT));

export type Wall = (along: number, z: number) => Pt;
const onRight = (u: number): Wall => (along, z) => project([u, along], z);
const onLeft = (v: number): Wall => (along, z) => project([along, v], z);
const at = ([x, y]: Pt) => `${r(x)} ${r(y)}`;

/** A pointed arch drawn on a wall. */
export const arch = (wall: Wall, mid: number, half: number, z0: number, z1: number) =>
  `M${at(wall(mid - half, z0))}L${at(wall(mid - half, z0 + (z1 - z0) * 0.5))}Q${at(wall(mid - half, z0 + (z1 - z0) * 0.82))} ${at(wall(mid, z1))}Q${at(wall(mid + half, z0 + (z1 - z0) * 0.82))} ${at(wall(mid + half, z0 + (z1 - z0) * 0.5))}L${at(wall(mid + half, z0))}Z`;
/** A round window, seen at the wall's angle. */
const rose = (wall: Wall, mid: number, z: number, size: number) =>
  "M" + Array.from({ length: 16 }, (_, i) => at(wall(mid + Math.cos((i * Math.PI) / 8) * size, z + Math.sin((i * Math.PI) / 8) * size * 0.95))).join("L") + "Z";
const shape = (wall: Wall, pts: Pt[]) => `M${pts.map(([a, z]) => at(wall(a, z))).join("L")}Z`;

const glory = onRight(0.355);
const nativity = onLeft(0.41);
/** Front of the church, from the back layer to the nearest. */
export const facade = {
  /** Windows of the raised nave, seen over the lower roof. */
  high: [
    ...[-0.24, -0.15, -0.06, 0.03, 0.12, 0.21].map((u) => arch(onLeft(0.18), u, 0.026, LOW + 0.05, HIGH - 0.05)),
    ...[-0.11, 0, 0.11].map((v) => arch(onRight(0.27), v, 0.032, LOW + 0.05, HIGH - 0.04)),
  ],
  /** The main front: a stepped gable, a rose window and three doors. */
  gable: shape(glory, [[-0.3, 0], [-0.3, 0.46], [-0.2, 0.6], [-0.13, 0.52], [0, 0.88], [0.13, 0.52], [0.2, 0.6], [0.3, 0.46], [0.3, 0]]),
  rose: rose(glory, 0, 0.56, 0.07),
  doors: [arch(glory, -0.19, 0.055, 0, 0.32), arch(glory, 0, 0.075, 0, 0.43), arch(glory, 0.19, 0.055, 0, 0.32)],
  /** The Nativity porch, in front of its four bell towers. */
  porch: shape(nativity, [[-0.3, 0], [-0.3, 0.3], [-0.215, 0.52], [-0.13, 0.36], [-0.015, 0.8], [0.1, 0.36], [0.185, 0.52], [0.27, 0.3], [0.27, 0]]),
  porchDoors: [arch(nativity, -0.215, 0.05, 0, 0.36), arch(nativity, -0.015, 0.075, 0, 0.56), arch(nativity, 0.185, 0.05, 0, 0.36)],
};

/** Pinnacles along the roof edges, each with its ball of fruit. */
export const pinnacles = ([[0.35, -0.3, LOW], [0.35, -0.16, LOW], [0.35, 0.16, LOW], [0.27, -0.18, HIGH], [0.27, 0.18, HIGH], [0.27, 0, HIGH], [-0.02, 0.18, HIGH], [0.12, 0.18, HIGH], [-0.17, 0.18, HIGH]] as [number, number, number][]).map(([u, v, z]) => {
  const [x, y] = project([u, v], z);
  return { d: `M${r(x - 2.6)} ${r(y)}L${r(x)} ${r(y - 13)}L${r(x + 2.6)} ${r(y)}Z`, x: r(x), y: r(y - 14) };
});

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

/** A small box standing at height z0, for the things that happen on a project's roof. */
export function cuboid([u, v]: Pt, half: number, z0: number, tall: number) {
  const z1 = z0 + tall;
  const [a, b, c, d]: Pt[] = [[u - half, v - half], [u + half, v - half], [u + half, v + half], [u - half, v + half]];
  const face = (p: Pt, q: Pt) =>
    "M" + [project(p, z1), project(q, z1), project(q, z0), project(p, z0)].map(([x, y]) => `${r(x)} ${r(y)}`).join("L") + "Z";
  return { left: face(d, c), right: face(b, c), roof: path([a, b, c, d], z1) };
}

/** A point on a project's block, in screen units. */
export const spot = (name: string, u: number, v: number, z = 0): Pt => project([SITES[name][0] + u, SITES[name][1] + v], z).map(r) as Pt;
