import test from "node:test";
import assert from "node:assert/strict";
import { keysOf, layout, opLabel, runTree, treeTable } from "../src/algorithms/tree.js";
import { DP_PROBLEMS, dpTable, solve } from "../src/algorithms/dp.js";
import { DP_PSEUDOCODE, TREE_PSEUDOCODE } from "../src/data/pseudocode.js";

// Small repeatable random numbers.
const random = (seed) => () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

function check(n, avl) {
  if (!n) return 0;
  const [l, r] = [check(n.left, avl), check(n.right, avl)];
  assert.equal(n.h, 1 + Math.max(l, r));
  if (avl) assert.ok(Math.abs(l - r) <= 1, `balance at ${n.key}`);
  return n.h;
}

test("trees keep the right keys in order, and AVL trees stay balanced", () => {
  for (let round = 0; round < 300; round++) {
    const next = random(round + 1);
    const ops = Array.from({ length: 40 }, () => ({ type: next() < 0.6 ? "insert" : next() < 0.8 ? "delete" : "search", key: 1 + Math.floor(next() * 25) }));
    for (const avl of [false, true]) {
      const steps = runTree(ops, avl);
      const have = new Set();
      ops.forEach((op, i) => {
        const mine = steps.filter((s) => s.op === i);
        const last = mine.at(-1);
        if (op.type === "search") assert.equal(mine.some((s) => s.found === op.key), have.has(op.key));
        if (op.type === "insert") have.add(op.key);
        if (op.type === "delete") have.delete(op.key);
        assert.deepEqual(keysOf(last.root), [...have].sort((a, b) => a - b), `${opLabel(op)} round ${round}`);
        check(last.root, avl);
        for (const s of mine) if (s.ask) assert.ok(s.ask.options.includes(s.ask.answer) && new Set(s.ask.options).size > 1, s.ask.text);
      });
    }
  }
});

test("the four AVL repairs and their table", () => {
  const cases = { LL: [30, 20, 10], LR: [30, 10, 20], RR: [10, 20, 30], RL: [10, 30, 20] };
  for (const [name, keys] of Object.entries(cases)) {
    const ops = keys.map((key) => ({ type: "insert", key }));
    const steps = runTree(ops, true);
    assert.deepEqual(layout(steps.at(-1).root).map((n) => [n.key, n.depth]), [[10, 1], [20, 0], [30, 1]], name);
    assert.deepEqual(treeTable(steps, steps.length - 1, ops, true).rows.at(-1).cells, [`insert ${keys[2]}`, `${keys[0]} → ${keys[1]}`, `${name} (${keys[0]})`, "2"]);
  }
});

const subsets = (n) => Array.from({ length: 1 << n }, (_, m) => Array.from({ length: n }, (_, i) => i).filter((i) => m & (1 << i)));

test("dynamic programming agrees with trying everything", () => {
  const next = random(7);
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  const word = () => Array.from({ length: int(1, 6) }, () => "ABC"[int(0, 2)]);
  const isSub = (s, w) => { let i = 0; for (const c of w) if (c === s[i]) i++; return i === s.length; };
  const edit = (a, b) => (!a.length || !b.length ? a.length + b.length : a[0] === b[0] ? edit(a.slice(1), b.slice(1)) : 1 + Math.min(edit(a.slice(1), b.slice(1)), edit(a.slice(1), b), edit(a, b.slice(1))));
  const pay = (coins, s) => (s === 0 ? 0 : Math.min(Infinity, ...coins.filter((c) => c <= s).map((c) => 1 + pay(coins, s - c))));
  for (let round = 0; round < 80; round++) {
    const [x, y] = [word(), word()];
    const lcs = solve("lcs", { x, y });
    assert.equal(lcs.total, Math.max(...subsets(x.length).filter((s) => isSub(s.map((i) => x[i]), y)).map((s) => s.length)));
    const kept = lcs.kept.map((c) => c.keep).filter(Boolean);
    assert.ok(kept.length === lcs.total && isSub(kept, x) && isSub(kept, y), "the traced word really is common");

    const e = solve("edit", { x, y });
    assert.equal(e.total, edit(x, y));
    assert.equal(e.kept.filter((c) => c.note).length, e.total, "one note for each edit");

    const items = Array.from({ length: int(1, 5) }, () => [int(1, 6), int(1, 9)]);
    const cap = int(1, 12);
    const k = solve("knapsack", { items, cap });
    const sum = (s, f) => s.reduce((t, i) => t + items[i][f], 0);
    assert.equal(k.total, Math.max(...subsets(items.length).filter((s) => sum(s, 0) <= cap).map((s) => sum(s, 1))));
    assert.equal(sum(k.kept.map((c) => c.item).filter(Boolean).map((i) => i - 1), 1), k.total);

    const coins = [...new Set(Array.from({ length: int(1, 3) }, () => int(1, 6)))];
    const amount = int(1, 12);
    const c = solve("coins", { coins, sum: amount });
    assert.equal(c.total, pay(coins, amount));
    if (c.total < Infinity) assert.equal(c.kept.reduce((t, s) => t + (s.coin ?? 0), 0), amount);

    const a = Array.from({ length: int(2, 9) }, () => int(1, 9));
    const l = solve("lis", { a });
    assert.equal(l.total, Math.max(...subsets(a.length).filter((s) => s.every((i, p) => !p || a[s[p - 1]] < a[i])).map((s) => s.length)));
    assert.equal(l.kept.length, l.total);
  }
});

test("quiz questions of the tables have one right answer", () => {
  for (const [key, p] of Object.entries(DP_PROBLEMS)) {
    const input = Object.fromEntries(p.fields.map((f) => [f.id, f.parse(f.value).value]));
    const run = solve(key, input);
    const asked = run.steps.filter((s) => s.ask);
    assert.ok(asked.length > 1, key);
    for (const s of asked) assert.ok(s.ask.options.includes(s.ask.answer) && new Set(s.ask.options).size === s.ask.options.length && s.ask.options.length > 1, key);
    assert.equal(dpTable(run, run.steps.at(-1).grid).rows.length, run.rows.length);
    const used = new Set(run.steps.map((s) => s.tag));
    for (const [, , tag] of DP_PSEUDOCODE[key]) if (tag) assert.ok(used.has(tag), `${key} never shows ${tag}`);
  }
});

test("tree pseudocode: every tagged line is reached", () => {
  const ops = [50, 30, 20, 40, 70, 60, 80, 65, 35].map((key) => ({ type: "insert", key })).concat([30, 20, 99, 80, 70, 50].map((key) => ({ type: "delete", key })), [{ type: "search", key: 40 }]);
  for (const [kind, lines] of Object.entries(TREE_PSEUDOCODE)) {
    const used = new Set(runTree(ops, kind === "avl").map((s) => s.tag));
    for (const [, , tag] of lines) if (tag) assert.ok(used.has(tag), `${kind} never shows ${tag}`);
    for (const tag of used) assert.ok(tag === null || lines.some((l) => l[2] === tag), `${kind}: ${tag}`);
  }
});

test("bad input is refused", () => {
  const f = (k, i) => DP_PROBLEMS[k].fields[i].parse;
  for (const bad of ["", "ABCDEFGHIJK"]) assert.ok(f("lcs", 0)(bad).error);
  for (const bad of ["", "2", "2:0", "2:3:4", "a:b"]) assert.ok(f("knapsack", 0)(bad).error, bad);
  for (const bad of ["", "0", "16", "1.5", "3 4"]) assert.ok(f("coins", 1)(bad).error, bad);
});
