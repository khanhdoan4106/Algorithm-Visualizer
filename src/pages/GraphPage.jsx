import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Move, Plus, Link, Eraser, Shuffle, RotateCcw, Trash2, Undo2, Share2 } from "lucide-react";
import Controls from "../components/Controls.jsx";
import ComplexityPanel from "../components/ComplexityPanel.jsx";
import Fold from "../components/Fold.jsx";
import Pseudocode from "../components/Pseudocode.jsx";
import FrontierStrip, { EdgeQueue } from "../components/FrontierStrip.jsx";
import Quiz from "../components/Quiz.jsx";
import QuizToggle from "../components/QuizToggle.jsx";
import TraceTable from "../components/TraceTable.jsx";
import { INK, GRAPHITE, HIGHLIGHT, MARKED, PAPER, REDPEN, MUTED } from "../data/theme.js";
import usePlayer from "../hooks/usePlayer.js";
import { buildGraph, GRAPH_ALGORITHMS } from "../algorithms/graphSearch.js";
import { questionAt } from "../algorithms/quiz.js";
import { GRAPH_COMPLEXITY } from "../data/complexity.js";
import { GRAPH_PSEUDOCODE } from "../data/pseudocode.js";
import { CANVAS, DEMO_GRAPH } from "../data/demoGraph.js";
import { nextLabel, randomGraph } from "../generators/graphGenerator.js";
import { fmt } from "../utils/format.js";
import { decodeGraph, encodeGraph, mergeOpposite } from "../utils/graphLink.js";
import { t } from "../i18n.js";

const { width: W, height: H, radius: R, maxNodes } = CANVAS;

// Sizes inside the drawing. A phone shrinks the paper to half, so nodes and text are drawn larger there.
const SIZES = { r: R, name: 15, weight: 12, note: 12.5, boxW: 22, boxH: 19, pad: 0 };
const PHONE_SIZES = { r: 25, name: 25, weight: 22, note: 21, boxW: 34, boxH: 28, pad: 20 };
const PHONE = matchMedia("(max-width: 640px)");
const onPhoneChange = (f) => {
  PHONE.addEventListener("change", f);
  return () => PHONE.removeEventListener("change", f);
};

// Vertex colours follow CLRS: white = undiscovered, gray = discovered (in the frontier),
// black = finished. Yellow highlighter marks the node being processed, red pen the answer.
const NODE_COLORS = {
  idle: { fill: PAPER, stroke: INK, text: INK },
  pending: { fill: HIGHLIGHT, stroke: INK, text: MARKED },
  frontier: { fill: GRAPHITE, stroke: INK, text: INK },
  visited: { fill: INK, stroke: INK, text: PAPER },
  current: { fill: HIGHLIGHT, stroke: INK, text: MARKED },
  path: { fill: REDPEN, stroke: REDPEN, text: PAPER },
};

const EDGE_COLORS = {
  idle: GRAPHITE,
  tree: INK,
  selected: INK,
  active: INK,
  path: REDPEN,
};
const EDGE_WIDTH = { idle: 2, tree: 2.5, selected: 3, active: 3.5, path: 4.5 };

const MODES = [
  { id: "move", label: "Move", icon: Move, hint: "Drag nodes to move them. Click an edge to change its weight." },
  { id: "addNode", label: "Add node", icon: Plus, hint: "Click on empty space to add a node (max {0})." },
  { id: "addEdge", label: "Add edge", icon: Link, hint: "Click a node, then another node to connect them." },
  { id: "delete", label: "Delete", icon: Eraser, hint: "Click a node or an edge to delete it." },
];

const LEGEND = [
  ["idle", "Undiscovered"],
  ["frontier", "In frontier"],
  ["current", "Being processed"],
  ["visited", "Finished"],
  ["path", "Final path or tree"],
];

const EMPTY_STEP = {
  current: null,
  activeEdge: null,
  visited: [],
  frontier: [],
  treeEdges: [],
  path: [],
  pathEdges: [],
  dist: null,
  message: "The graph is empty. Choose Add node and click the paper to start.",
};

const clampWeight = (v) => Math.max(0, Math.min(99, Math.round(Number(v) || 0)));

