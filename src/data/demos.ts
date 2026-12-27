/** Short introduction and an honest scope note for each working model. */
export const demos: Record<string, { what: string; lead: string; note: string }> = {
  "webapp-operator": {
    what: "a Kubernetes operator",
    lead: "Change something in the cluster by hand, or delete it. The operator compares what exists with what you asked for and repairs the difference.",
    note: "The rules and event names match the Go controller. The loop is slowed to about a second here so you can watch it.",
  },
  "idp-backstage": {
    what: "an internal developer platform",
    lead: "Create a service, then make the cluster refuse it halfway. Send the same request again and it finishes the job without making a second repository.",
    note: "Same validation, step order and status codes as the Go scaffolder. Nothing is created outside this page.",
  },
  "provenance-gate": {
    what: "admission control for Kubernetes",
    lead: "Pick an image and see whether the cluster would let it in. One of them has a perfectly good signature and still gets refused.",
    note: "Same checks and refusal messages as the webhook. The signature itself is not verified here, because that needs Sigstore.",
  },
  "llm-gateway": {
    what: "a concurrent proxy in Go",
    lead: "Take OpenAI down and keep sending requests. Anthropic answers instead, and after five failures in a row the gateway stops asking OpenAI at all.",
    note: "The circuit breaker and the failover order are ported from the Go code. The 30 second pause is cut to 8, and no real provider is called.",
  },
  birdvision: {
    what: "my final degree project",
    lead: "Analysing a video is slow, so nobody should pay for it twice. Run a clip, run it again, then change a setting and see what counts as new work.",
    note: "The SHA-256 fingerprints are computed in your browser and your file never leaves it. The detection model does not run here, only in the live demo.",
  },
};
