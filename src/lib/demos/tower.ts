/**
 * platform-infra in six pieces with everyday names. The needs are the real
 * ones: see ADR 0004 and gitops/components. More than one order works.
 */
export type Piece = { id: string; name: string; what: string; real: string; needs: string[]; why: string };

export const PIECES: Piece[] = [
  { id: "keys", name: "Keys and certificates", what: "who is who, and who may open what", real: "cert-manager, external-secrets", needs: [], why: "" },
  { id: "safe", name: "The safe", what: "every password, locked away", real: "secret-store", needs: ["keys"], why: "The safe cannot be opened, because nobody has made the keys." },
  { id: "watch", name: "The dashboards", what: "show how everything is doing", real: "Prometheus, Grafana", needs: ["keys"], why: "The dashboards need a password to log in, and nothing makes one yet." },
  { id: "crew", name: "The repair crew", what: "fixes the apps, reports on dashboards", real: "webapp-operator, provenance-gate", needs: ["watch"], why: "The repair crew reports to the dashboards, and there are none." },
  { id: "tools", name: "The tools", what: "need passwords and a repair crew", real: "idp-backstage, llm-gateway", needs: ["safe", "crew"], why: "The tools need the safe and the repair crew. One of them is missing." },
  { id: "apps", name: "The apps", what: "what people use, kept alive by the crew", real: "workloads", needs: ["crew"], why: "The apps need a repair crew to run them, and it is not here." },
];

export const fits = (id: string, placed: readonly string[]) => PIECES.find((p) => p.id === id)!.needs.every((n) => placed.includes(n));

export function shuffled<T>(list: readonly T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
