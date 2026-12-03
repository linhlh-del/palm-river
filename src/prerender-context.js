import { createContext } from "react";

export const PrerenderDataContext = createContext(null);

let cachedArticles;

export function getInitialArticles() {
  if (typeof document === "undefined") return null;
  if (cachedArticles !== undefined) return cachedArticles;
  const el = document.getElementById("__PRERENDER_DATA__");
  if (!el) {
    cachedArticles = null;
    return null;
  }
  try {
    const parsed = JSON.parse(el.textContent || "null");
    cachedArticles = Array.isArray(parsed?.articles) ? parsed.articles : null;
  } catch {
    cachedArticles = null;
  }
  return cachedArticles;
}
