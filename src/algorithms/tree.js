// Binary search tree and AVL tree. Trees are immutable: { key, left, right, h }, so every
// step can keep the whole tree. A step's tag names its pseudocode line (data/pseudocode.js);
// step.ask is the quiz question that can be put at that step.
import { t } from "../i18n.js";

export const MAX_KEYS = 20;

const height = (n) => (n ? n.h : 0);
const make = (key, left, right) => ({ key, left, right, h: 1 + Math.max(height(left), height(right)) });
export const balanceOf = (n) => height(n.left) - height(n.right);
const withChild = (n, side, child) => (side === "left" ? make(n.key, child, n.right) : make(n.key, n.left, child));

// side is the way the top node goes down: rotate(n, "right") lifts the left child.
function rotate(n, side) {
  if (side === "right") return make(n.left.key, n.left.left, make(n.key, n.left.right, n.right));
  return make(n.right.key, make(n.key, n.left, n.right.left), n.right.right);
}

// path holds [node, side taken] from the root down; puts sub at the end of it.
const attach = (path, sub) => path.reduceRight((child, [node, side]) => withChild(node, side, child), sub);

export const keysOf = (n) => (n ? [...keysOf(n.left), n.key, ...keysOf(n.right)] : []);

const CASES = ["LL", "LR", "RR", "RL"];
const caseLabel = (c) =>
  ({
    LL: t("LL: one right rotation"),
    LR: t("LR: left, then right rotation"),
    RR: t("RR: one left rotation"),
    RL: t("RL: right, then left rotation"),
  })[c];

function applyOp(root, { type, key }, avl, record) {
  const path = [];
  let node = root;
  while (node && node.key !== key) {
    const side = key < node.key ? "left" : "right";
    const message =
      side === "left" ? t("{0} < {1}, so go left.", key, node.key) : t("{0} > {1}, so go right.", key, node.key);
    record({
      root,
      current: node.key,
      seen: path.map(([n]) => n.key),
      looked: node.key,
      tag: "compare",
      message,
      ask: {
        text: t("Looking for the place of {0}. Which way from {1}?", key, node.key),
        options: [t("Left"), t("Right")],
        answer: side === "left" ? t("Left") : t("Right"),
        why: message,
      },
    });
    path.push([node, side]);
    node = node[side];
  }
  const seen = path.map(([n]) => n.key);

  // Walks back to the root and repairs every node whose two sides differ by more than 1.
  const repair = (steps, sub) => {
    for (let i = steps.length - 1; i >= 0; i--) {
      const up = steps.slice(0, i);
      let cur = withChild(steps[i][0], steps[i][1], sub);
      const b = balanceOf(cur);
      if (Math.abs(b) < 2) {
        record({ root: attach(up, cur), current: cur.key, tag: "balance", message: t("Back up at {0}: balance {1}, nothing to repair.", cur.key, b) });
        sub = cur;
        continue;
      }
      const heavy = b > 0 ? "left" : "right";
      const away = heavy === "left" ? "right" : "left";
      const inner = b > 0 ? balanceOf(cur[heavy]) < 0 : balanceOf(cur[heavy]) > 0;
      const first = b > 0 ? "L" : "R";
      const kind = first + (inner ? (first === "L" ? "R" : "L") : first);
      const why = t("{0} has balance {1} and its child {2} has {3}: case {4}.", cur.key, b, cur[heavy].key, balanceOf(cur[heavy]), kind);
      record({
        root: attach(up, cur),
        current: cur.key,
        tag: "unbalanced",
        fix: `${kind} (${cur.key})`,
        message: why,
        ask: { text: t("{0} is out of balance ({1}). Which repair fits?", cur.key, b), options: CASES.map(caseLabel), answer: caseLabel(kind), why },
      });
      const say = (n, side) => (side === "left" ? t("Rotate {0} to the left.", n.key) : t("Rotate {0} to the right.", n.key));
      if (inner) {
        const child = cur[heavy];
        cur = withChild(cur, heavy, rotate(child, heavy));
        record({ root: attach(up, cur), current: child.key, tag: "inner", message: say(child, heavy) });
      }
      const top = cur;
      cur = rotate(cur, away);
      record({ root: attach(up, cur), current: top.key, tag: "outer", message: say(top, away) });
      sub = cur;
    }
    return sub;
  };

  const settle = (steps, sub) => (avl ? repair(steps, sub) : attach(steps, sub));

  if (type === "search") {
    record(
      node
        ? { root, current: key, seen, looked: key, found: key, tag: "found", message: t("Found {0} after {1} comparisons.", key, path.length + 1) }
        : { root, seen, tag: "place", message: t("The place where {0} would be is empty: not in the tree.", key) }
    );
    return root;
  }
  if (type === "insert") {
    if (node) {
      record({ root, current: key, seen, looked: key, tag: "found", message: t("{0} is already in the tree, nothing changes.", key) });
      return root;
    }
    const leaf = make(key, null, null);
    record({ root: attach(path, leaf), current: key, seen, tag: "place", message: t("Empty place found: insert {0} here.", key) });
    return settle(path, leaf);
  }

  // delete
  if (!node) {
    record({ root, seen, tag: "place", message: t("{0} is not in the tree, nothing to delete.", key) });
    return root;
  }
  if (!node.left || !node.right) {
    const child = node.left ?? node.right;
    record({
      root,
      current: key,
      seen,
      looked: key,
      tag: "found",
      message: child ? t("{0} has one child, so {1} moves up into its place.", key, child.key) : t("{0} is a leaf, so it is simply removed.", key),
    });
    record({ root: attach(path, child), seen, tag: "remove", message: t("{0} is gone.", key) });
    return settle(path, child);
  }
  const down = [];
  let next = node.right;
  while (next.left) {
    down.push([next, "left"]);
    next = next.left;
  }
  const why = t("{0} is the smallest key on the right of {1}, so it takes that place.", next.key, key);
  const nearby = [...new Set([next.key, node.left.key, node.right.key, ...keysOf(node).filter((k) => k !== key)])].slice(0, 4);
  record({
    root,
    current: key,
    seen,
    looked: key,
    found: next.key,
    tag: "successor",
    message: why,
    ask: { text: t("{0} has two children. Which key from its right side takes its place?", key), options: nearby.sort((a, b) => a - b).map(String), answer: String(next.key), why, hideFound: true },
  });
  const full = [...path, [make(next.key, node.left, node.right), "right"], ...down];
  record({ root: attach(full, next.right), current: next.key, tag: "remove", message: t("{0} now holds the place of {1}.", next.key, key) });
  return settle(full, next.right);
}

