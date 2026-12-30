/** The images that turn up at the door in the provenance-gate demo. The verdicts come from admit(), not from here. */
import { admit, type Identity, type Image } from "./provenance.ts";

export type Visitor = { id: string; image: Image };

const repo = "ghcr.io/mampiz/provenance-gate";
const source = "https://github.com/Mampiz/provenance-gate";
const ref = "refs/heads/main";
const workflow = ".github/workflows/release.yml";

export const WANT: Identity = { source, ref, workflow, repositories: [repo, `${repo}-decoy`, `${repo}-unsigned`] };

export const VISITORS: Visitor[] = [
  { id: "own", image: { repository: repo, attestation: { source, workflow, ref } } },
  { id: "decoy", image: { repository: `${repo}-decoy`, attestation: { source, workflow: ".github/workflows/testdata.yml", ref } } },
  { id: "unsigned", image: { repository: `${repo}-unsigned`, attestation: null } },
  { id: "foreign", image: { repository: "ghcr.io/someone/their-app", attestation: { source: "https://github.com/someone/their-app", workflow, ref } } },
  { id: "branch", image: { repository: repo, attestation: { source, workflow, ref: "refs/heads/experiment" } } },
  // An odd name on the image, and papers that are perfectly in order.
  { id: "odd", image: { repository: `${repo}-decoy`, attestation: { source, workflow, ref } } },
  { id: "fork", image: { repository: repo, attestation: { source: "https://github.com/someone/provenance-gate", workflow, ref } } },
];

/** A shuffled round. The first one is never the easy yes. */
export function deal(random: () => number): Visitor[] {
  const out = [...VISITORS];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  if (out[0].id === "own") out.push(out.shift()!);
  return out;
}

/** How many would get past a check that only wants a genuine signature. */
export const fooled = (visitors: Visitor[]) => visitors.filter(({ image }) => image.attestation && !admit(image, WANT).admitted).length;
