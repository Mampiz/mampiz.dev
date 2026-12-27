/**
 * The circuit breaker and the failover loop from llm-gateway, ported from
 * internal/provider/breaker.go and fallback.go. Time is passed in, so the page
 * and the tests both control the clock.
 */
export type BreakerState = "closed" | "open" | "half-open";

export class Breaker {
  private state: BreakerState = "closed";
  private failures = 0;
  private openedAt = 0;
  private probeInUse = false;
  private readonly threshold: number;
  private readonly cooldown: number;
  private readonly now: () => number;

  constructor(threshold: number, cooldown: number, now: () => number) {
    this.threshold = threshold;
    this.cooldown = cooldown;
    this.now = now;
  }

  allow(): boolean {
    if (this.state === "closed") return true;
    if (this.state === "open") {
      if (this.now() - this.openedAt < this.cooldown) return false;
      this.state = "half-open";
      this.probeInUse = true;
      return true;
    }
    if (this.probeInUse) return false;
    this.probeInUse = true;
    return true;
  }

  success() {
    this.failures = 0;
    this.probeInUse = false;
    this.state = "closed";
  }

  failure() {
    this.probeInUse = false;
    if (this.state === "half-open") {
      this.state = "open";
      this.openedAt = this.now();
      return;
    }
    this.failures += 1;
    if (this.failures >= this.threshold) {
      this.state = "open";
      this.openedAt = this.now();
    }
  }

  /** The state a caller would meet now, not a stale "open". */
  current(): BreakerState {
    if (this.state === "open" && this.now() - this.openedAt >= this.cooldown) return "half-open";
    return this.state;
  }

  get failureCount() {
    return this.failures;
  }

  /** Milliseconds until a probe is allowed, or 0. */
  remaining(): number {
    return this.state === "open" ? Math.max(0, this.cooldown - (this.now() - this.openedAt)) : 0;
  }
}

export type Provider = { name: string; model: string; up: boolean; breaker: Breaker };
export type Step = { provider: string; result: "ok" | "failed" | "skipped"; attempt?: number };

export const ATTEMPTS = 2;

/** One request through the chain: retry in place, then move to the next provider. */
export async function route(
  chain: Provider[],
  onStep: (step: Step) => void | Promise<void>,
  backoff: (attempt: number) => Promise<void>,
): Promise<Provider | null> {
  for (const p of chain) {
    if (!p.breaker.allow()) {
      await onStep({ provider: p.name, result: "skipped" });
      continue;
    }
    for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
      if (p.up) {
        p.breaker.success();
        await onStep({ provider: p.name, result: "ok", attempt });
        return p;
      }
      p.breaker.failure();
      await onStep({ provider: p.name, result: "failed", attempt });
      if (attempt < ATTEMPTS) await backoff(attempt);
    }
  }
  return null;
}
