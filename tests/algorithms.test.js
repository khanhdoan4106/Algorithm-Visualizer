// Run: npm test
import test from "node:test";
import assert from "node:assert/strict";
import { recordSort, countSort, SORT_ALGORITHMS } from "../src/algorithms/sorting.js";
import { buildGraph, GRAPH_ALGORITHMS } from "../src/algorithms/graphSearch.js";
import { bfsStats, dfsStats } from "../src/algorithms/benchmark.js";
import { ARRAY_CASES, generateArray, parseArray } from "../src/generators/arrayGenerator.js";
import { randomGraph, randomLargeGraph } from "../src/generators/graphGenerator.js";
import { DEMO_GRAPH } from "../src/data/demoGraph.js";
import { GRAPH_PSEUDOCODE, SORT_PSEUDOCODE } from "../src/data/pseudocode.js";
import { questionAt } from "../src/algorithms/quiz.js";
import { toMarkdown, traceTable } from "../src/algorithms/trace.js";
import { decodeGraph, encodeGraph, mergeOpposite } from "../src/utils/graphLink.js";

test("every sort gives a sorted array for every input case", () => {
  for (const key of Object.keys(SORT_ALGORITHMS)) {
    for (const kind of Object.keys(ARRAY_CASES)) {
      for (const n of [2, 3, 17, 60]) {
        const input = generateArray(n, kind);
        const steps = recordSort(key, input);
        const last = steps.at(-1);
        assert.deepEqual(last.array, [...input].sort((a, b) => a - b), `${key} ${kind} ${n}`);
        assert.equal(last.sorted.length, n);
        const counted = countSort(key, input);
        assert.deepEqual([counted.comparisons, counted.swaps], [last.comparisons, last.swaps]);
      }
    }
  }
});

// Bars drawn black ("in final place") must never move again.
test("a position marked sorted keeps its value", () => {
  for (const key of Object.keys(SORT_ALGORITHMS)) {
    const steps = recordSort(key, generateArray(25, "random"));
    const final = steps.at(-1).array;
    for (const s of steps) for (const i of s.sorted) assert.equal(s.array[i], final[i], key);
  }
});

function allPairs(nodes, edges, { directed, weighted }) {
  const d = new Map(nodes.map((a) => [a.id, new Map(nodes.map((b) => [b.id, a === b ? 0 : Infinity]))]));
  for (const e of edges) {
    const w = weighted ? e.weight : 1;
    d.get(e.from).set(e.to, Math.min(w, d.get(e.from).get(e.to)));
    if (!directed) d.get(e.to).set(e.from, Math.min(w, d.get(e.to).get(e.from)));
  }
  for (const k of d.keys()) for (const i of d.keys()) for (const j of d.keys())
    d.get(i).set(j, Math.min(d.get(i).get(j), d.get(i).get(k) + d.get(k).get(j)));
  return d;
}

test("searches agree with Floyd-Warshall on random graphs", () => {
  for (let round = 0; round < 400; round++) {
    const { nodes, edges } = randomGraph(2 + (round % 11));
    const opts = { directed: round % 2 === 0, weighted: round % 3 !== 0 };
    const graph = buildGraph(nodes, edges, opts);
    const cost = allPairs(nodes, edges, opts);
    const hops = allPairs(nodes, edges, { ...opts, weighted: false });
    const start = nodes[0].id;
    const target = nodes.at(-1).id;
    const weightOf = (ids) => ids.reduce((s, id) => s + (opts.weighted ? edges.find((e) => e.id === id).weight : 1), 0);
    for (const [key, { run, mst }] of Object.entries(GRAPH_ALGORITHMS)) {
      if (mst) continue;
      const end = run(graph, start, target).at(-1);
      const reachable = Number.isFinite(cost.get(start).get(target));
      assert.equal(end.path.length > 0, reachable, key);
      if (reachable) {
        if (key === "bfs") assert.equal(end.pathEdges.length, hops.get(start).get(target));
        if (key === "dijkstra" || key === "astar") assert.equal(weightOf(end.pathEdges), cost.get(start).get(target), key);
      }
      const all = run(graph, start, null).at(-1);
      assert.equal(all.visited.length, [...cost.get(start).values()].filter(Number.isFinite).length, key);
    }
  }
});

// Reference answer: drop edges from heavy to light while the graph stays as connected as before.
function reverseDelete(nodes, edges) {
  const components = (es) => {
    const group = new Map(nodes.map((n) => [n.id, n.id]));
    for (const e of es) {
      const [a, b] = [group.get(e.from), group.get(e.to)];
      if (a !== b) for (const [id, g] of group) if (g === a) group.set(id, b);
    }
    return new Set(group.values()).size;
  };
  const want = components(edges);
  let kept = [...edges];
  for (const e of [...edges].sort((a, b) => b.weight - a.weight)) {
    const without = kept.filter((x) => x !== e);
    if (components(without) === want) kept = without;
  }
  return { weight: kept.reduce((s, e) => s + e.weight, 0), count: kept.length, components: want };
}

test("Prim and Kruskal find a minimum spanning tree", () => {
  for (let round = 0; round < 300; round++) {
    const { nodes, edges } = randomGraph(2 + (round % 11));
    const cut = round % 3 ? edges : edges.filter((_, i) => i % 2); // often not connected
    const graph = buildGraph(nodes, cut, { directed: false, weighted: true });
    const best = reverseDelete(nodes, cut);
    const weightOf = (ids) => ids.reduce((s, id) => s + cut.find((e) => e.id === id).weight, 0);
    const k = GRAPH_ALGORITHMS.kruskal.run(graph).at(-1);
    assert.deepEqual([weightOf(k.pathEdges), k.pathEdges.length], [best.weight, best.count]);
    if (best.components > 1) continue;
    const p = GRAPH_ALGORITHMS.prim.run(graph, nodes[0].id).at(-1);
    assert.deepEqual([weightOf(p.pathEdges), p.pathEdges.length], [best.weight, best.count]);
  }
});

