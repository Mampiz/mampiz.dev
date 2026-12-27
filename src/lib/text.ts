/** Escape, then turn `backticks` into code and *asterisks* into emphasis. */
export const richText = (input: string): string =>
  input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/`([^`]+)`/g, '<code class="rounded-[3px] bg-surface-2 px-1 font-mono text-[0.88em]">$1</code>')
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");
