/** What the games share: the words on top, the one button, and the comparison at the end. */
export type Bar = { name: string; value: number; text: string };

export function stage(id: string) {
  const root = document.querySelector<HTMLElement>(`[data-game="${id}"]`);
  if (!root) return null;
  const find = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const [title, text, go, bars] = [find("[data-g-title]"), find("[data-g-text]"), find<HTMLButtonElement>("[data-g-go]"), find("[data-g-bars]")];
  let next = () => {};
  let held = false;
  go.addEventListener("click", () => next());
  const put = (el: HTMLElement, line: string) => el.textContent !== line && (el.textContent = line);
  return {
    root,
    find,
    say(head: string, body: string) {
      put(title, head);
      put(text, body);
    },
    /** The button says what happens next. Without a label it waits. */
    then(label: string | null, action: () => void = () => {}) {
      // Whoever pressed it from the keyboard finds it again when it comes back.
      if (label === null) held ||= document.activeElement === go;
      go.style.visibility = label === null ? "hidden" : "";
      if (label !== null) {
        go.textContent = label;
        if (held && document.activeElement === document.body) go.focus({ preventScroll: true });
        held = false;
      }
      next = action;
    },
    compare(rows: Bar[]) {
      const top = Math.max(...rows.map((r) => r.value), 1e-9);
      bars.replaceChildren(
        ...rows.map((r) => {
          const row = document.createElement("p");
          const [name, track, fill, value] = ["b", "i", "u", "span"].map((t) => document.createElement(t));
          name.textContent = r.name;
          value.textContent = r.text;
          fill.style.width = `${(r.value / top) * 100}%`;
          track.append(fill);
          row.append(name, track, value);
          return row;
        }),
      );
    },
  };
}
export const secs = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
