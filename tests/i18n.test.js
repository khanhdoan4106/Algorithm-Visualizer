// Every English text of the app needs a Vietnamese one with the same placeholders.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import VI from "../src/data/vi.js";
import { setLang, t } from "../src/i18n.js";
import { SORT_COMPLEXITY, GRAPH_COMPLEXITY, TREE_COMPLEXITY, DP_COMPLEXITY } from "../src/data/complexity.js";
import { SORT_PSEUDOCODE, GRAPH_PSEUDOCODE, TREE_PSEUDOCODE, DP_PSEUDOCODE } from "../src/data/pseudocode.js";
import { ARRAY_CASES } from "../src/generators/arrayGenerator.js";
import { DP_PROBLEMS } from "../src/algorithms/dp.js";

const string = String.raw`"((?:[^"\\]|\\.)*)"`;

export function texts() {
  const found = new Set();
  const files = readdirSync("src", { recursive: true }).filter((f) => /\.jsx?$/.test(f) && !/vi\.js$/.test(f));
  for (const f of files) {
    const code = readFileSync(`src/${f}`, "utf8");
    for (const re of [String.raw`\bt\(\s*${string}`, `<Rich text=${string}`, `\\b(?:label|hint|note|frontier|head|tail): ${string}`, `^  \\["\\w+", ${string}\\],$`, `^  \\["[\\w-]+", ${string}\\],\\r?$`, `^  message: ${string}`]) {
      for (const m of code.matchAll(new RegExp(re, "gm"))) if (m[1].length > 1) found.add(m[1]);
    }
  }
  for (const c of [SORT_COMPLEXITY, GRAPH_COMPLEXITY, TREE_COMPLEXITY, DP_COMPLEXITY]) for (const i of Object.values(c)) found.add(i.note);
  for (const c of [SORT_PSEUDOCODE, GRAPH_PSEUDOCODE, TREE_PSEUDOCODE, DP_PSEUDOCODE]) for (const lines of Object.values(c)) for (const l of lines) found.add(l[1]);
  for (const l of Object.values(ARRAY_CASES)) found.add(l);
  for (const p of Object.values(DP_PROBLEMS)) found.add(p.name).add(p.short);
  for (const s of ["Queue", "Stack", "Priority queue", "Open set", "Binary search tree", "AVL tree", "start", "target"]) found.add(s);
  return [...found];
}

test("every text has a Vietnamese translation with the same placeholders", () => {
  const holes = (s) => [...new Set(s.match(/\{\d\}/g) ?? [])].sort().join();
  const all = texts();
  assert.ok(all.length > 200);
  assert.deepEqual(all.filter((s) => !(s in VI)), []);
  for (const s of all) assert.equal(holes(VI[s]), holes(s), s);
  assert.deepEqual(Object.keys(VI).filter((s) => !all.includes(s)), [], "translations nobody uses");
});

test("t fills placeholders in both languages", () => {
  assert.equal(t("{0} of {1}", 2, 9), "2 of 9");
  setLang("vi");
  assert.equal(t("{0} of {1}", 2, 9), "2 trên 9");
  setLang("en");
});
