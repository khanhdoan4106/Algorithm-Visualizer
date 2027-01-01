// A graph as a short text for the address bar, for example
//   A.80.220_B.220.90~0.1.4~uw~0.1~bfs
// nodes (label.x.y) ~ edges (from.to.weight, by node position) ~ flags ~ start.target ~ algorithm
import { CANVAS } from "../data/demoGraph.js";

export function encodeGraph({ nodes, edges, directed, weighted, startId, targetId, algo }) {
  const pos = new Map(nodes.map((n, i) => [n.id, i]));
  return [
    nodes.map((n) => `${n.label}.${n.x}.${n.y}`).join("_"),
    edges.map((e) => `${pos.get(e.from)}.${pos.get(e.to)}.${e.weight}`).join("_"),
    (directed ? "d" : "u") + (weighted ? "w" : "n"),
    `${pos.get(startId) ?? ""}.${pos.get(targetId) ?? ""}`,
    algo,
  ].join("~");
}

// Returns null for anything that is not a valid graph, since links can be edited or cut short.
export function decodeGraph(text, algorithms) {
  const parts = text.split("~");
  if (parts.length !== 5) return null;
  const [nodeText, edgeText, flags, ends, algo] = parts;
  const list = (s) => (s ? s.split("_") : []);
  const { width, height, radius, maxNodes } = CANVAS;
  const int = (s, lo, hi) => (/^\d{1,4}$/.test(s ?? "") && Number(s) >= lo && Number(s) <= hi ? Number(s) : NaN);

  const nodes = list(nodeText).map((s, i) => {
    const [label, x, y] = s.split(".");
    return { id: i + 1, label, x: int(x, radius, width - radius), y: int(y, radius, height - radius) };
  });
  const labels = new Set(nodes.map((n) => n.label));
  if (nodes.length > maxNodes || labels.size !== nodes.length) return null;
  if (nodes.some((n) => !/^[A-Z]\d{0,2}$/.test(n.label) || !(n.x + n.y))) return null;

  const directed = flags[0] === "d";
  const seen = new Set();
  const edges = [];
  for (const [i, s] of list(edgeText).entries()) {
    const [a, b, w] = s.split(".");
    const edge = {
      id: 100 + i,
      from: int(a, 0, nodes.length - 1) + 1,
      to: int(b, 0, nodes.length - 1) + 1,
      weight: int(w, 0, 99),
    };
    if (Number.isNaN(edge.from + edge.to + edge.weight) || edge.from === edge.to) return null;
    const key = `${edge.from}-${edge.to}`;
    if (seen.has(key) || (!directed && seen.has(`${edge.to}-${edge.from}`))) return null;
    seen.add(key);
    edges.push(edge);
  }
  const [s, t] = ends.split(".").map((v) => int(v, 0, nodes.length - 1) + 1);
  return {
    nodes,
    edges,
    directed,
    weighted: flags[1] !== "n",
    startId: s || null,
    targetId: t || null,
    algo: algorithms.includes(algo) ? algo : algorithms[0],
  };
}

// An undirected graph has one edge per pair: keep the lighter of A→B and B→A.
export function mergeOpposite(edges) {
  return edges.filter(
    (e) =>
      !edges.some(
        (o) => o.from === e.to && o.to === e.from && (o.weight < e.weight || (o.weight === e.weight && o.id < e.id))
      )
  );
}
