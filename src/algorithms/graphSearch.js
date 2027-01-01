// Graph search algorithms. Each one returns a list of snapshot steps for the visualizer;
// a step's tag names the pseudocode line behind it (see data/pseudocode.js).

import { fmt } from "../utils/format.js";
import { t } from "../i18n.js";

export function buildGraph(nodes, edges, { directed, weighted }) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const adj = new Map(nodes.map((n) => [n.id, []]));
  const label = (id) => byId.get(id)?.label ?? "?";

  for (const e of edges) {
    if (!adj.has(e.from) || !adj.has(e.to)) continue;
    const w = weighted ? e.weight : 1;
    adj.get(e.from).push({ to: e.to, w, edgeId: e.id });
    if (!directed) adj.get(e.to).push({ to: e.from, w, edgeId: e.id });
  }
  for (const list of adj.values()) list.sort((a, b) => label(a.to).localeCompare(label(b.to)));

  // A* heuristic: straight-line distance scaled by the smallest weight/length ratio of any
  // edge, so it never overestimates the real cost (admissible and consistent).
  let ratio = Infinity;
  for (const e of edges) {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!a || !b) continue;
    const len = Math.hypot(a.x - b.x, a.y - b.y);
    if (len > 0) ratio = Math.min(ratio, (weighted ? e.weight : 1) / len);
  }
  if (!Number.isFinite(ratio)) ratio = 0;
  const h = (id, target) => {
    const a = byId.get(id);
    const b = byId.get(target);
    return Math.hypot(a.x - b.x, a.y - b.y) * ratio;
  };

  return { adj, label, h };
}

function makeRecorder() {
  const steps = [];
  const record = (state) =>
    steps.push({
      current: null,
      activeEdge: null,
      visited: [],
      frontier: [],
      treeEdges: [],
      path: [],
      pathEdges: [],
      dist: null,
      parent: null,
      message: "",
      tag: null,
      ...state,
    });
  return { steps, record };
}

const treeOf = (parent) => [...parent.values()].map((p) => p.edgeId);
const parentsOf = (parent) => Object.fromEntries([...parent].map(([id, p]) => [id, p.node]));

function tracePath(parent, start, target) {
  const path = [target];
  const pathEdges = [];
  let cur = target;
  while (cur !== start) {
    const p = parent.get(cur);
    if (!p) return null;
    pathEdges.push(p.edgeId);
    cur = p.node;
    path.push(cur);
  }
  return { path: path.reverse(), pathEdges };
}

function finish({ record, steps, parent, start, target, state, L, cost }) {
  if (target == null) {
    record({ ...state, message: t("Traversal complete: {0} node(s) visited.", state.visited.length) });
    return steps;
  }
  const found = tracePath(parent, start, target);
  if (!found) {
    record({ ...state, message: t("No path from {0} to {1}.", L(start), L(target)) });
    return steps;
  }
  record({
    ...state,
    ...found,
    tag: "path",
    message: t("Path found: {0} ({1}).", found.path.map(L).join(" → "), cost(found)),
  });
  return steps;
}

export function bfs(graph, start, target) {
  const { adj, label: L } = graph;
  const { steps, record } = makeRecorder();
  const discovered = new Set([start]);
  const done = new Set();
  const parent = new Map();
  const queue = [start];
  const base = () => ({ visited: [...done], frontier: [...queue], treeEdges: treeOf(parent) });

  record({ ...base(), tag: "start", message: t("Enqueue the start node {0}.", L(start)) });
  while (queue.length) {
    const u = queue.shift();
    record({ ...base(), current: u, tag: "take", message: t("Dequeue {0} and look at its neighbors.", L(u)) });
    if (u === target) {
      done.add(u);
      break;
    }
    for (const { to, edgeId } of adj.get(u)) {
      if (discovered.has(to)) {
        record({ ...base(), current: u, activeEdge: edgeId, tag: "skip", message: t("{0} was already discovered, so skip it.", L(to)) });
        continue;
      }
      discovered.add(to);
      parent.set(to, { node: u, edgeId });
      queue.push(to);
      record({
        ...base(),
        current: u,
        activeEdge: edgeId,
        tag: "discover",
        message: t("Discover {0} from {1} and enqueue it. Queue: [{2}]", L(to), L(u), queue.map(L).join(", ")),
      });
    }
    done.add(u);
  }
  return finish({
    record,
    steps,
    parent,
    start,
    target,
    L,
    state: { visited: [...done], treeEdges: treeOf(parent) },
    cost: (p) => t("{0} edge(s)", p.pathEdges.length),
  });
}

