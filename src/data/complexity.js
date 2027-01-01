export const GRAPH_COMPLEXITY = {
  bfs: {
    best: "O(1)",
    average: "O(V + E)",
    worst: "O(V + E)",
    space: "O(V)",
    note: "Explores level by level with a FIFO queue. Finds the path with the fewest edges, but ignores weights.",
  },
  dfs: {
    best: "O(1)",
    average: "O(V + E)",
    worst: "O(V + E)",
    space: "O(V)",
    note: "Goes as deep as possible with a LIFO stack before backtracking. Does not guarantee a shortest path.",
  },
  dijkstra: {
    best: "O(E + V log V)",
    average: "O((V + E) log V)",
    worst: "O((V + E) log V)",
    space: "O(V)",
    note: "Always expands the closest unvisited node. Optimal for non-negative weights. (This demo scans an array instead of a heap: O(V²).)",
  },
  astar: {
    best: "O(d)",
    average: "O((V + E) log V)",
    worst: "O((V + E) log V)",
    space: "O(V)",
    note: "Dijkstra guided by a heuristic h(n) (scaled straight-line distance here). With an admissible h it stays optimal while usually expanding fewer nodes.",
  },
  prim: {
    best: "O(E + V log V)",
    average: "O((V + E) log V)",
    worst: "O((V + E) log V)",
    space: "O(V)",
    note: "Grows one tree, always through the lightest edge that leaves it. Same loop as Dijkstra, but the key is a single edge, not a whole path. (This demo scans an array instead of a heap: O(V²).)",
  },
  kruskal: {
    best: "O(E log E)",
    average: "O(E log E)",
    worst: "O(E log E)",
    space: "O(V + E)",
    note: "Sorting the edges dominates. A union-find structure tells whether an edge would close a cycle. (This demo follows plain parent links, without union by rank.)",
  },
};

export const SORT_COMPLEXITY = {
  bubble: {
    best: "O(n)",
    average: "O(n²)",
    worst: "O(n²)",
    space: "O(1)",
    note: "Repeatedly swaps adjacent out-of-order pairs. Stable. Stops early when a pass makes no swaps.",
  },
  selection: {
    best: "O(n²)",
    average: "O(n²)",
    worst: "O(n²)",
    space: "O(1)",
    note: "Selects the minimum of the unsorted part each pass. At most n−1 swaps, not stable.",
  },
  insertion: {
    best: "O(n)",
    average: "O(n²)",
    worst: "O(n²)",
    space: "O(1)",
    note: "Slides each value left into the sorted part. Stable, and very fast on short or nearly sorted input.",
  },
  merge: {
    best: "O(n log n)",
    average: "O(n log n)",
    worst: "O(n log n)",
    space: "O(n)",
    note: "Divide and conquer: split in halves, sort each half, merge. Stable, needs an auxiliary array.",
  },
  quick: {
    best: "O(n log n)",
    average: "O(n log n)",
    worst: "O(n²)",
    space: "O(log n)",
    note: "Partitions around a pivot (last element, Lomuto scheme). Worst case on already-sorted or all-equal input.",
  },
  heap: {
    best: "O(n log n)",
    average: "O(n log n)",
    worst: "O(n log n)",
    space: "O(1)",
    note: "Builds a max-heap, then repeatedly moves the root to the end. In-place, not stable.",
  },
};

export const TREE_COMPLEXITY = {
  bst: {
    best: "O(1)",
    average: "O(log n)",
    worst: "O(n)",
    space: "O(n)",
    note: "Every operation follows one path down. Keys that arrive in sorted order make a chain, and then it is no faster than a list.",
  },
  avl: {
    best: "O(1)",
    average: "O(log n)",
    worst: "O(log n)",
    space: "O(n)",
    note: "The two sides of every node differ by at most 1 in height, so the tree is at most about 1.44 log₂ n high. An insertion needs at most one repair, a deletion may need one at every level.",
  },
};

const wholeTable = (cells, note) => ({ best: cells, average: cells, worst: cells, space: cells, note });
export const DP_COMPLEXITY = {
  lcs: wholeTable("O(mn)", "m and n are the lengths of the two words. Two rows are enough for the length alone; the trace needs the whole table."),
  edit: wholeTable("O(mn)", "Also called Levenshtein distance: the fewest letters to add, delete or change. Spell checkers use it to rank suggestions."),
  knapsack: wholeTable("O(nW)", "n items, capacity W. The time depends on the value of W, not on its number of digits, so this is called pseudo-polynomial."),
  coins: wholeTable("O(nS)", "n coin values, amount S. Always taking the largest coin can fail: 6 with coins 1, 3, 4 gives 4 + 1 + 1, but 3 + 3 is better."),
  lis: { best: "O(n²)", average: "O(n²)", worst: "O(n²)", space: "O(n)", note: "Each position looks back at all earlier ones. A version with binary search takes O(n log n)." },
};
