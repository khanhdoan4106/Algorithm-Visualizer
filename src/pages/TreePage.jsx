import { useMemo, useState } from "react";
import { Plus, Search, Trash2, RotateCcw, Check } from "lucide-react";
import Controls from "../components/Controls.jsx";
import ComplexityPanel from "../components/ComplexityPanel.jsx";
import HandTable from "../components/HandTable.jsx";
import Pseudocode from "../components/Pseudocode.jsx";
import Quiz from "../components/Quiz.jsx";
import QuizToggle from "../components/QuizToggle.jsx";
import useQuiz from "../hooks/useQuiz.js";
import { keysOf, layout, MAX_KEYS, runTree, treeTable } from "../algorithms/tree.js";
import { parseArray } from "../generators/arrayGenerator.js";
import { TREE_COMPLEXITY } from "../data/complexity.js";
import { TREE_PSEUDOCODE } from "../data/pseudocode.js";
import { GRAPHITE, HIGHLIGHT, INK, MARKED, MUTED, PAPER, REDPEN } from "../data/theme.js";
import { t } from "../i18n.js";

const TREES = { bst: "Binary search tree", avl: "AVL tree" };
const DEMO = [50, 30, 20, 40, 70, 60, 80, 65];
const R = 18;
const COL = 44;

const COLORS = {
  idle: { fill: PAPER, stroke: INK, text: INK },
  seen: { fill: GRAPHITE, stroke: INK, text: INK },
  current: { fill: HIGHLIGHT, stroke: INK, text: MARKED },
  found: { fill: REDPEN, stroke: REDPEN, text: PAPER },
};
const LEGEND = [
  ["seen", "On the path"],
  ["current", "Being looked at"],
  ["found", "Found or taking over"],
];

const inserts = (keys) => [...new Set(keys)].map((key) => ({ type: "insert", key }));