test("quiz: the step the algorithm takes is always an accepted answer", () => {
  let asked = 0;
  for (let round = 0; round < 60; round++) {
    const { nodes, edges } = randomGraph(6 + (round % 7));
    const graph = buildGraph(nodes, edges, { directed: false, weighted: true });
    const target = round % 2 ? nodes.at(-1).id : null;
    for (const [algo, { run }] of Object.entries(GRAPH_ALGORITHMS)) {
      const steps = run(graph, nodes[0].id, target);
      steps.forEach((s, i) => {
        const q = questionAt(steps, i, { graph, algo, target });
        if (!q) return;
        asked++;
        assert.ok(q.options.includes(q.answer) && q.why && !/undefined|NaN/.test(q.why + q.text), q.text);
        if (q.kind === "choice") return;
        assert.ok(q.accepted.includes(q.answer) && q.options.length > 1);
        if (algo === "dijkstra") for (const id of q.options) assert.ok(s.dist[id] >= s.dist[q.answer]);
      });
    }
  }
  assert.ok(asked > 500);
});

test("the table by hand matches a worked Dijkstra example", () => {
  const graph = buildGraph(DEMO_GRAPH.nodes, DEMO_GRAPH.edges, { directed: false, weighted: true });
  const steps = GRAPH_ALGORITHMS.dijkstra.run(graph, 1, null);
  const table = traceTable(steps, steps.length - 1, { nodes: DEMO_GRAPH.nodes, label: graph.label, frontier: "" });
  assert.deepEqual(table.rows.slice(0, 4).map((r) => r.cells.join(" | ")), [
    "0 |  | 0 | ∞ | ∞ | ∞ | ∞ | ∞ | ∞ | ∞",
    "1 | A | 0 | 4, A | 2, A | ∞ | ∞ | ∞ | ∞ | ∞",
    "2 | C |  | 3, C | 2, A | 10, C | 12, C | ∞ | ∞ | ∞",
    "3 | B |  | 3, C |  | 8, B | 12, C | ∞ | ∞ | ∞",
  ]);
  assert.equal(table.rows.length, 9);
  assert.match(toMarkdown(table), /^\| Round \| Take \| A .*\n\| --- /);
});

test("large-graph statistics visit every node", () => {
  const { adj } = randomLargeGraph(2000, 4);
  assert.equal(bfsStats(adj).visited, 2000);
  assert.equal(dfsStats(adj).visited, 2000);
});

test("manual array input", () => {
  assert.deepEqual(parseArray("5, 3 8;1", 60), { array: [5, 3, 8, 1] });
  for (const bad of ["5", "1 2 x", "0 1", "1.5 2", "1000 1"]) assert.ok(parseArray(bad, 60).error, bad);
});

test("every step points at a pseudocode line, and every tagged line is used", () => {
  const check = (name, lines, steps, free) => {
    const tags = new Set(lines.map((l) => l[2]).filter(Boolean));
    const used = new Set(steps.map((s) => s.tag));
    for (const t of used) assert.ok(tags.has(t) || free.includes(t), `${name}: ${t}`);
    for (const t of tags) assert.ok(used.has(t), `${name} never shows ${t}`);
  };
  for (const key of Object.keys(SORT_ALGORITHMS)) {
    check(key, SORT_PSEUDOCODE[key], recordSort(key, [5, 2, 9, 1, 7, 3, 8, 4]), ["start", "done"]);
  }
  const graph = buildGraph(DEMO_GRAPH.nodes, DEMO_GRAPH.edges, { directed: false, weighted: true });
  for (const [key, { run }] of Object.entries(GRAPH_ALGORITHMS)) {
    const steps = [...run(graph, 1, 8), ...DEMO_GRAPH.nodes.flatMap((n) => run(graph, n.id, null))];
    check(key, GRAPH_PSEUDOCODE[key], steps, [null]);
  }
});

test("a graph survives the trip through a link", () => {
  const algos = Object.keys(GRAPH_ALGORITHMS);
  for (let round = 0; round < 200; round++) {
    const g = randomGraph(2 + (round % 11));
    const text = encodeGraph({ ...g, directed: round % 2 === 0, weighted: round % 3 === 0, startId: g.nodes[0].id, targetId: null, algo: "astar" });
    assert.equal(encodeURI(text), text);
    const back = decodeGraph(text, algos);
    assert.deepEqual(back.nodes, g.nodes);
    assert.equal(back.targetId, null);
    assert.equal(encodeGraph(back), text);
  }
  for (const bad of ["", "x", "A.1~~uw~.~bfs", "A.80.90_A.90.99~~uw~0.~bfs", "A.80.90~0.5.1~uw~0.~bfs", "<b>.80.90~~uw~0.~bfs", "A.80.90_B.99.99~0.1.4_1.0.4~uw~0.1~bfs"]) {
    assert.equal(decodeGraph(bad, algos), null, bad);
  }
});

test("switching to undirected keeps one edge per pair", () => {
  const e = (id, from, to, weight) => ({ id, from, to, weight });
  assert.deepEqual(mergeOpposite([e(1, 1, 2, 5), e(2, 2, 1, 3), e(3, 2, 3, 1), e(4, 3, 1, 2), e(5, 1, 3, 2)]).map((x) => x.id), [2, 3, 4]);
});
