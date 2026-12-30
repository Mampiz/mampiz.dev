/** Something that failed or falls short, as the repository itself records it. */
export type Wrong = { title: string; text: string; link: string; url: string };

/** Short introduction and an honest scope note for each working model. */
export const demos: Record<string, { what: string; lead: string; note: string; wrong: Wrong }> = {
  "webapp-operator": {
    what: "a Kubernetes operator",
    lead: "Programs crash, and somebody has to put them back. First that somebody is you. Then the operator gets the same shift.",
    note: "In Kubernetes each shop is a pod and the street sign is a Service. The operator is slowed to a third of a second so you can see it work.",
    wrong: { title: "What went wrong", text: "The Helm chart crashed about two minutes after it was installed. It had no permission on disruption budgets, and neither did any chart I had released before it. Version 1.1.2 fixed it.", link: "Read the changelog", url: "https://github.com/Mampiz/webapp-operator/blob/main/CHANGELOG.md" },
  },
  "platform-infra": {
    what: "the platform the other projects run on",
    lead: "A company needs ten things running before the first app can start, and the order matters. Try to find it. Then see it done with nobody there.",
    note: "The pieces and what they need come from the repository, grouped and with everyday names. The real build takes minutes, not seconds.",
    wrong: { title: "Where it falls short", text: "It has not run on AWS yet. Everything here was measured on kind, in CI. The AWS side is written and tested against mocked providers, and I expect the first real apply to teach me something.", link: "Read the status", url: "https://github.com/Mampiz/platform-infra#readme" },
  },
  "inference-platform": {
    what: "model serving on Kubernetes",
    lead: "An AI model needs a GPU, and a GPU costs money even when nobody asks anything. Run it by hand for half a minute, then let the platform try.",
    note: "The scaling rules are the ones in the repository, sped up and simplified: 4 requests per replica, 3 at most, 45 quiet seconds before the last one goes.",
    wrong: { title: "Where it falls short", text: "The GPUs are mock devices and the model is a simulator. That proves the queue, the scaling and the scheduling. It says nothing about speed, GPU memory or how good an answer is.", link: "Read what is missing", url: "https://github.com/Mampiz/inference-platform/blob/main/docs/CONFORMANCE.md" },
  },
  "idp-backstage": {
    what: "an internal developer platform",
    lead: "Putting a small program online takes six different things. Get them one by one, then do it with a single form.",
    note: "The form runs the same steps and rules as the Go scaffolder. Nothing is created outside this page.",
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
    lead: "This is my model at work on real footage, and it is not perfect. Find the bird it misses, then decide how sure it has to be before you believe it.",
    note: "The boxes and confidences come from real runs, with the species named in Catalan. The model does not run on this page, only in the live demo. Your own video never leaves the browser.",
    wrong: { title: "Where it falls short", text: "The 0.910 comes from my own validation split. Another camera, another region or a bird outside the 101 species could do worse, and I have not measured by how much.", link: "Read the results", url: "https://github.com/Mampiz/birdvision#readme" },
  },
};
