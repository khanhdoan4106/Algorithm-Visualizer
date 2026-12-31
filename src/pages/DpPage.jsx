import { useMemo, useState } from "react";
import Controls from "../components/Controls.jsx";
import ComplexityPanel from "../components/ComplexityPanel.jsx";
import { CopyTable } from "../components/HandTable.jsx";
import Pseudocode from "../components/Pseudocode.jsx";
import Quiz from "../components/Quiz.jsx";
import QuizToggle from "../components/QuizToggle.jsx";
import useQuiz from "../hooks/useQuiz.js";
import { DP_PROBLEMS, dpTable, showValue, solve } from "../algorithms/dp.js";
import { DP_COMPLEXITY } from "../data/complexity.js";
import { DP_PSEUDOCODE } from "../data/pseudocode.js";
import { t } from "../i18n.js";

const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
const parseAll = (fields, texts) => Object.fromEntries(fields.map((f) => [f.id, f.parse(texts[f.id])]));
const initial = Object.fromEntries(Object.entries(DP_PROBLEMS).map(([k, p]) => [k, Object.fromEntries(p.fields.map((f) => [f.id, f.value]))]));

const LEGEND = [
  ["bg-highlight", "Being filled in"],
  ["bg-graphite", "Cells it looks at"],
  ["bg-redpen", "Trace of the answer"],
];

export default function DpPage() {
  const [key, setKey] = useState("lcs");
  const [texts, setTexts] = useState(initial);
  const problem = DP_PROBLEMS[key];
  const parsed = parseAll(problem.fields, texts[key]);
  const valid = Object.values(parsed).every((p) => !p.error);
  // While a field holds something invalid, the last good table stays on screen.
  const [good, setGood] = useState(initial);
  const source = valid ? texts[key] : good[key];
  const code = JSON.stringify(source);
  const run = useMemo(() => {
    const input = parseAll(problem.fields, JSON.parse(code));
    return solve(key, Object.fromEntries(Object.entries(input).map(([id, p]) => [id, p.value])));
  }, [key, code]);

  const { player, quiz, question, feedback, score, answer, toggle } = useQuiz(run.steps);
  const step = player.step;

  const edit = (id, v) => {
    if (valid) setGood({ ...good, [key]: texts[key] });
    setTexts({ ...texts, [key]: { ...texts[key], [id]: v } });
  };

  const cellClass = (i, j) => {
    if (step.path.some((c) => same(c, [i, j]))) return same(step.cell, [i, j]) ? "bg-redpen text-paper outline outline-2 -outline-offset-2 outline-ink" : "bg-redpen text-paper";
    if (same(step.cell, [i, j])) return "bg-highlight text-marked outline outline-2 -outline-offset-2 outline-ink";
    if (!question?.hideDeps && step.deps.some((c) => same(c, [i, j]))) return "bg-graphite";
    return "bg-paper";
  };

  return (
    <div className="grid gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-5">
        <div className="seg" role="group" aria-label={t("Problem")}>
          {Object.entries(DP_PROBLEMS).map(([k, { short }]) => (
            <button key={k} aria-pressed={key === k} onClick={() => setKey(k)}>
              {t(short)}
            </button>
          ))}
        </div>

        <section className={`step-text ${quiz ? "with-quiz" : ""}`} aria-live="polite">
          {quiz && <Quiz question={question} onAnswer={answer} feedback={feedback} score={score} />}
          {!question && <p className="text-lg font-medium leading-snug sm:text-xl">{step.message}</p>}
        </section>

        <div>
          <div className="graph-paper overflow-x-auto rounded-md border border-rule p-3 sm:p-5">
            <table className="mx-auto border-collapse text-center" aria-label={t("Table of the {0} problem", t(problem.name))}>
              <thead>
                <tr>
                  <td />
                  {run.cols.map((c, j) => (
                    <th key={j} scope="col" className={`h-8 min-w-[34px] px-1 text-sm font-semibold sm:min-w-[42px] ${step.cell?.[1] === j ? "text-ink" : "text-muted"}`}>
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {run.rows.map((r, i) => (
                  <tr key={i}>
                    <th scope="row" className={`px-2 text-right text-sm font-semibold ${step.cell?.[0] === i ? "text-ink" : "text-muted"}`}>
                      {r}
                    </th>
                    {step.grid[i].map((v, j) => (
                      <td key={j} className={`h-9 border border-graphite text-[15px] font-semibold sm:h-10 ${cellClass(i, j)}`}>
                        {v === null ? (same(step.cell, [i, j]) ? "?" : "") : showValue(v)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
              {LEGEND.map(([c, label]) => (
                <li key={c} className="flex items-center gap-1.5">
                  <span className={`inline-block h-3.5 w-3.5 rounded-sm border border-ink ${c}`} />
                  {t(label)}
                </li>
              ))}
            </ul>
            {!question && <CopyTable table={dpTable(run, step.grid)} />}
          </div>
        </div>

      </div>

      <aside className="space-y-6">
        <section className="space-y-4">
          <Controls player={player} />
          <QuizToggle checked={quiz} onChange={toggle} />
        </section>

        <section className="panel space-y-4">
          <h2 className="panel-title mb-0">{t("Input")}</h2>
          {problem.fields.map((f) => (
            <div key={f.id}>
              <label className="label" htmlFor={`dp-${f.id}`}>
                {t(f.label)}
              </label>
              <input
                id={`dp-${f.id}`}
                className="input w-full"
                value={texts[key][f.id]}
                onChange={(e) => edit(f.id, e.target.value)}
                aria-invalid={Boolean(parsed[f.id].error)}
                aria-describedby={parsed[f.id].error ? `dp-${f.id}-error` : undefined}
              />
              {parsed[f.id].error && (
                <p id={`dp-${f.id}-error`} className="mt-1.5 text-[13px] text-redpen">
                  {parsed[f.id].error}
                </p>
              )}
            </div>
          ))}
        </section>

        <Pseudocode lines={DP_PSEUDOCODE[key]} tag={question ? null : step.tag} />
        <ComplexityPanel title={t(problem.name)} info={DP_COMPLEXITY[key]} />
      </aside>
    </div>
  );
}