export function dfs(graph, start, target) {
  const { adj, label: L } = graph;
  const { steps, record } = makeRecorder();
  const done = new Set();
  const parent = new Map();
  const stack = [{ node: start, from: null, edgeId: null }];
  const base = () => ({
    visited: [...done],
    frontier: [...new Set(stack.map((s) => s.node))].filter((n) => !done.has(n)),
    treeEdges: treeOf(parent),
  });

  record({ ...base(), tag: "start", message: t("Push the start node {0} onto the stack.", L(start)) });
  while (stack.length) {
    const { node: u, from, edgeId } = stack.pop();
    if (done.has(u)) {
      record({ ...base(), activeEdge: edgeId, tag: "skip", message: t("Pop {0}: already visited, so skip it.", L(u)) });
      continue;
    }
    done.add(u);
    if (from !== null) parent.set(u, { node: from, edgeId });
    record({ ...base(), current: u, activeEdge: edgeId, tag: "take", message: t("Pop {0} and mark it visited.", L(u)) });
    if (u === target) break;

    const next = adj.get(u).filter((n) => !done.has(n.to));
    // Push in reverse so the alphabetically first neighbor is explored first.
    for (let i = next.length - 1; i >= 0; i--) {
      stack.push({ node: next[i].to, from: u, edgeId: next[i].edgeId });
    }
    if (next.length) {
      record({
        ...base(),
        current: u,
        tag: "discover",
        message: t("Push unvisited neighbors of {0}: {1}.", L(u), next.map((n) => L(n.to)).join(", ")),
      });
    }
  }
  return finish({
    record,
    steps,
    parent,
    start,
    target,
    L,
    state: { visited: [...done], treeEdges: treeOf(parent) },
    cost: (p) => t("{0} edge(s)", p.pathEdges.length),
  });
}

// Dijkstra (useHeuristic = false) and A* (useHeuristic = true) share the same loop.
function bestFirst(graph, start, target, useHeuristic) {
  const { adj, label: L, h } = graph;
  const { steps, record } = makeRecorder();
  const H = (id) => (useHeuristic && target != null ? h(id, target) : 0);
  const g = new Map([[start, 0]]);
  const parent = new Map();
  const done = new Set();
  const open = new Set([start]);
  const base = () => ({
    visited: [...done],
    frontier: [...open],
    treeEdges: treeOf(parent),
    dist: Object.fromEntries(g),
    parent: parentsOf(parent),
  });

  record({ ...base(), tag: "start", message: t("Set dist({0}) = 0, all other distances = ∞.", L(start)) });
  while (open.size) {
    let u = null;
    for (const id of open) {
      if (u === null || g.get(id) + H(id) < g.get(u) + H(u)) u = id;
    }
    open.delete(u);
    done.add(u);
    record({
      ...base(),
      current: u,
      tag: "take",
      message: useHeuristic
        ? t("Pick {0} with the smallest f = g + h = {1} + {2} = {3}.", L(u), fmt(g.get(u)), fmt(H(u)), fmt(g.get(u) + H(u)))
        : t("Pick {0} with the smallest distance {1}.", L(u), fmt(g.get(u))),
    });
    if (u === target) break;

    for (const { to, w, edgeId } of adj.get(u)) {
      if (done.has(to)) continue;
      const nd = g.get(u) + w;
      if (!g.has(to) || nd < g.get(to)) {
        const old = g.has(to) ? fmt(g.get(to)) : "∞";
        g.set(to, nd);
        parent.set(to, { node: u, edgeId });
        open.add(to);
        record({
          ...base(),
          current: u,
          activeEdge: edgeId,
          tag: "discover",
          message: t("Relax {0} → {1}: dist({1}) {2} → {3}.", L(u), L(to), old, fmt(nd)),
        });
      } else {
        record({
          ...base(),
          current: u,
          activeEdge: edgeId,
          tag: "skip",
          message: t("{0} → {1}: {2} ≥ {3}, no improvement.", L(u), L(to), fmt(nd), fmt(g.get(to))),
        });
      }
    }
  }
  return finish({
    record,
    steps,
    parent,
    start,
    target,
    L,
    state: { visited: [...done], treeEdges: treeOf(parent), dist: Object.fromEntries(g), parent: parentsOf(parent) },
    cost: () => t("total cost {0}", fmt(g.get(target))),
  });
}

export const dijkstra = (graph, start, target) => bestFirst(graph, start, target, false);
export const astar = (graph, start, target) => bestFirst(graph, start, target, true);

