import { dayJob, toolbox } from "./site";

/** Extra lines the CV needs. Same facts as the public CV, nothing new. */
export const profile =
  "I write C and C++ for cars at NXP, and Kubernetes operators and platform tooling in Go in my own time. Five of my pull requests are merged into kubebuilder, OPA and Terraform's Azure provider.";
export const nxp = dayJob.points;
export const tttech = [
  "VIN generation and end-to-end sync between AUTOSAR components and the flash bootloader, which cut misalignment incidents in test flashing by 95%.",
  "Thirty AUTOSAR defects fixed with root cause analysis on test benches.",
];
export const skills = [
  { title: "Languages", items: ["Go", "C", "C++", "Python", "TypeScript", "Bash"] },
  { title: "Platform", items: ["Kubernetes", "Docker", "Helm", "Argo CD", "GitHub Actions", "Prometheus", "Grafana", "Kyverno", "Sigstore", "AWS"] },
  { title: "Data and APIs", items: ["PostgreSQL", "Redis", "FastAPI", "NGINX"] },
  { title: "Embedded", items: ["AUTOSAR", "Embedded Linux", "PXROS-HR", "CAN", "UDS"] },
  { title: "Learning now", items: toolbox[3].items },
  { title: "Spoken", items: ["Catalan", "Spanish", "English"] },
];
/** One line per project, for a page that has to be read in a minute. */
export const lines: Record<string, string> = {
  "webapp-operator": "Kubernetes operator in Go. One resource becomes a Deployment, Service, autoscaler and disruption budget, and stays that way. 50 ms p95 to reconcile 250 objects.",
  "platform-infra": "Terraform and Argo CD for a whole platform: eleven applications from an empty cluster in five minutes or less. Tested on kind in CI, not yet on AWS.",
  "inference-platform": "Model serving that scales from zero on Kubernetes: 40 requests with nothing running, 40 answered. Mock GPUs and a simulated model.",
  "idp-backstage": "Internal developer platform. One Backstage form creates a repository with CI and a running service.",
  "provenance-gate": "Admission control that ties a workload to the build that produced it. 0.6 ms p50 with a warm cache, SLSA level 3 builds.",
  "llm-gateway": "Concurrent Go proxy in front of several model providers, with streaming, failover, rate limits, caching and metrics.",
  birdvision: "Final degree project. Detects 101 bird species on images, video and live cameras, 0.910 mAP@0.5 on its own validation split.",
};