// Runs every operation in turn. Each step knows its operation (op), so a table can be made of it.
export function runTree(ops, avl) {
  const steps = [];
  let root = null;
  ops.forEach((op, i) => {
    const record = (s) => steps.push({ current: null, seen: [], looked: null, found: null, fix: null, tag: null, message: "", ask: null, op: i, ...s });
    record({ root, message: opLabel(op) });
    root = applyOp(root, op, avl, record);
    record({ root, message: t("Done: {0}. Height {1}, {2} keys.", opLabel(op), height(root), keysOf(root).length) });
  });
  return steps;
}

export const opLabel = ({ type, key }) =>
  ({ insert: t("insert {0}", key), delete: t("delete {0}", key), search: t("search {0}", key) })[type];

// One row per operation, the way it is written on paper.
export function treeTable(steps, upTo, ops, avl) {
  const header = [t("Operation"), t("Path"), ...(avl ? [t("Repair")] : []), t("Height")];
  const rows = [];
  for (const s of steps.slice(0, upTo + 1)) {
    const row = (rows[s.op] ??= { path: [], fix: [], h: 0 });
    if (s.looked !== null) row.path.push(s.looked);
    if (s.fix) row.fix.push(s.fix);
    row.h = height(s.root);
  }
  return {
    header,
    rows: rows.map((r, i) => ({ mark: -1, cells: [opLabel(ops[i]), r.path.join(" → "), ...(avl ? [r.fix.join(", ")] : []), String(r.h)] })),
  };
}

// Positions for drawing: x follows the sorted order, y the depth.
export function layout(root) {
  const nodes = [];
  const walk = (n, depth, parent) => {
    if (!n) return;
    walk(n.left, depth + 1, n.key);
    nodes.push({ key: n.key, col: nodes.length, depth, parent, balance: balanceOf(n) });
    walk(n.right, depth + 1, n.key);
  };
  walk(root, 0, null);
  return nodes;
}
