/** Something that failed or falls short, as the repository itself records it. */
export type Wrong = { title: string; text: string; link: string; url: string };

/** Short introduction and an honest scope note for each working model. */
export const demos: Record<string, { what: string; lead: string; note: string; wrong: Wrong }> = {
  "webapp-operator": {
    what: "a Kubernetes operator",
    lead: "Break something yourself, or let the monkey do it. The operator compares what exists with what you asked for and repairs the difference.",
    note: "The rules and event names match the Go controller. The loop is slowed to about a second here so you can watch it.",
    wrong: { title: "What went wrong", text: "The Helm chart crashed about two minutes after it was installed. It had no permission on disruption budgets, and neither did any chart I had released before it. Version 1.1.2 fixed it.", link: "Read the changelog", url: "https://github.com/Mampiz/webapp-operator/blob/main/CHANGELOG.md" },
  },
  "platform-infra": {
    what: "the platform the other projects run on",
    lead: "Knock it down and watch it rise again from Git. Break one floor and see what can no longer start. Then break webapp-operator, change hello, and notice who stops repairing it.",
    note: "Same components, waves and owners as the repository. Real waves take minutes. The subnet is the part that has not run for real yet.",
    wrong: { title: "Where it falls short", text: "It has not run on AWS yet. Everything here was measured on kind, in CI. The AWS side is written and tested against mocked providers, and I expect the first real apply to teach me something.", link: "Read the status", url: "https://github.com/Mampiz/platform-infra#readme" },
  },
  "inference-platform": {
    what: "model serving on Kubernetes",
    lead: "Nothing is running and nobody is paying. Send 40 requests at once, or hold the button and pour them in. Then turn off the queue and try again.",
    note: "The scaling rules are the ones in the repository, five times faster and simplified: 4 requests per replica, 3 at most, 45 quiet seconds before the last one goes.",
    wrong: { title: "Where it falls short", text: "The GPUs are mock devices and the model is a simulator. That proves the queue, the scaling and the scheduling. It says nothing about speed, GPU memory or how good an answer is.", link: "Read what is missing", url: "https://github.com/Mampiz/inference-platform/blob/main/docs/CONFORMANCE.md" },
  },
  "idp-backstage": {
    what: "an internal developer platform",
    lead: "Create a service with the cable cut. It fails halfway and leaves a dashed block. Click it, and the same request finishes the job without making a second repository.",
    note: "Same validation, step order and status codes as the Go scaffolder. Nothing is created outside this page.",
    wrong: { title: "What went wrong", text: "My setup passed for weeks by hand and failed in CI. I was treating \"the Deployment is available\" as \"the service answers\", and only a machine ran the steps fast enough to show the difference.", link: "Read the decision log", url: "https://github.com/Mampiz/idp-backstage/blob/main/docs/decisions.md" },
  },
  "provenance-gate": {
    what: "admission control for Kubernetes",
    lead: "Seven images want to run in your cluster and you are on the door. Most of them have a perfectly good signature. That is the problem.",
    note: "Same checks and refusal messages as the webhook. The signature itself is not verified here, because that needs Sigstore.",
    wrong: { title: "What went wrong", text: "I designed it around something Kyverno could not do. Then I tested that claim, and Kyverno could do it in nine lines. The project changed shape, and the record of the wrong idea is still there.", link: "Read the retraction", url: "https://github.com/Mampiz/provenance-gate/blob/main/docs/decisions/0007-the-boundary-with-kyverno-was-wrong.md" },
  },
  "llm-gateway": {
    what: "a concurrent proxy in Go",
    lead: "Start the traffic, then click OpenAI to take it down. Anthropic answers instead, and after five failures in a row the switch opens and the gateway stops asking.",
    note: "The circuit breaker and the failover order are ported from the Go code. The 30 second pause is cut to 8, and no real provider is called.",
    wrong: { title: "What went wrong", text: "The Redis in the chart wore the same labels as the gateway, so the disruption budget counted it as one more replica. Draining a node could have evicted every gateway at once. The fix is on main, waiting for the next chart.", link: "Read the changelog", url: "https://github.com/Mampiz/llm-gateway/blob/main/CHANGELOG.md" },
  },
  birdvision: {
    what: "my final degree project",
    lead: "This is the model at work on real footage. Find the bird it misses. Then raise the confidence and watch the doubtful sightings drop out, then analyse the same clip twice and see the second one cost nothing.",
    note: "The boxes and confidences come from real runs, with the species named in Catalan. The model does not run on this page, only in the live demo. The fingerprints are real SHA-256 and your own video never leaves the browser.",
    wrong: { title: "Where it falls short", text: "The 0.910 comes from my own validation split. Another camera, another region or a bird outside the 101 species could do worse, and I have not measured by how much.", link: "Read the results", url: "https://github.com/Mampiz/birdvision#readme" },
  },
};
