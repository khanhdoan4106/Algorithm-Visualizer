// Dynamic programming on a table. A problem says which cells are known from the start (base)
// and which earlier cells the others may come from (choices); solve() fills the table step by
// step and then traces the best choices back. step.ask is a quiz question for that step.
import { t } from "../i18n.js";

const show = (v) => (v === Infinity ? "∞" : String(v));
const text = (max) => (s) => {
  const v = s.replace(/\s+/g, "").toUpperCase();
  if (!v) return { error: t("Enter at least one letter.") };
  return [...v].length > max ? { error: t("At most {0} letters.", max) } : { value: [...v] };
};
const ints = (min, maxCount, maxValue) => (s) => {
  const v = s.split(/[\s,;]+/).filter(Boolean).map(Number);
  if (v.length < min || v.length > maxCount) return { error: t("Enter {0} to {1} numbers.", min, maxCount) };
  return v.every((x) => Number.isInteger(x) && x > 0 && x <= maxValue) ? { value: v } : { error: t("Use whole numbers between 1 and {0}.", maxValue) };
};
const single = (max) => (s) => {
  const v = ints(1, 1, max)(s);
  return v.error ? v : { value: v.value[0] };
};
const pairs = (maxCount, maxValue) => (s) => {
  const v = s.split(/[\s,;]+/).filter(Boolean).map((p) => p.split(":").map(Number));
  const ok = v.length > 0 && v.length <= maxCount && v.every((p) => p.length === 2 && p.every((x) => Number.isInteger(x) && x > 0 && x <= maxValue));
  return ok ? { value: v } : { error: t("Write 1 to {0} items as weight:value, for example 2:3, 4:5.", maxCount) };
};

const range = (n) => Array.from({ length: n }, (_, i) => i);
const allCells = (rows, cols) => rows.flatMap((_, i) => cols.map((_, j) => [i, j]));

