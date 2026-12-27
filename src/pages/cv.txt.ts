import { person, projects, experience, upstream } from "../data/site";
import { profile, nxp, tttech, skills, lines } from "../data/cv";

const WIDTH = 78;

/** Wrap a paragraph to the terminal, with a hanging indent. */
function wrap(text: string, first = "", rest = first): string {
  const out: string[] = [];
  let line = first;
  let empty = true;
  for (const word of text.split(" ")) {
    if (!empty && line.length + word.length + 1 > WIDTH) {
      out.push(line);
      line = rest;
      empty = true;
    }
    line += (empty ? "" : " ") + word;
    empty = false;
  }
  return [...out, line].join("\n");
}

const head = (title: string) => `\n${title}\n${"-".repeat(title.length)}`;
const when = (d: string) => d.replace(" - ", " to ").replace("Present", "now");
const job = (i: number, points: string[]) =>
  [`${experience[i].company}, ${experience[i].role}`, `  ${when(experience[i].dates)}`, ...points.map((p) => wrap(p, "  * ", "    ")), ""].join("\n");

export const GET = () =>
  new Response(
    [
      person.name,
      "Software engineer, Barcelona. Open to remote.",
      "",
      person.email,
      person.github,
      person.linkedin,
      "",
      wrap(profile),
      head("Experience"),
      job(0, nxp),
      job(1, tttech).trimEnd(),
      head("Projects"),
      ...projects.map((p) => `${p.name}\n${wrap(lines[p.slug], "  ")}\n  ${p.repo}`),
      head("Merged open source work"),
      ...upstream.items.map((pr) => `${wrap(`${pr.org}/${pr.project} #${pr.number}: ${pr.title}`, "* ", "  ")}\n  ${pr.url}`),
      head("Education"),
      `Computer Engineering degree, EPSEVG, UPC\n  ${when(experience[2].dates)}`,
      head("Skills"),
      ...skills.map((s) => wrap(s.items.join(", "), `${`${s.title}:`.padEnd(16)}`, " ".repeat(16))),
      "",
    ].join("\n"),
    { headers: { "content-type": "text/plain; charset=utf-8" } },
  );
