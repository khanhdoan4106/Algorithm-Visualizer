// Colours used inside SVG / inline styles (Tailwind classes cannot reach these).
// They point at the CSS variables in index.css, so they follow the light and dark theme.

export const PAPER = "rgb(var(--paper))";
export const INK = "rgb(var(--ink))";
export const GRAPHITE = "rgb(var(--graphite))";
export const MUTED = "rgb(var(--muted))";
export const RULE = "rgb(var(--rule))";
export const REDPEN = "rgb(var(--redpen))";
// The highlighter and the text on it stay the same in both themes.
export const HIGHLIGHT = "#ffd84d";
export const MARKED = "#1b1d22";

// One fixed colour per algorithm, reused by every chart on the Comparison page.
// The order was checked so that neighbours stay apart for colour-blind readers.
export const SORT_COLORS = {
  "Bubble Sort": "#257de0",
  "Selection Sort": "#f47230",
  "Insertion Sort": "#00b894",
  "Merge Sort": "#f2a600",
  "Quick Sort": "#ee7fac",
  "Heap Sort": "#008a17",
};
export const GRAPH_COLORS = { BFS: "rgb(var(--bfs))", DFS: REDPEN };
