// The table an exam asks for: one row per round of the main loop, filled in as the steps go by.
import { fmt } from "../utils/format.js";
import { t } from "../i18n.js";

export function traceTable(steps, upTo, { nodes, label, frontier }) {
  const withDist = Boolean(steps[0].dist);
  const cell = (s, id) => {
    if (s.dist[id] === undefined) return "∞";
    const p = s.parent[id];
    return fmt(s.dist[id]) + (p === undefined ? "" : `, ${label(p)}`);
  };
  const header = [t("Round"), t("Take"), ...(withDist ? nodes.map((n) => n.label) : [t(frontier), t("Finished")])];
  const rows = [];
  for (let i = 0; i <= upTo; i++) {
    const s = steps[i];
    if (s.tag === "take" || i === 0) rows.push(null);
    if (s.tag === "path" || s.tag === null) continue;
    const round = rows.length - 1;
    const taken = s.current ?? rows[round]?.taken ?? null;
    const cells = withDist
      ? nodes.map((n) => (s.visited.includes(n.id) && n.id !== taken ? "" : cell(s, n.id)))
      : [s.frontier.map(label).join(" "), s.visited.map(label).join(" ")];
    rows[round] = { taken, cells: [String(round), taken === null ? "" : label(taken), ...cells], mark: withDist ? 2 + nodes.findIndex((n) => n.id === taken) : 1 };
  }
  return { header, rows };
}

export const toMarkdown = ({ header, rows }) =>
  [header, header.map(() => "---"), ...rows.map((r) => r.cells.map((c, i) => (i === r.mark && c && r.taken !== null ? `**${c}**` : c)))]
    .map((r) => `| ${r.join(" | ")} |`)
    .join("\n");
