// The English text is the key; vi.js holds the Vietnamese. {0}, {1}… are filled from the arguments.
import VI from "./data/vi.js";

let lang = "en";
export const getLang = () => lang;
export const setLang = (l) => (lang = l === "vi" ? "vi" : "en");

export const t = (text, ...args) => {
  const s = lang === "vi" ? VI[text] ?? text : text;
  return args.length ? s.replace(/\{(\d)\}/g, (_, i) => args[i]) : s;
};

// Kept in the browser; the page reloads because the steps already hold their text.
const KEY = "algorithm-visualizer:lang";
export function loadLang() {
  let saved = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    // storage blocked by the browser
  }
  setLang(saved ?? navigator.language.slice(0, 2));
  document.documentElement.lang = lang;
}
export function saveLang(l) {
  try {
    localStorage.setItem(KEY, l);
  } catch {
    return;
  }
  location.reload();
}
