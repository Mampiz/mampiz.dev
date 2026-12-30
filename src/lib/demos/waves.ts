/**
 * How platform-infra fills an empty cluster. The waves are the sync-wave
 * numbers in gitops/platform/templates, and the reasons are the ones in
 * ADR 0004 and in the comments of each component.
 */
export type App = { id: string; what: string };
export type Wave = { why: string; apps: App[] };

export const WAVES: Wave[] = [
  {
    why: "First, what everybody else will ask for: certificates, measurements and secrets.",
    apps: [
      { id: "cert-manager", what: "issues the certificates that let Kubernetes talk to the webhooks installed later" },
      { id: "metrics-server", what: "says how much CPU each pod uses, which is what autoscalers read" },
      { id: "external-secrets", what: "copies passwords from a store outside the cluster, so none of them is in Git" },
    ],
  },
  {
    why: "Now that something can read secrets, tell it where they are.",
    apps: [{ id: "secret-store", what: "is the address of the place where the passwords live" }],
  },
  {
    why: "Monitoring goes before what it watches, because it brings the resource type the others use to say how to be measured.",
    apps: [{ id: "monitoring", what: "is Prometheus and Grafana: it collects the numbers and draws them" }],
  },
  {
    why: "These two change or refuse what enters the cluster, so they have to be here before anything enters.",
    apps: [
      { id: "webapp-operator", what: "turns one short WebApp into a running service, and keeps it that way" },
      { id: "provenance-gate", what: "refuses images that were not built where they should have been" },
    ],
  },
  {
    why: "The tools for developers. They need permissions from the operator and passwords from the store.",
    apps: [
      { id: "idp", what: "is the form where a developer creates a service" },
      { id: "llm-gateway", what: "is one address for every language model" },
    ],
  },
  {
    why: "Last, the services themselves. Everything they depend on is already working.",
    apps: [{ id: "workloads", what: "are the services people asked for, each one a WebApp" }],
  },
];
