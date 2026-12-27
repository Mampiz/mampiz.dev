/// <reference types="astro/client" />

interface Window {
  /** Defined inline in Layout.astro, before the first paint. */
  setLight(name: "light" | "dark"): void;
}
