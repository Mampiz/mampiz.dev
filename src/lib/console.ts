/**
 * The terminal in the hero: a few kubectl commands against the drawing. Pure,
 * so it can be tested. It returns what to print and what should happen.
 */
export type Named = { id: number; name: string; down: boolean };
export type View = { wanted: number; standing: number; buildings: Named[]; projects: { slug: string; home: string }[] };
export type Effect =
  | { do: "knock"; ids: number[] }
  | { do: "knock-all" }
  | { do: "open"; slug: string }
  | { do: "light"; name: "light" | "dark" }
  | { do: "cv" | "fireworks" | "clear" | "close" };
export type Reply = { lines: string[]; effect?: Effect };

/** "La Pedrera" becomes "la-pedrera", the way Kubernetes likes its names. */
export const kebab = (name: string) =>
  name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const table = (rows: string[][]) => {
  const widths = rows[0].map((_, i) => Math.max(...rows.map((row) => row[i].length)));
  return rows.map((row) => row.map((cell, i) => (i === row.length - 1 ? cell : cell.padEnd(widths[i] + 2))).join(""));
};

const HELP = [
  "kubectl get blocks             what is standing",
  "kubectl get projects           what I built, and where it lives",
  "kubectl delete block NAME      knock one building down",
  "kubectl delete blocks --all    you asked for it",
  "open PROJECT                   go to a project",
  "day, night, fireworks, cv, clear, exit",
];

const BLOCKS = /^(blocks?|buildings?|bl)$/;
const PROJECTS = /^(projects?|webapps?)$/;

export function run(input: string, view: View): Reply {
  const words = input.trim().split(/\s+/).filter(Boolean);
  if (words[0] === "k" || words[0] === "kubectl") {
    words.shift();
    if (!words.length) return { lines: HELP };
  }
  // kubectl also accepts block/la-pedrera.
  const [verb = "", kind = "", ...rest] = words.flatMap((w) => (/^[a-z]+\/[\w-]+$/i.test(w) ? w.split("/") : [w])).map((w) => w.toLowerCase());
  const owned = (name: string) => view.projects.find((p) => p.slug === name || kebab(p.home) === name);

  switch (verb) {
    case "":
      return { lines: [] };
    case "help":
    case "ls":
      return { lines: HELP };
    case "clear":
      return { lines: [], effect: { do: "clear" } };
    case "exit":
    case "close":
      return { lines: [], effect: { do: "close" } };
    case "day":
      return { lines: ["Good morning."], effect: { do: "light", name: "light" } };
    case "night":
      return { lines: ["Lights on. There is a queue at Razzmatazz."], effect: { do: "light", name: "dark" } };
    case "fireworks":
      return { lines: ["It must be Sant Joan somewhere."], effect: { do: "fireworks" } };
    case "cv":
      return { lines: ["Opening the CV."], effect: { do: "cv" } };
    case "open": {
      const project = owned(kind);
      return project
        ? { lines: [`Opening ${project.slug}.`], effect: { do: "open", slug: project.slug } }
        : { lines: [`No project called "${kind}". Try: ${view.projects.map((p) => p.slug).join(", ")}`] };
    }
    case "get":
      if (BLOCKS.test(kind))
        return {
          lines: [
            ...table([["NAME", "STATUS"], ...view.buildings.map((b) => [kebab(b.name), b.down ? "Rebuilding" : "Running"])]),
            `${view.standing} of ${view.wanted} blocks standing, counting the ones without a name.`,
          ],
        };
      if (PROJECTS.test(kind)) return { lines: table([["NAME", "LIVES IN"], ...view.projects.map((p) => [p.slug, p.home])]) };
      return { lines: [`error: the server doesn't have a resource type "${kind}". Try blocks or projects.`] };
    case "delete": {
      if (PROJECTS.test(kind) || owned(rest[0] ?? kind))
        return { lines: ["Error from server (Forbidden): projects are protected. That one took months."] };
      if (!BLOCKS.test(kind)) return { lines: ["Usage: kubectl delete block NAME, or kubectl delete blocks --all"] };
      if (rest.includes("--all")) return { lines: ["All of them. Now watch."], effect: { do: "knock-all" } };
      const found = view.buildings.find((b) => kebab(b.name) === rest[0]);
      if (!rest[0]) return { lines: ["Which one? kubectl get blocks lists the names."] };
      if (!found) return { lines: [`Error from server (NotFound): blocks "${rest[0]}" not found`] };
      if (found.down) return { lines: [`${found.name} is already down. Give it a second.`] };
      return { lines: [`block "${kebab(found.name)}" deleted. It will be back.`], effect: { do: "knock", ids: [found.id] } };
    }
    default:
      return { lines: [`${verb}: command not found. Type help.`] };
  }
}
