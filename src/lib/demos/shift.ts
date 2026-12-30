/** The faults of one shift at the shop. You and the operator get exactly the same ones. */
export const SHIFT = 15_000;
/** How long the operator takes to notice and repair, slowed down so it can be seen. */
export const REPAIR = 350;
export type Fault = { at: number; what: number };

export function faults(random: () => number, things = 4): Fault[] {
  const out: Fault[] = [];
  let what = -1;
  for (let at = 900; at < SHIFT - 1200; at += 1150) {
    // Never the same thing twice in a row, so there is always somewhere new to look.
    what = what < 0 ? Math.floor(random() * things) : (what + 1 + Math.floor(random() * (things - 1))) % things;
    out.push({ at, what });
  }
  return out;
}

/** Keeps the time during which nothing was broken. */
export class Shift {
  broken = new Map<number, number>();
  good = 0;
  now = 0;
  private i = 0;
  private readonly plan: Fault[];
  private readonly auto: boolean;
  constructor(plan: Fault[], auto: boolean) {
    this.plan = plan;
    this.auto = auto;
  }
  get over() {
    return this.now >= SHIFT;
  }
  step(ms: number) {
    const end = Math.min(SHIFT, this.now + ms);
    while (this.now < end) {
      const dt = Math.min(10, end - this.now);
      if (!this.broken.size) this.good += dt;
      this.now += dt;
      while (this.i < this.plan.length && this.plan[this.i].at <= this.now) {
        const { what } = this.plan[this.i++];
        if (!this.broken.has(what)) this.broken.set(what, this.now);
      }
      if (this.auto) for (const [what, since] of this.broken) if (this.now - since >= REPAIR) this.broken.delete(what);
    }
  }
}