function TreeDrawing({ step, avl, hideFound }) {
  const nodes = useMemo(() => layout(step.root), [step.root]);
  const depth = Math.max(0, ...nodes.map((n) => n.depth));
  const rowGap = depth > 6 ? Math.max(40, 400 / depth) : 64;
  const W = Math.max(8, nodes.length + 1) * COL;
  const H = 72 + depth * rowGap;
  const at = new Map(nodes.map((n) => [n.key, { x: (n.col + 1) * COL + (W - (nodes.length + 1) * COL) / 2, y: 40 + n.depth * rowGap }]));
  const seen = new Set(step.seen);
  const state = (key) => (key === step.found && !hideFound ? "found" : key === step.current ? "current" : seen.has(key) ? "seen" : "idle");

  return (
    <div className="graph-paper min-h-72 overflow-x-auto rounded-md border border-rule">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mx-auto block"
        style={{ width: "100%", minWidth: W * 0.72, maxWidth: W * 1.35 }}
        role="img"
        aria-label={t("Tree with {0} keys and height {1}", nodes.length, step.root?.h ?? 0)}
      >
        {nodes.map((n) => {
          if (n.parent === null) return null;
          const [a, b] = [at.get(n.parent), at.get(n.key)];
          const d = `M${a.x},${a.y} L${b.x},${b.y}`;
          const walked = seen.has(n.parent) && (seen.has(n.key) || n.key === step.current);
          return <path key={n.key} d={d} style={{ d: `path("${d}")` }} className="tree-move" stroke={walked ? INK : GRAPHITE} strokeWidth={walked ? 3 : 2} fill="none" />;
        })}
        {nodes.map((n) => {
          const p = at.get(n.key);
          const c = COLORS[state(n.key)];
          const off = Math.abs(n.balance) > 1;
          return (
            <g key={n.key} className="tree-move" style={{ transform: `translate(${p.x}px, ${p.y}px)` }}>
              <circle r={R} fill={c.fill} stroke={off && avl ? REDPEN : c.stroke} strokeWidth={off && avl ? 4 : 2.5} />
              <text y={5} textAnchor="middle" fontSize={n.key > 99 ? 13 : 15} fontWeight="700" fill={c.text}>
                {n.key}
              </text>
              {avl && (
                <text x={0} y={-R - 6} textAnchor="middle" fontSize="12" fontWeight="600" fill={off ? REDPEN : MUTED} stroke={PAPER} strokeWidth={4} paintOrder="stroke">
                  {n.balance > 0 ? `+${n.balance}` : n.balance}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function TreePage() {
  const [kind, setKind] = useState("avl");
  const [ops, setOps] = useState(() => inserts(DEMO));
  const [from, setFrom] = useState(0); // the operations before this one are already done
  const [value, setValue] = useState("45");
  const [list, setList] = useState(DEMO.join(", "));
  const [errors, setErrors] = useState({});

  const avl = kind === "avl";
  const all = useMemo(() => runTree(ops, avl), [ops, avl]);
  const first = all.findIndex((s) => s.op === from);
  const steps = useMemo(() => all.slice(first), [all, first]);
  const { player, quiz, question, feedback, score, answer, toggle } = useQuiz(steps);
  const step = player.step;
  const table = useMemo(() => treeTable(all, first + player.index, ops, avl), [all, first, player.index, ops, avl]);

  const act = (type) => {
    const key = Number(value);
    const size = keysOf(all.at(-1).root).length;
    const error =
      !Number.isInteger(key) || key < 1 || key > 999
        ? t("Use whole numbers between 1 and 999.")
        : type === "insert" && size >= MAX_KEYS
          ? t("The tree holds at most {0} keys.", MAX_KEYS)
          : "";
    setErrors({ value: error });
    if (error) return;
    setFrom(ops.length);
    setOps([...ops, { type, key }]);
  };
  const build = () => {
    const { array, error } = parseArray(list, MAX_KEYS);
    setErrors({ list: error });
    if (error) return;
    setFrom(0);
    setOps(inserts(array));
  };

  return (
    <div className="grid gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-5">
        <div className="seg" role="group" aria-label={t("Tree")}>
          {Object.entries(TREES).map(([key, name]) => (
            <button key={key} aria-pressed={kind === key} onClick={() => setKind(key)}>
              {t(name)}
            </button>
          ))}
        </div>

        <section className={`step-text ${quiz ? "with-quiz" : ""}`} aria-live="polite">
          {quiz && <Quiz question={question} onAnswer={answer} feedback={feedback} score={score} />}
          {!question && <p className="text-lg font-medium leading-snug sm:text-xl">{step.message}</p>}
        </section>

        <div>
          <TreeDrawing step={step} avl={avl} hideFound={Boolean(question?.hideFound)} />
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
            {LEGEND.map(([k, label]) => (
              <li key={k} className="flex items-center gap-1.5">
                <span className="inline-block h-3.5 w-3.5 rounded-full border-2" style={{ background: COLORS[k].fill, borderColor: COLORS[k].stroke }} />
                {t(label)}
              </li>
            ))}
            {avl && <li>{t("Numbers above nodes: height of the left side minus the right side")}</li>}
          </ul>
        </div>


        {!question && <HandTable table={table} note={t("One row for each operation: the keys compared on the way down and the height afterwards.")} />}
      </div>

      <aside className="space-y-6">
        <section className="space-y-4">
          <Controls player={player} />
          <QuizToggle checked={quiz} onChange={toggle} />
        </section>

        <section className="panel space-y-4">
          <h2 className="panel-title mb-0">{t("Change the tree")}</h2>
          <div>
            <label className="label" htmlFor="tree-key">
              {t("Key")}
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id="tree-key"
                className="input w-20"
                inputMode="numeric"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && act("insert")}
                aria-invalid={Boolean(errors.value)}
                aria-describedby={errors.value ? "tree-key-error" : undefined}
              />
              <button className="btn" onClick={() => act("insert")}>
                <Plus size={15} /> {t("Insert")}
              </button>
              <button className="btn" onClick={() => act("delete")}>
                <Trash2 size={15} /> {t("Delete")}
              </button>
              <button className="btn" onClick={() => act("search")}>
                <Search size={15} /> {t("Search")}
              </button>
            </div>
            {errors.value && (
              <p id="tree-key-error" className="mt-1.5 text-[13px] text-redpen">
                {errors.value}
              </p>
            )}
          </div>
          <button className="btn w-full" onClick={() => setFrom(0)} disabled={from === 0}>
            <RotateCcw size={15} /> {t("Replay from the empty tree")}
          </button>
          <div className="border-t border-rule pt-4">
            <label className="label" htmlFor="tree-list">
              {t("Build a new tree from these keys, in this order")}
            </label>
            <div className="flex gap-2">
              <input
                id="tree-list"
                className="input min-w-0 flex-1"
                value={list}
                onChange={(e) => setList(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && build()}
                aria-invalid={Boolean(errors.list)}
                aria-describedby={errors.list ? "tree-list-error" : undefined}
              />
              <button className="btn" onClick={build}>
                <Check size={15} /> {t("Build")}
              </button>
            </div>
            {errors.list && (
              <p id="tree-list-error" className="mt-1.5 text-[13px] text-redpen">
                {errors.list}
              </p>
            )}
          </div>
        </section>

        <Pseudocode lines={TREE_PSEUDOCODE[kind]} tag={question ? null : step.tag} />
        <ComplexityPanel title={t(TREES[kind])} info={TREE_COMPLEXITY[kind]} />
      </aside>
    </div>
  );
}