export const DP_PROBLEMS = {
  lcs: {
    name: "Longest common subsequence",
    short: "LCS",
    fields: [
      { id: "x", label: "First word", value: "ABCBDAB", parse: text(10) },
      { id: "y", label: "Second word", value: "BDCABA", parse: text(10) },
    ],
    set: ({ x, y }) => ({
      rows: ["–", ...x],
      cols: ["–", ...y],
      best: Math.max,
      base: (i, j) => (i === 0 || j === 0 ? 0 : null),
      choices: (i, j, get) =>
        x[i - 1] === y[j - 1]
          ? [{ from: [i - 1, j - 1], value: get(i - 1, j - 1) + 1, keep: x[i - 1] }]
          : [{ from: [i - 1, j], value: get(i - 1, j) }, { from: [i, j - 1], value: get(i, j - 1) }],
      tag: (c) => (c.length === 1 ? "match" : "differ"),
      say: (i, j, c, v) =>
        c.length === 1
          ? t("Both letters are {0}: diagonal cell plus 1 gives {1}.", x[i - 1], show(v))
          : t("{0} and {1} differ: the larger of above ({2}) and left ({3}) is {4}.", x[i - 1], y[j - 1], show(c[0].value), show(c[1].value), show(v)),
      result: (v, kept) => (v ? t("Longest common subsequence: {0}, length {1}.", kept.map((c) => c.keep).filter(Boolean).join(""), v) : t("The two words share no letter.")),
    }),
  },
  edit: {
    name: "Edit distance",
    short: "Edit distance",
    fields: [
      { id: "x", label: "From word", value: "KITTEN", parse: text(10) },
      { id: "y", label: "To word", value: "SITTING", parse: text(10) },
    ],
    set: ({ x, y }) => ({
      rows: ["–", ...x],
      cols: ["–", ...y],
      best: Math.min,
      base: (i, j) => (i === 0 ? j : j === 0 ? i : null),
      edge: (i, j) => (j === 0 ? { from: [i - 1, 0], note: t("delete {0}", x[i - 1]) } : { from: [0, j - 1], note: t("add {0}", y[j - 1]) }),
      choices: (i, j, get) =>
        x[i - 1] === y[j - 1]
          ? [{ from: [i - 1, j - 1], value: get(i - 1, j - 1) }]
          : [
              { from: [i - 1, j - 1], value: get(i - 1, j - 1) + 1, note: t("change {0} to {1}", x[i - 1], y[j - 1]) },
              { from: [i - 1, j], value: get(i - 1, j) + 1, note: t("delete {0}", x[i - 1]) },
              { from: [i, j - 1], value: get(i, j - 1) + 1, note: t("add {0}", y[j - 1]) },
            ],
      tag: (c) => (c.length === 1 ? "match" : "differ"),
      say: (i, j, c, v) =>
        c.length === 1
          ? t("Both letters are {0}: copy the diagonal cell, {1}.", x[i - 1], show(v))
          : t("{0} and {1} differ: 1 plus the smallest of diagonal, above and left gives {2}.", x[i - 1], y[j - 1], show(v)),
      result: (v, kept) => (v ? t("Distance {0}: {1}.", v, kept.map((c) => c.note).filter(Boolean).join(", ")) : t("The two words are the same: distance 0.")),
    }),
  },
  knapsack: {
    name: "0/1 knapsack",
    short: "Knapsack",
    fields: [
      { id: "items", label: "Items, weight:value", value: "2:3, 3:4, 4:5, 5:6", parse: pairs(6, 20) },
      { id: "cap", label: "Capacity, up to 15", value: "8", parse: single(15) },
    ],
    set: ({ items, cap }) => ({
      rows: ["–", ...items.map(([w, v]) => `${w}:${v}`)],
      cols: range(cap + 1).map(String),
      best: Math.max,
      base: (i) => (i === 0 ? 0 : null),
      choices: (i, j, get) => {
        const [w, v] = items[i - 1];
        const skip = { from: [i - 1, j], value: get(i - 1, j) };
        return w > j ? [skip] : [skip, { from: [i - 1, j - w], value: get(i - 1, j - w) + v, item: i }];
      },
      tag: (c) => (c.length === 1 ? "skip" : "choose"),
      say: (i, j, c, v) => {
        const [w, val] = items[i - 1];
        return c.length === 1
          ? t("Item {0} weighs {1}, more than {2}: copy the cell above, {3}.", i, w, j, show(v))
          : t("Leave item {0}: {1}. Take it: {2} + {3} = {4}. The better one is {5}.", i, show(c[0].value), show(c[1].value - val), val, show(c[1].value), show(v));
      },
      result: (v, kept) => {
        const taken = kept.map((c) => c.item).filter(Boolean);
        return taken.length
          ? t("Best value {0}: take item {1}, total weight {2}.", v, taken.join(", "), taken.reduce((s, i) => s + items[i - 1][0], 0))
          : t("Nothing fits: best value 0.");
      },
    }),
  },
  coins: {
    name: "Fewest coins",
    short: "Coins",
    fields: [
      { id: "coins", label: "Coin values", value: "1, 3, 4", parse: ints(1, 6, 50) },
      { id: "sum", label: "Amount, up to 15", value: "6", parse: single(15) },
    ],
    set: ({ coins, sum }) => ({
      rows: ["–", ...coins.map(String)],
      cols: range(sum + 1).map(String),
      best: Math.min,
      base: (i, j) => (j === 0 ? 0 : i === 0 ? Infinity : null),
      choices: (i, j, get) => {
        const c = coins[i - 1];
        const skip = { from: [i - 1, j], value: get(i - 1, j) };
        return c > j ? [skip] : [skip, { from: [i, j - c], value: get(i, j - c) + 1, coin: c }];
      },
      tag: (c) => (c.length === 1 ? "skip" : "choose"),
      say: (i, j, c, v) =>
        c.length === 1
          ? t("Coin {0} is larger than {1}: copy the cell above, {2}.", coins[i - 1], j, show(v))
          : t("Without coin {0}: {1}. With one more of it: {2}. The smaller one is {3}.", coins[i - 1], show(c[0].value), show(c[1].value), show(v)),
      result: (v, kept) => (v === Infinity ? t("This amount cannot be paid with these coins.") : t("Fewest coins: {0} ({1}).", v, kept.map((c) => c.coin).filter(Boolean).join(" + "))),
    }),
  },
  lis: {
    name: "Longest increasing subsequence",
    short: "LIS",
    fields: [{ id: "a", label: "Numbers", value: "3, 1, 4, 1, 5, 9, 2, 6", parse: ints(2, 14, 99) }],
    set: ({ a }) => ({
      rows: [t("length")],
      cols: a.map(String),
      best: Math.max,
      base: () => null,
      choices: (_, j, get) => {
        const before = range(j).filter((k) => a[k] < a[j]).map((k) => ({ from: [0, k], value: get(0, k) + 1, keep: a[j] }));
        return before.length ? before : [{ from: null, value: 1, keep: a[j] }];
      },
      tag: (c) => (c[0].from ? "extend" : "alone"),
      say: (_, j, c, v) =>
        c[0].from
          ? t("Smaller values before {0}: the longest run among them has length {1}, so this one is {2}.", a[j], v - 1, v)
          : t("Nothing smaller stands before {0}, so a run starts here: 1.", a[j]),
      end: (grid) => [0, grid[0].indexOf(Math.max(...grid[0]))],
      result: (v, kept) => t("Longest increasing subsequence: {0}, length {1}.", kept.map((c) => c.keep).join(", "), v),
    }),
  },
};

