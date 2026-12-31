/** Something that failed or falls short, as the repository itself records it. */
export type Wrong = { title: string; text: string; link: string; url: string };

/** Short introduction and an honest scope note for each working model. */
export const demos: Record<string, { what: string; lead: string; note: string; wrong: Wrong }> = {
  "webapp-operator": {
    what: "a Kubernetes operator",
    lead: "Running a service on Kubernetes takes several objects that have to agree with each other. Here you write one, and a program creates the rest and repairs them. Delete or change any of them to see how.",
    note: "The rules match the Go controller. Each step of the loop is slowed to more than a second so you can read it.",
    wrong: { title: "What went wrong", text: "The Helm chart crashed about two minutes after it was installed. It had no permission on disruption budgets, and neither did any chart I had released before it. Version 1.1.2 fixed it.", link: "Read the changelog", url: "https://github.com/Mampiz/webapp-operator/blob/main/CHANGELOG.md" },
  },
  "platform-infra": {
    what: "the platform the other projects run on",
    lead: "Before a company can run its first service, a lot has to be in place, and in the right order. This is every piece, why it goes where it goes, and who looks after it.",
    note: "Same components, waves and owners as the repository. The AWS part is the one that has not run for real yet.",
    wrong: { title: "Where it falls short", text: "It has not run on AWS yet. Everything here was measured on kind, in CI. The AWS side is written and tested against mocked providers, and I expect the first real apply to teach me something.", link: "Read the status", url: "https://github.com/Mampiz/platform-infra#readme" },
  },
  "inference-platform": {
    what: "model serving on Kubernetes",
    lead: "A language model needs a GPU, and a GPU costs money even when nobody is asking. This is how the platform gets from zero GPUs to three and back while the requests wait.",
    note: "The scaling rules are the ones in the repository, five times faster and simplified: 4 requests per copy, 3 copies at most, 45 quiet seconds before the last one goes.",
    wrong: { title: "Where it falls short", text: "It does not always work. On 30 December, two of four CI runs lost requests: 2 of the 40 in one, all of them in the other. I am still looking for the cause. Also, the GPUs are mock devices and the model is a simulator, so nothing here is about speed.", link: "See the runs", url: "https://github.com/Mampiz/inference-platform/actions/workflows/e2e.yml" },
  },
  "idp-backstage": {
    what: "an internal developer platform",
    lead: "A developer should not need to know Kubernetes to put a service online. They fill in one form, and this is what it leaves behind.",
    note: "Same checks, order and recovery as the Go scaffolder, and the same files as its template. Nothing is created outside this page.",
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
    wrong: { title: "What went wrong", text: "The Redis in the chart wore the same labels as the gateway, so the disruption budget counted it as one more replica. Draining a node could have evicted every gateway at once. Version 1.0.2 fixed it.", link: "Read the changelog", url: "https://github.com/Mampiz/llm-gateway/blob/main/CHANGELOG.md" },
  },
  birdvision: {
    what: "my final degree project",
    lead: "This is my model at work on real footage, and it is not perfect. Find the bird it misses, then decide how sure it has to be before you believe it.",
    note: "The boxes and confidences come from real runs, with the species named in Catalan. The model does not run on this page, only in the live demo. Your own video never leaves the browser.",
    wrong: { title: "Where it falls short", text: "The 0.910 comes from my own validation split. Another camera, another region or a bird outside the 101 species could do worse, and I have not measured by how much.", link: "Read the results", url: "https://github.com/Mampiz/birdvision#readme" },
  },
};
