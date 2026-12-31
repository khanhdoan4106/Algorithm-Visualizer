// Pseudocode shown next to the animation. Each line is [indent, text, tag?]; the line whose
// tag equals the current step's tag is highlighted.

export const SORT_PSEUDOCODE = {
  bubble: [
    [0, "repeat"],
    [1, "for each j in the unsorted part"],
    [2, "if a[j] > a[j + 1]", "compare"],
    [3, "swap them", "swap"],
    [1, "the last unsorted value is now in place"],
    [0, "until a pass makes no swap"],
  ],
  selection: [
    [0, "for i ← 0 to n − 2"],
    [1, "min ← i"],
    [1, "for j ← i + 1 to n − 1"],
    [2, "if a[j] < a[min]: min ← j", "compare"],
    [1, "swap a[i] and a[min]", "swap"],
  ],
  insertion: [
    [0, "for i ← 1 to n − 1"],
    [1, "j ← i"],
    [1, "while j > 0 and a[j − 1] > a[j]", "compare"],
    [2, "swap them, j ← j − 1", "swap"],
  ],
  merge: [
    [0, "sort(lo, hi)"],
    [1, "if lo ≥ hi: return"],
    [1, "sort the left half, sort the right half"],
    [1, "while both halves have values left"],
    [2, "compare their first values", "compare"],
    [2, "write the smaller one", "write"],
    [1, "write what is left of the other half", "rest"],
  ],
  quick: [
    [0, "sort(lo, hi)"],
    [1, "pivot ← a[hi], i ← lo", "pivot"],
    [1, "for j ← lo to hi − 1"],
    [2, "if a[j] < pivot", "compare"],
    [3, "swap a[i] and a[j], i ← i + 1", "swap"],
    [1, "swap a[i] and the pivot", "place"],
    [1, "sort(lo, i − 1), sort(i + 1, hi)"],
  ],
  heap: [
    [0, "sift down every parent to build a max-heap"],
    [0, "for end ← n − 1 down to 1"],
    [1, "swap the root and a[end]", "extract"],
    [1, "sift down the new root"],
    [0, "sift down(i)"],
    [1, "find the largest of i and its children", "compare"],
    [1, "if it is a child: swap, continue from there", "swap"],
  ],
};

const bestFirst = (key) => [
  [0, "dist[start] ← 0, all others ← ∞", "start"],
  [0, "while the open set is not empty"],
  [1, `u ← open node with the smallest ${key}`, "take"],
  [1, "if u = target: stop"],
  [1, "for each edge u → v with weight w"],
  [2, "if dist[u] + w < dist[v]", "skip"],
  [3, "dist[v] ← dist[u] + w, parent[v] ← u", "discover"],
  [0, "follow the parents back from the target", "path"],
];

export const GRAPH_PSEUDOCODE = {
  bfs: [
    [0, "enqueue start", "start"],
    [0, "while the queue is not empty"],
    [1, "u ← dequeue, if u = target: stop", "take"],
    [1, "for each neighbor v of u"],
    [2, "if v is already discovered: skip", "skip"],
    [2, "else: parent[v] ← u, enqueue v", "discover"],
    [0, "follow the parents back from the target", "path"],
  ],
  dfs: [
    [0, "push start", "start"],
    [0, "while the stack is not empty"],
    [1, "u ← pop"],
    [1, "if u is already visited: skip", "skip"],
    [1, "mark u as visited, if u = target: stop", "take"],
    [1, "push the unvisited neighbors of u", "discover"],
    [0, "follow the parents back from the target", "path"],
  ],
  dijkstra: bestFirst("dist"),
  astar: bestFirst("dist + h"),
  prim: [
    [0, "key[start] ← 0, all others ← ∞", "start"],
    [0, "while some node waits outside the tree"],
    [1, "u ← waiting node with the smallest key, add it", "take"],
    [1, "for each edge u – v, v outside the tree"],
    [2, "if w < key[v]", "skip"],
    [3, "key[v] ← w, parent[v] ← u", "discover"],
    [0, "the edges v – parent[v] are the tree", "path"],
  ],
  kruskal: [
    [0, "sort the edges by weight", "start"],
    [0, "for each edge u – v, lightest first", "take"],
    [1, "if u and v are in the same tree: skip", "skip"],
    [1, "else: keep the edge, join the two trees", "discover"],
    [0, "the kept edges are the tree", "path"],
  ],
};

const treeWalk = [
  [0, "node ← root"],
  [0, "while node is not empty and key ≠ node.key"],
  [1, "go left if key < node.key, else right", "compare"],
  [0, "empty place: insert here, or key not found", "place"],
  [0, "key found: stop the search, or delete it", "found"],
  [1, "two children: the smallest key on the right takes over", "successor"],
  [1, "one child or none: that child moves up", "remove"],
];
export const TREE_PSEUDOCODE = {
  bst: treeWalk,
  avl: [
    ...treeWalk,
    [0, "after a change, walk back up to the root"],
    [1, "balance ← height(left) − height(right)", "balance"],
    [1, "if the balance is outside −1 to 1", "unbalanced"],
    [2, "LR or RL: first rotate the child", "inner"],
    [2, "rotate the node itself", "outer"],
  ],
};

export const DP_PSEUDOCODE = {
  lcs: [
    [0, "row 0 and column 0 ← 0", "base"],
    [0, "for each cell (i, j), row by row"],
    [1, "same letter: d[i−1][j−1] + 1", "match"],
    [1, "else: max(d[i−1][j], d[i][j−1])", "differ"],
    [0, "trace back from the last cell", "trace"],
  ],
  edit: [
    [0, "d[i][0] ← i, d[0][j] ← j", "base"],
    [0, "for each cell (i, j), row by row"],
    [1, "same letter: d[i−1][j−1]", "match"],
    [1, "else: 1 + min(diagonal, above, left)", "differ"],
    [0, "trace back from the last cell", "trace"],
  ],
  knapsack: [
    [0, "row 0 ← 0", "base"],
    [0, "for each item i, for each capacity j"],
    [1, "too heavy: d[i−1][j]", "skip"],
    [1, "else: max(d[i−1][j], d[i−1][j−w] + v)", "choose"],
    [0, "trace back from the last cell", "trace"],
  ],
  coins: [
    [0, "d[i][0] ← 0, the rest of row 0 ← ∞", "base"],
    [0, "for each coin i, for each amount j"],
    [1, "coin too large: d[i−1][j]", "skip"],
    [1, "else: min(d[i−1][j], d[i][j−c] + 1)", "choose"],
    [0, "trace back from the last cell", "trace"],
  ],
  lis: [
    [0, "start with an empty row", "base"],
    [0, "for each position j, left to right"],
    [1, "no smaller value before a[j]: 1", "alone"],
    [1, "else: 1 + the largest d[k], k < j, a[k] < a[j]", "extend"],
    [0, "trace back from the largest cell", "trace"],
  ],
};
