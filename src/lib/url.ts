const base = import.meta.env.BASE_URL.replace(/\/+$/, "");

/** Prefix a public/ asset with the deploy base path. */
export function asset(path: string): string {
  return `${base}/${path.replace(/^\/+/, "")}`;
}

export const siteBase = base;
