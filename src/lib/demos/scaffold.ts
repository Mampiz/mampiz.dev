/**
 * The provisioning flow of idp-backstage: the repository first, the cluster
 * second, and every step safe to run again. Patterns come from template.yaml.
 */
export const NAME = /^[a-z0-9]([-a-z0-9]*[a-z0-9])?$/;
export const IMAGE = /^\S+(:(?!latest$)[\w][\w.-]*|@sha256:[a-f0-9]{64})$/;

export type Request = { name: string; image: string };
export type World = { repos: Map<string, "incomplete" | "managed">; apps: Map<string, string> };
export type Outcome = { status: 201 | 207 | 400; lines: string[]; problems: Partial<Record<keyof Request, string>> };

export function validate({ name, image }: Request): Outcome["problems"] {
  const problems: Outcome["problems"] = {};
  if (!NAME.test(name) || name.length > 63)
    problems.name = "Use lowercase letters, digits and hyphens, with no hyphen at either end.";
  if (!IMAGE.test(image)) problems.image = "Give the image an explicit tag, such as nginx:1.27-alpine.";
  return problems;
}

export function scaffold(req: Request, world: World, clusterUp: boolean): Outcome {
  const problems = validate(req);
  if (Object.keys(problems).length) return { status: 400, lines: [], problems };

  const lines: string[] = [];
  if (world.repos.has(req.name)) lines.push(`Repository ${req.name} already exists, reusing it`);
  else lines.push(`Repository ${req.name} created, with CI, Dockerfile and health endpoints`);

  if (!clusterUp) {
    world.repos.set(req.name, "incomplete");
    lines.push("Cluster refused the WebApp. Repository kept and tagged idp-provisioning-incomplete");
    return { status: 207, lines, problems };
  }

  lines.push(`WebApp idp-apps/${req.name} ${world.apps.has(req.name) ? "is up to date" : "applied to the cluster"}`);
  world.apps.set(req.name, req.image);
  world.repos.set(req.name, "managed");
  lines.push("Registered in the catalog");
  return { status: 201, lines, problems };
}