// Prim keeps, for every node outside the tree, the lightest edge that would connect it.
export function prim(graph, start) {
  const { adj, label: L } = graph;
  const { steps, record } = makeRecorder();
  const key = new Map([[start, 0]]);
  const parent = new Map();
  const done = new Set();
  const open = new Set([start]);
  const base = () => ({
    visited: [...done],
    frontier: [...open],
    treeEdges: treeOf(parent),
    dist: Object.fromEntries(key),
    parent: parentsOf(parent),
  });

  record({ ...base(), tag: "start", message: t("Start the tree at {0}: key({0}) = 0, all other keys = ∞.", L(start)) });
  while (open.size) {
    let u = null;
    for (const id of open) if (u === null || key.get(id) < key.get(u)) u = id;
    open.delete(u);
    done.add(u);
    const p = parent.get(u);
    record({
      ...base(),
      current: u,
      activeEdge: p?.edgeId ?? null,
      tag: "take",
      message: p ? t("Add {0} to the tree through {1}, weight {2}.", L(u), L(p.node), fmt(key.get(u))) : t("Take {0}, the first node of the tree.", L(u)),
    });
    for (const { to, w, edgeId } of adj.get(u)) {
      if (done.has(to)) continue;
      const old = key.get(to);
      if (old === undefined || w < old) {
        key.set(to, w);
        parent.set(to, { node: u, edgeId });
        open.add(to);
        record({ ...base(), current: u, activeEdge: edgeId, tag: "discover", message: t("{0} – {1} is lighter: key({1}) {2} → {3}.", L(u), L(to), old === undefined ? "∞" : fmt(old), fmt(w)) });
      } else {
        record({ ...base(), current: u, activeEdge: edgeId, tag: "skip", message: t("{0} – {1} weighs {2}, not less than key({1}) = {3}.", L(u), L(to), fmt(w), fmt(old)) });
      }
    }
  }
  const total = [...done].reduce((sum, id) => sum + key.get(id), 0);
  const missing = adj.size - done.size;
  record({
    ...base(),
    pathEdges: treeOf(parent),
    tag: "path",
    message: t("Minimum spanning tree: {0} edge(s), total weight {1}.", parent.size, fmt(total)) + (missing ? " " + t("{0} node(s) cannot be reached from {1}.", missing, L(start)) : ""),
  });
  return steps;
}

// Kruskal goes through the edges from light to heavy and keeps those that join two trees.
export function kruskal(graph) {
  const { adj, label: L } = graph;
  const { steps, record } = makeRecorder();
  const root = new Map([...adj.keys()].map((id) => [id, id]));
  const find = (id) => {
    while (root.get(id) !== id) id = root.get(id);
    return id;
  };
  const all = new Map();
  for (const [from, list] of adj) for (const { to, w, edgeId } of list) if (!all.has(edgeId)) all.set(edgeId, { id: edgeId, from, to, w });
  const name = (e) => [L(e.from), L(e.to)].sort((a, b) => a.localeCompare(b)).join(" – ");
  const edges = [...all.values()].sort((a, b) => a.w - b.w || name(a).localeCompare(name(b)));
  const kept = [];
  const joined = new Set();
  let total = 0;
  const base = (from) => ({ treeEdges: [...kept], visited: [...joined], queue: edges.slice(from).map((e) => ({ id: e.id, name: name(e), w: e.w })) });

  record({ ...base(0), tag: "start", message: t("Sort the edges by weight. Every node is a tree of its own.") });
  for (const [i, e] of edges.entries()) {
    if (kept.length === adj.size - 1) break;
    record({ ...base(i), activeEdge: e.id, edgeName: name(e), tag: "take", message: t("Next lightest edge: {0}, weight {1}.", name(e), fmt(e.w)) });
    const a = find(e.from);
    const b = find(e.to);
    if (a === b) {
      record({ ...base(i + 1), activeEdge: e.id, tag: "skip", message: t("{0} and {1} are already connected, so {2} would close a cycle. Skip it.", L(e.from), L(e.to), name(e)) });
      continue;
    }
    root.set(a, b);
    kept.push(e.id);
    joined.add(e.from).add(e.to);
    total += e.w;
    record({ ...base(i + 1), activeEdge: e.id, tag: "discover", message: t("{0} joins two separate trees. Keep it, total {1}.", name(e), fmt(total)) });
  }
  const trees = adj.size - kept.length;
  record({
    ...base(edges.length),
    pathEdges: [...kept],
    tag: "path",
    message: trees > 1 ? t("The graph is not connected: {0} trees, {1} edge(s), total weight {2}.", trees, kept.length, fmt(total)) : t("Minimum spanning tree: {0} edge(s), total weight {1}.", kept.length, fmt(total)),
  });
  return steps;
}

export const GRAPH_ALGORITHMS = {
  bfs: { name: "BFS", run: bfs, frontier: "Queue" },
  dfs: { name: "DFS", run: dfs, frontier: "Stack" },
  dijkstra: { name: "Dijkstra", run: dijkstra, frontier: "Priority queue", weights: true },
  astar: { name: "A*", run: astar, frontier: "Open set", weights: true },
  prim: { name: "Prim", run: prim, frontier: "Priority queue", weights: true, mst: true },
  kruskal: { name: "Kruskal", run: kruskal, frontier: "Sorted edges", weights: true, mst: true },
};
