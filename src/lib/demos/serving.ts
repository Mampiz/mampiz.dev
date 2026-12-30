/**
 * The autoscaling of inference-platform, with the numbers of
 * gitops/components/model: KEDA looks every 5 s, wants one replica per 4
 * requests, up to 3, and lets the last one go after 45 quiet seconds. Each
 * replica claims one GPU, loads for 10 s and answers two requests at a time.
 * Times are in seconds and the caller moves the clock.
 */
export const RULES = { poll: 5, perReplica: 4, max: 3, cooldown: 45, settle: 30, load: 10, batch: 2, answer: 4.8 };

export type Replica = { readyAt: number; running: number[] };

export class Serving {
  now = 0;
  held = 0;
  answered = 0;
  lost = 0;
  /** Seconds the first request of the last burst waited, once it is known. */
  first: number | null = null;
  replicas: Replica[] = [];
  /** What the bill would count: GPUs held, times seconds. */
  gpuSeconds = 0;
  private asked = 0;
  private nextPoll = RULES.poll;
  private busyAt = 0;
  private crowdedAt = 0;

  get running() {
    return this.replicas.reduce((n, r) => n + r.running.length, 0);
  }
  get ready() {
    return this.replicas.filter((r) => r.readyAt <= this.now).length;
  }
  /** Seconds until the last GPU is given back, or null while there is work. */
  get letsGoIn() {
    return this.replicas.length && !this.held && !this.running ? Math.max(0, this.busyAt + RULES.cooldown - this.now) : null;
  }

  /** With a router the requests wait. A plain Service has nowhere to send them. */
  send(count: number, router: boolean) {
    if (!this.held && !this.running) {
      this.asked = this.now;
      this.first = null;
    }
    if (router || this.ready) this.held += count;
    else this.lost += count;
  }

  step(seconds: number) {
    const end = this.now + seconds;
    while (this.now < end - 1e-9) {
      const before = this.now;
      this.now = Math.min(end, this.now + 0.1);
      this.gpuSeconds += this.replicas.length * (this.now - before);
      this.serve();
      if (this.now >= this.nextPoll) {
        this.nextPoll += RULES.poll;
        this.scale();
      }
    }
  }

  private serve() {
    for (const replica of this.replicas) {
      const before = replica.running.length;
      replica.running = replica.running.filter((until) => until > this.now);
      const done = before - replica.running.length;
      this.answered += done;
      if (done && this.first === null) this.first = this.now - this.asked;
    }
    // The endpoint picker gives each request to the least busy replica.
    while (this.held) {
      const free = this.replicas.filter((r) => r.readyAt <= this.now && r.running.length < RULES.batch).sort((a, b) => a.running.length - b.running.length)[0];
      if (!free) break;
      free.running.push(this.now + RULES.answer);
      this.held -= 1;
    }
    if (this.held || this.running) this.busyAt = this.now;
  }

  private scale() {
    const wanted = Math.min(RULES.max, Math.max(Math.ceil(this.held / RULES.perReplica), Math.ceil(this.running / RULES.perReplica)));
    const have = this.replicas.length;
    if (wanted >= have) this.crowdedAt = this.now;
    // From nothing KEDA starts one. The autoscaler takes it from there.
    const target = have === 0 ? Math.min(1, wanted) : wanted;
    while (this.replicas.length < target) this.replicas.push({ readyAt: this.now + RULES.load, running: [] });
    if (wanted < have) {
      if (this.now - this.crowdedAt >= RULES.settle) this.drop(Math.max(1, wanted));
      if (!wanted && this.now - this.busyAt >= RULES.cooldown) this.drop(0);
    }
  }

  private drop(to: number) {
    // Only idle ones leave, so nothing is cut halfway.
    for (let i = this.replicas.length - 1; i >= 0 && this.replicas.length > to; i--) if (!this.replicas[i].running.length) this.replicas.splice(i, 1);
  }
}
