/**
 * How platform-infra fills an empty cluster, and who repairs what. The waves
 * are the sync-wave numbers in gitops/platform/templates, and the owners are
 * the ones in ADR 0002 and scripts/demo-drift.sh.
 */
export const WAVES = [
  ["cert-manager", "metrics-server", "external-secrets"],
  ["secret-store"],
  ["monitoring"],
  ["webapp-operator", "provenance-gate"],
  ["idp", "llm-gateway"],
  ["workloads"],
] as const;

export type Status = "missing" | "syncing" | "healthy" | "stuck";
export type Cluster = Record<string, Status>;

export const empty = (): Cluster => Object.fromEntries(WAVES.flat().map((app) => [app, "missing"]));
export const settled = (c: Cluster) => WAVES.flat().every((app) => c[app] === "healthy");

/** One step of the sync. A wave starts only when the one before is healthy. */
export function advance(c: Cluster, broken?: string): Cluster {
  const wave = WAVES.find((apps) => apps.some((app) => c[app] !== "healthy"));
  if (!wave) return c;
  const next = { ...c };
  for (const app of wave) {
    if (c[app] === "missing") next[app] = "syncing";
    else next[app] = app === broken ? "stuck" : "healthy";
  }
  return next;
}

export type Thing = "replicas" | "image" | "subnet";
/** `needs` is the application that has to be there for the object to exist. */
export const OWNERS: Record<Thing, { owner: string; heals: boolean; needs?: string }> = {
  replicas: { owner: "Argo CD", heals: true, needs: "idp" },
  image: { owner: "webapp-operator", heals: true, needs: "workloads" },
  subnet: { owner: "Terraform", heals: false },
};

/** The last line of `terraform plan`. */
export const plan = (drifted: boolean) =>
  drifted ? "Plan: 0 to add, 1 to change, 0 to destroy." : "No changes. Your infrastructure matches the configuration.";
