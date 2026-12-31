// Quiz mode: at some steps the reader has to say what the algorithm does next.
import { fmt } from "../utils/format.js";
import { t } from "../i18n.js";

// The question to ask at steps[i], or null. `accepted` holds every right node, since
// nodes with an equal key may come out in any order; `answer` is the one this run takes.
export function questionAt(steps, i, { graph, algo, target }) {
  const step = steps[i];
  const next = steps[i + 1];
  if (!next) return null;
  const L = graph.label;

  if (algo === "kruskal") {
    if (step.tag !== "take") return null;
    const joins = next.tag === "discover";
    return { kind: "choice", text: t("Does Kruskal keep edge {0}?", step.edgeName), options: [t("Keep it"), t("Skip it")], answer: joins ? t("Keep it") : t("Skip it"), why: next.message };
  }

  // A choice between fewer than two nodes is not a question.
  if (next.tag !== "take" || step.frontier.length < 2) return null;
  const answer = next.current;
  const key = (id) => step.dist[id] + (algo === "astar" && target != null ? graph.h(id, target) : 0);
  const accepted = step.dist ? step.frontier.filter((id) => Math.abs(key(id) - key(answer)) < 1e-9) : [answer];
  const why = {
    bfs: t("{0} has waited in the queue the longest.", L(answer)),
    dfs: t("{0} was pushed last, so it is on top of the stack.", L(answer)),
    dijkstra: t("{0} has the smallest distance, {1}.", L(answer), step.dist && fmt(step.dist[answer])),
    prim: t("{0} has the lightest edge to the tree, {1}.", L(answer), step.dist && fmt(step.dist[answer])),
    astar: t("{0} has the smallest g + h, {1}.", L(answer), step.dist && fmt(key(answer))),
  }[algo];
  return { kind: "node", text: algo === "prim" ? t("Which node does the tree take next?") : t("Which node does the search take next?"), options: [...step.frontier].sort((a, b) => L(a).localeCompare(L(b))), answer, accepted, why };
}
