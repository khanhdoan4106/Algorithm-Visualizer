// Light or dark: the saved choice, otherwise what the system asks for.
const KEY = "algorithm-visualizer:theme";

export const getTheme = () => document.documentElement.dataset.theme;

export function loadTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    // storage blocked by the browser
  }
  document.documentElement.dataset.theme = saved ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
}

export function saveTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // the choice then lasts until the page is closed
  }
}