function direction([i, j], [a, b]) {
  const [up, left] = [i - a, j - b];
  if (up && left) return left === 1 ? t("Diagonal") : t("Up and {0} to the left", left);
  if (up) return t("Up");
  return left === 1 ? t("Left") : t("{0} to the left", left);
}

export function solve(key, input) {
  const p = DP_PROBLEMS[key].set(input);
  const grid = p.rows.map(() => p.cols.map(() => null));
  const chosen = new Map();
  const steps = [];
  const record = (s) => steps.push({ grid: grid.map((r) => [...r]), cell: null, deps: [], path: [], tag: null, message: "", ask: null, ...s });
  const get = (i, j) => grid[i][j];

  const order = allCells(p.rows, p.cols);
  for (const [i, j] of order) grid[i][j] = p.base(i, j);
  const todo = order.filter(([i, j]) => grid[i][j] === null);
  record({ tag: "base", message: todo.length < order.length ? t("Fill in the cells that need no calculation.") : t("The table starts empty.") });

  todo.forEach(([i, j], k) => {
    const choices = p.choices(i, j, get);
    const value = p.best(...choices.map((c) => c.value));
    chosen.set(`${i},${j}`, { ...choices.find((c) => c.value === value), all: choices });
    const step = { cell: [i, j], deps: choices.flatMap((c) => (c.from ? [c.from] : [])), tag: p.tag(choices), message: p.say(i, j, choices, value) };
    // Asking at every cell would be tiring, so only about a quarter of them.
    const near = [value, value - 1, value + 1, value + 2].filter((v) => v >= 0 && Number.isFinite(v)).slice(0, 3);
    const ask = k % 4 === 1 && Number.isFinite(value) && { text: t("Which value goes into the marked cell?"), options: near.sort((a, b) => a - b).map(show), answer: show(value), why: step.message };
    record({ ...step, ask: ask || null });
    grid[i][j] = value;
    record(step);
  });

  let at = p.end ? p.end(grid) : [p.rows.length - 1, p.cols.length - 1];
  const total = get(...at);
  const path = [];
  const kept = [];
  while (at && Number.isFinite(total)) {
    path.push(at);
    const [i, j] = at;
    const c = chosen.get(`${i},${j}`) ?? (i + j > 0 && p.edge ? p.edge(i, j) : null);
    if (c) kept.unshift(c);
    if (!c?.from) break;
    const best = c.all?.filter((o) => o.value === c.value) ?? [];
    const options = [...new Set((c.all ?? []).map((o) => direction(at, o.from)))];
    const go = direction(at, c.from);
    const message = t("Trace back: this value came from the cell at {0}.", go.toLowerCase());
    record({
      cell: at,
      deps: [c.from],
      path: [...path],
      tag: "trace",
      message,
      ask: best.length === 1 && options.length > 1 ? { text: t("Which cell did the marked value come from?"), options, answer: go, why: message, hideDeps: true } : null,
    });
    at = c.from;
  }
  record({ path, tag: path.length ? "trace" : null, message: p.result(total, kept) });
  return { steps, rows: p.rows, cols: p.cols, total, kept };
}

export const dpTable = ({ rows, cols }, grid) => ({
  header: [" ", ...cols],
  rows: grid.map((r, i) => ({ mark: -1, cells: [rows[i], ...r.map((v) => (v === null ? "" : show(v)))] })),
});
export { show as showValue };
