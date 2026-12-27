/**
 * The admission decision of provenance-gate. Order and wording follow
 * internal/admission/handler.go and internal/provenance/identity.go. The
 * signature check itself needs Sigstore, so each image carries what that check
 * would have observed.
 */
export type Observed = { source: string; workflow: string; ref: string };
export type Image = { repository: string; attestation: Observed | null };
export type Identity = Observed & { repositories: string[] };

export type Check = { label: string; result: "pass" | "fail" | "skipped" };
export type Verdict = { admitted: boolean; checks: Check[]; reason: string };

export function admit(image: Image, want: Identity): Verdict {
  const labels = [
    "Image repository is covered",
    "Signed by the trusted builder",
    "Built from this service's repository",
    "Built by this service's workflow",
    "Built from the right branch",
  ];
  const got = image.attestation;
  const tests: [boolean, string][] = [
    [
      want.repositories.includes(image.repository),
      `image is from repository "${image.repository}", which this BuildIdentity does not cover`,
    ],
    [got !== null, "there is no provenance attestation on this image"],
    [
      got?.source === want.source,
      `image was built from "${got?.source}", but this workload may only run images built from "${want.source}"`,
    ],
    [
      got?.workflow === want.workflow,
      `image was built by workflow "${got?.workflow}", but this workload requires "${want.workflow}"`,
    ],
    [
      got?.ref === want.ref,
      `image was built from ref "${got?.ref}", but this workload requires "${want.ref}"`,
    ],
  ];
  const failed = tests.findIndex(([ok]) => !ok);
  return {
    admitted: failed === -1,
    checks: labels.map((label, i) => ({
      label,
      result: failed === -1 || i < failed ? "pass" : i === failed ? "fail" : "skipped",
    })),
    reason:
      failed === -1
        ? "every image is built by the identity declared in the BuildIdentity"
        : tests[failed][1],
  };
}