const STORE_KEY = "algorithm-visualizer:graph";
const DEFAULT = { ...DEMO_GRAPH, directed: false, weighted: true, algo: "bfs", startId: 1, targetId: 8 };
const decode = (text) => decodeGraph(text, Object.keys(GRAPH_ALGORITHMS));

function savedGraph() {
  try {
    return decode(localStorage.getItem(STORE_KEY) ?? "");
  } catch {
    return null; // storage blocked by the browser
  }
}

// A shared link (#graph=...) wins over the graph kept from last time, which Undo then brings back.
function loadInitial() {
  const saved = savedGraph();
  const text = location.hash.match(/^#graph=(.+)$/)?.[1];
  const linked = text ? decode(text) : null;
  return { graph: linked ?? saved ?? DEFAULT, before: linked && saved ? [saved] : [], badLink: Boolean(text && !linked) };
}

export default function GraphPage() {
  const [initial] = useState(loadInitial);
  const [nodes, setNodes] = useState(initial.graph.nodes);
  const [edges, setEdges] = useState(initial.graph.edges);
  const [directed, setDirected] = useState(initial.graph.directed);
  const [weighted, setWeighted] = useState(initial.graph.weighted);
  const [algo, setAlgo] = useState(initial.graph.algo);
  const [startId, setStartId] = useState(initial.graph.startId);
  const [targetId, setTargetId] = useState(initial.graph.targetId);
  const [undoStack, setUndoStack] = useState(initial.before);
  const [notice, setNotice] = useState(initial.badLink ? t("That link does not hold a valid graph.") : "");
  const [mode, setMode] = useState("move");
  const [pendingFrom, setPendingFrom] = useState(null);
  const [selectedEdge, setSelectedEdge] = useState(null);
  const [newWeight, setNewWeight] = useState(1);
  const [randomCount, setRandomCount] = useState(8);
  const [quiz, setQuiz] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [score, setScore] = useState({ right: 0, total: 0, streak: 0 });
  const svgRef = useRef(null);
  const dragId = useRef(null);
  const dragMoved = useRef(false);
  const nextId = useRef(1000);

  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const start = byId.has(startId) ? startId : nodes[0]?.id ?? null;
  const target = targetId != null && byId.has(targetId) ? targetId : null;

  const current = { nodes, edges, directed, weighted, startId: start, targetId: target, algo };
  const code = encodeGraph(current);
  const firstSave = useRef(true);
  useEffect(() => {
    // Only looking at a shared graph must not replace the saved one.
    if (firstSave.current) {
      firstSave.current = false;
      return;
    }
    try {
      localStorage.setItem(STORE_KEY, code);
    } catch {
      // storage blocked by the browser: the graph just is not kept
    }
  }, [code]);

  // Call before every change to the graph itself.
  const remember = () => setUndoStack((s) => [...s.slice(-49), current]);
  const undo = () => {
    const rest = [...undoStack];
    let last = rest.pop();
    while (last && encodeGraph(last) === code) last = rest.pop();
    setUndoStack(rest);
    if (!last) return;
    setNodes(last.nodes);
    setEdges(last.edges);
    setDirected(last.directed);
    setWeighted(last.weighted);
    setStartId(last.startId);
    setTargetId(last.targetId);
    setSelectedEdge(null);
    setPendingFrom(null);
  };

  const share = async () => {
    const url = `${location.href.split("#")[0]}#graph=${code}`;
    try {
      await navigator.clipboard.writeText(url);
      setNotice(t("Link copied. It holds this graph, the algorithm, start and target."));
    } catch {
      history.replaceState(null, "", url);
      setNotice(t("Copy the link from the address bar."));
    }
  };

  // A spanning tree has no directions, so Prim and Kruskal read every edge both ways.
  const mst = Boolean(GRAPH_ALGORITHMS[algo].mst);
  const graph = useMemo(
    () => buildGraph(nodes, mst ? mergeOpposite(edges) : edges, { directed: directed && !mst, weighted }),
    [nodes, edges, directed, weighted, mst]
  );
  const steps = useMemo(
    () => (start == null ? [EMPTY_STEP] : GRAPH_ALGORITHMS[algo].run(graph, start, target)),
    [graph, algo, start, target]
  );
  const questions = useMemo(
    () => (quiz && start != null ? steps.map((_, i) => questionAt(steps, i, { graph, algo, target })) : null),
    [quiz, steps, graph, algo, target, start]
  );
  const player = usePlayer(steps, questions);
  const step = player.step;
  const question = questions?.[player.index] ?? null;
  useEffect(() => setFeedback(null), [steps]);

  const answer = (choice) => {
    const ok = question.kind === "node" ? question.accepted.includes(choice) : choice === question.answer;
    setFeedback({ ok, why: question.why });
    setScore((s) => ({ right: s.right + ok, total: s.total + 1, streak: ok ? s.streak + 1 : 0 }));
    player.advance();
  };
  const toggleQuiz = () => {
    setQuiz(!quiz);
    setFeedback(null);
    setScore({ right: 0, total: 0, streak: 0 });
    player.reset();
  };

  const sets = useMemo(
    () => ({
      visited: new Set(step.visited),
      frontier: new Set(step.frontier),
      path: new Set(step.path),
      tree: new Set(step.treeEdges),
      pathEdges: new Set(step.pathEdges),
    }),
    [step]
  );

  const nodeState = (id) => {
    if (id === pendingFrom) return "pending";
    if (sets.path.has(id)) return "path";
    if (id === step.current) return "current";
    if (sets.frontier.has(id)) return "frontier";
    if (sets.visited.has(id)) return "visited";
    return "idle";
  };

  const edgeState = (id) => {
    if (sets.pathEdges.has(id)) return "path";
    if (id === step.activeEdge) return "active";
    if (id === selectedEdge) return "selected";
    if (sets.tree.has(id)) return "tree";
    return "idle";
  };

  const toSvg = (e) => {
    const svg = svgRef.current;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    return {
      x: Math.round(Math.min(W - R, Math.max(R, p.x))),
      y: Math.round(Math.min(H - R - 14, Math.max(R + 14, p.y))),
    };
  };

  const edgeExists = (u, v) =>
    edges.some((e) => (e.from === u && e.to === v) || (!directed && e.from === v && e.to === u));

  const changeMode = (m) => {
    setMode(m);
    setPendingFrom(null);
    setSelectedEdge(null);
  };

  const onCanvasPointerDown = (e) => {
    setSelectedEdge(null);
    setPendingFrom(null);
    if (mode !== "addNode" || nodes.length >= maxNodes) return;
    remember();
    const p = toSvg(e);
    const id = nextId.current++;
    setNodes((ns) => [...ns, { id, label: nextLabel(ns), ...p }]);
  };

  const onNodePointerDown = (e, id) => {
    e.stopPropagation();
    if (question?.kind === "node") {
      answer(id);
      return;
    }
    if (mode === "move") {
      dragId.current = id;
      dragMoved.current = false;
      svgRef.current.setPointerCapture(e.pointerId);
    } else if (mode === "delete") {
      remember();
      setNodes((ns) => ns.filter((n) => n.id !== id));
      setEdges((es) => es.filter((x) => x.from !== id && x.to !== id));
    } else if (mode === "addEdge") {
      if (pendingFrom == null) {
        setPendingFrom(id);
        return;
      }
      if (pendingFrom !== id && !edgeExists(pendingFrom, id)) {
        remember();
        const edge = { id: nextId.current++, from: pendingFrom, to: id, weight: clampWeight(newWeight) };
        setEdges((es) => [...es, edge]);
      }
      setPendingFrom(null);
    }
  };

  const onEdgePointerDown = (e, id) => {
    e.stopPropagation();
    if (mode === "delete") {
      remember();
      setEdges((es) => es.filter((x) => x.id !== id));
    } else if (mode === "move") setSelectedEdge(id);
  };

  const onPointerMove = (e) => {
    const id = dragId.current;
    if (id == null) return;
    if (!dragMoved.current) {
      dragMoved.current = true;
      remember();
    }
    const p = toSvg(e);
    setNodes((ns) => ns.map((n) => (n.id === id ? { ...n, ...p } : n)));
  };

  const loadGraph = ({ nodes: ns, edges: es }) => {
    remember();
    setNodes(ns);
    setEdges(es);
    setStartId(ns[0]?.id ?? null);
    setTargetId(ns.at(-1)?.id ?? null);
    setSelectedEdge(null);
    setPendingFrom(null);
  };

  const editingEdge = edges.find((e) => e.id === selectedEdge);
  const algoInfo = GRAPH_ALGORITHMS[algo];
  const L = graph.label;
  const z = useSyncExternalStore(onPhoneChange, () => PHONE.matches) ? PHONE_SIZES : SIZES;

  return (
    <div className="grid gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-5">
        <div className="seg" role="group" aria-label={t("Algorithm")}>
          {Object.entries(GRAPH_ALGORITHMS).map(([key, { name }]) => (
            <button key={key} aria-pressed={algo === key} onClick={() => setAlgo(key)}>
              {name}
            </button>
          ))}
        </div>

        <section className={`step-text ${quiz ? "with-quiz" : ""}`} aria-live="polite">
          {quiz && <Quiz question={question} label={L} onAnswer={answer} feedback={feedback} score={score} />}
          {!question && <p className="text-lg font-medium leading-snug sm:text-xl">{t(step.message)}</p>}
        </section>

        <div>
          <svg
            ref={svgRef}
            viewBox={`0 ${-z.pad} ${W} ${H + 2 * z.pad}`}
            className="graph-paper w-full touch-none select-none rounded-md border border-rule"
            onPointerMove={onPointerMove}
            onPointerUp={() => (dragId.current = null)}
            onPointerCancel={() => (dragId.current = null)}
            role="img"
            aria-label={t("Graph with {0} nodes and {1} edges", nodes.length, edges.length)}
          >
            <defs>
              {Object.entries(EDGE_COLORS).map(([k, c]) => (
                <marker
                  key={k}
                  id={`arrow-${k}`}
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerUnits="userSpaceOnUse"
                  markerWidth="12"
                  markerHeight="12"
                  orient="auto"
                >
                  <path d="M0,0 L10,5 L0,10 z" fill={c} />
                </marker>
              ))}
            </defs>
            <rect
              y={-z.pad}
              width={W}
              height={H + 2 * z.pad}
              fill="transparent"
              onPointerDown={onCanvasPointerDown}
              className={mode === "addNode" ? "cursor-crosshair" : ""}
            />

            {edges.map((e) => {
              const a = byId.get(e.from);
              const b = byId.get(e.to);
              if (!a || !b) return null;
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const len = Math.hypot(dx, dy) || 1;
              const ux = dx / len;
              const uy = dy / len;
              // Offset the two directions of a bidirectional pair so they don't overlap.
              const off = directed && edges.some((o) => o.from === e.to && o.to === e.from) ? 7 : 0;
              const ox = -uy * off;
              const oy = ux * off;
              const kind = edgeState(e.id);
              const mx = (a.x + b.x) / 2 + ox * 2.2;
              const my = (a.y + b.y) / 2 + oy * 2.2;
              const line = {
                x1: a.x + ux * z.r + ox,
                y1: a.y + uy * z.r + oy,
                x2: b.x - ux * (z.r + 2) + ox,
                y2: b.y - uy * (z.r + 2) + oy,
              };
              return (
                <g
                  key={e.id}
                  onPointerDown={(ev) => onEdgePointerDown(ev, e.id)}
                  className={mode === "move" || mode === "delete" ? "cursor-pointer" : ""}
                >
                  <line {...line} stroke="transparent" strokeWidth={14} />
                  {kind === "active" && (
                    <line {...line} stroke={HIGHLIGHT} strokeWidth={12} strokeLinecap="round" />
                  )}
                  <line
                    {...line}
                    stroke={EDGE_COLORS[kind]}
                    strokeWidth={EDGE_WIDTH[kind]}
                    strokeDasharray={kind === "selected" ? "6 4" : undefined}
                    markerEnd={directed && !mst ? `url(#arrow-${kind})` : undefined}
                  />
                  {weighted && (algoInfo.weights || mode === "addEdge" || kind === "selected") && (
                    <g>
                      <rect
                        x={mx - z.boxW / 2}
                        y={my - z.boxH / 2 - 0.5}
                        width={z.boxW}
                        height={z.boxH}
                        rx={3}
                        fill={PAPER}
                        stroke={kind === "idle" ? GRAPHITE : EDGE_COLORS[kind]}
                      />
                      <text
                        x={mx}
                        y={my + z.weight / 3}
                        textAnchor="middle"
                        fontSize={z.weight}
                        fontWeight="600"
                        fill={kind === "path" ? REDPEN : INK}
                      >
                        {e.weight}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {nodes.map((n) => {
              const c = NODE_COLORS[nodeState(n.id)];
              const d = step.dist ? step.dist[n.id] : undefined;
              const tag = algo === "kruskal" ? null : n.id === start ? "start" : n.id === target && !mst ? "target" : null;
              return (
                <g
                  key={n.id}
                  onPointerDown={(ev) => onNodePointerDown(ev, n.id)}
                  className={mode === "move" && !question ? "cursor-grab" : "cursor-pointer"}
                >
                  {tag && (
                    <circle
                      cx={n.x}
                      cy={n.y}
                      r={z.r + 5}
                      fill="none"
                      stroke={tag === "start" ? INK : REDPEN}
                      strokeWidth={1.5}
                      strokeDasharray="3 3"
                    />
                  )}
                  <circle cx={n.x} cy={n.y} r={z.r} fill={c.fill} stroke={c.stroke} strokeWidth={2.5} />
                  <text x={n.x} y={n.y + z.name / 3} textAnchor="middle" fontSize={z.name} fontWeight="700" fill={c.text}>
                    {n.label}
                  </text>
                  {tag && (
                    <text
                      x={n.x}
                      y={n.y - z.r - 10}
                      textAnchor="middle"
                      fontSize={z.note - 0.5}
                      fontWeight="600"
                      fill={tag === "start" ? INK : REDPEN}
                      stroke={PAPER}
                      strokeWidth={4}
                      paintOrder="stroke"
                    >
                      {t(tag)}
                    </text>
                  )}
                  {step.dist && (
                    <text
                      x={n.x}
                      y={n.y + z.r + z.note * 0.8 + 6}
                      textAnchor="middle"
                      fontSize={z.note}
                      fontWeight="600"
                      fill={MUTED}
                      stroke={PAPER}
                      strokeWidth={4}
                      paintOrder="stroke"
                    >
                      {d === undefined ? "∞" : algo === "astar" && target != null ? `${fmt(d)} + ${fmt(graph.h(n.id, target))}` : fmt(d)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
            {LEGEND.map(([k, label]) => (
              <li key={k} className="flex items-center gap-1.5">
                <span
                  className="inline-block h-3.5 w-3.5 rounded-full border-2"
                  style={{ background: NODE_COLORS[k].fill, borderColor: NODE_COLORS[k].stroke }}
                />
                {t(label)}
              </li>
            ))}
            {step.dist && <li>{t("Numbers under nodes: {0}", algo === "astar" && target != null ? "g + h" : algo === "prim" ? t("lightest edge to the tree") : t("current distance"))}</li>}
            {weighted && !algoInfo.weights && <li>{t("{0} does not use the weights, so they are hidden", algoInfo.name)}</li>}
            {mst && directed && <li>{t("{0} ignores the arrows", algoInfo.name)}</li>}
          </ul>
        </div>

        <section className="space-y-4">
          {!question && step.queue && <EdgeQueue queue={step.queue} active={step.activeEdge} />}
          {!question && start != null && !step.queue && (
            <FrontierStrip algo={algo} frontier={step.frontier} label={L} dist={step.dist} fmt={fmt} />
          )}
          <p className="text-sm text-muted">
            <span className="font-semibold text-ink">{t("Finished ({0}):", step.visited.length)}</span>{" "}
            {step.visited.map(L).join(", ") || t("none yet")}
          </p>
        </section>

        {start != null && !question && !step.queue && (
          <TraceTable steps={steps} index={player.index} nodes={nodes} label={L} frontier={algoInfo.frontier} />
        )}
      </div>

      <aside className="space-y-6">
        <section className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label>
              <span className="label">{t("Start")}</span>
              <select className="input w-full" value={start ?? ""} onChange={(e) => setStartId(Number(e.target.value))}>
                {nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="label">{t("Target")}</span>
              <select
                className="input w-full disabled:opacity-40"
                disabled={mst}
                value={(!mst && target) || ""}
                onChange={(e) => setTargetId(e.target.value === "" ? null : Number(e.target.value))}
              >
                <option value="">{t("None, visit all")}</option>
                {nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <Controls player={player} />
          <QuizToggle checked={quiz} onChange={toggleQuiz} />
        </section>

        <Pseudocode lines={GRAPH_PSEUDOCODE[algo]} tag={step.tag} />

        <Fold id="edit-graph" title={t("Edit graph")} className="[&>*+*]:mt-3">
          <div className="seg grid w-full grid-cols-2" role="group" aria-label={t("Editing tool")}>
            {MODES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                aria-pressed={mode === id}
                onClick={() => changeMode(id)}
                className="inline-flex flex-1 items-center justify-center gap-1"
              >
                <Icon size={14} /> {t(label)}
              </button>
            ))}
          </div>
          <p className="text-[13px] leading-relaxed text-muted">{t(MODES.find((m) => m.id === mode).hint, maxNodes)}</p>

          {mode === "addEdge" && (
            <label className="flex items-center gap-2 text-sm">
              <span className="text-muted">{t("Weight of new edges")}</span>
              <input
                type="number"
                min={0}
                max={99}
                className="input w-20"
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
              />
            </label>
          )}

          {editingEdge && (
            <div className="flex items-center gap-2 rounded-md bg-sheet p-2 text-sm">
              <span>
                {t("Edge {0}, weight", L(editingEdge.from) + (directed ? " → " : " – ") + L(editingEdge.to))}
              </span>
              <input
                type="number"
                min={0}
                max={99}
                className="input w-16"
                value={editingEdge.weight}
                aria-label={t("Edge weight")}
                onFocus={remember}
                onChange={(e) =>
                  setEdges((es) =>
                    es.map((x) => (x.id === editingEdge.id ? { ...x, weight: clampWeight(e.target.value) } : x))
                  )
                }
              />
              <button
                className="btn ml-auto w-9 px-0"
                title={t("Delete edge")}
                aria-label={t("Delete edge")}
                onClick={() => {
                  remember();
                  setEdges((es) => es.filter((x) => x.id !== editingEdge.id));
                  setSelectedEdge(null);
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-5 text-sm">
            <label className="tap flex items-center gap-2">
              <input type="checkbox" className="accent-ink" checked={directed} onChange={(e) => {
                  remember();
                  setDirected(e.target.checked);
                  if (!e.target.checked) setEdges(mergeOpposite);
                }} />
              {t("Directed")}
            </label>
            <label className="tap flex items-center gap-2">
              <input type="checkbox" className="accent-ink" checked={weighted} onChange={(e) => setWeighted(e.target.checked)} />
              {t("Weighted")}
            </label>
          </div>

          <div className="space-y-2 border-t border-rule pt-3">
            <div className="flex gap-2">
              <button className="btn flex-1" onClick={undo} disabled={undoStack.length === 0}>
                <Undo2 size={15} /> {t("Undo")}
              </button>
              <button className="btn flex-1" onClick={share} disabled={nodes.length === 0}>
                <Share2 size={15} /> {t("Copy link")}
              </button>
            </div>
            <p role="status" className="text-[13px] text-muted empty:hidden">
              {notice}
            </p>
            <div className="flex items-center gap-2">
              <button
                className="btn flex-1"
                onClick={() => loadGraph(randomGraph(Math.max(2, Math.min(maxNodes, Number(randomCount) || 8))))}
              >
                <Shuffle size={15} /> {t("Random graph")}
              </button>
              <label className="flex items-center gap-1.5 text-[13px] text-muted">
                <input
                  type="number"
                  min={2}
                  max={maxNodes}
                  className="input w-14"
                  value={randomCount}
                  onChange={(e) => setRandomCount(e.target.value)}
                />
                {t("nodes")}
              </label>
            </div>
            <div className="flex gap-2">
              <button className="btn flex-1" onClick={() => loadGraph(DEMO_GRAPH)}>
                <RotateCcw size={15} /> {t("Demo graph")}
              </button>
              <button className="btn flex-1" onClick={() => loadGraph({ nodes: [], edges: [] })}>
                <Trash2 size={15} /> {t("Clear all")}
              </button>
            </div>
          </div>
        </Fold>

        <ComplexityPanel title={algoInfo.name} info={GRAPH_COMPLEXITY[algo]} />
      </aside>
    </div>
  );
}
