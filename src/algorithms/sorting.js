// Sorting algorithms written against a small "context" object, so the same code can either
// record visual snapshots (recordSort) or just count operations for benchmarks (countSort).
import { t } from "../i18n.js";


function bubbleSort(c) {
  const n = c.a.length;
  for (let i = 0; i < n - 1; i++) {
    let swapped = false;
    for (let j = 0; j < n - 1 - i; j++) {
      if (c.compare(j, j + 1) > 0) {
        c.swap(j, j + 1);
        swapped = true;
      }
    }
    c.markSorted(n - 1 - i);
    if (!swapped) break;
  }
  c.markAll();
}

function selectionSort(c) {
  const n = c.a.length;
  for (let i = 0; i < n - 1; i++) {
    let min = i;
    for (let j = i + 1; j < n; j++) {
      if (c.compare(j, min) < 0) min = j;
    }
    if (min !== i) c.swap(i, min);
    c.markSorted(i);
  }
  c.markAll();
}

// Written with swaps (instead of shifting) so every move is visible as one step.
function insertionSort(c) {
  const n = c.a.length;
  for (let i = 1; i < n; i++) {
    for (let j = i; j > 0 && c.compare(j - 1, j) > 0; j--) c.swap(j - 1, j);
  }
  c.markAll();
}

function mergeSort(c) {
  const a = c.a;
  const aux = new Array(a.length);
  const merge = (lo, mid, hi) => {
    for (let k = lo; k <= hi; k++) aux[k] = a[k];
    let i = lo;
    let j = mid + 1;
    for (let k = lo; k <= hi; k++) {
      if (i > mid) c.write(k, aux[j++], "rest");
      else if (j > hi) c.write(k, aux[i++], "rest");
      else if (c.compareValues(aux[i], aux[j], [i, j]) <= 0) c.write(k, aux[i++]);
      else c.write(k, aux[j++]);
    }
  };
  const sort = (lo, hi) => {
    if (lo >= hi) return;
    const mid = (lo + hi) >> 1;
    sort(lo, mid);
    sort(mid + 1, hi);
    merge(lo, mid, hi);
  };
  sort(0, a.length - 1);
  c.markAll();
}

// Iterative (explicit stack) so large sorted inputs do not overflow the call stack.
function quickSort(c) {
  const stack = [[0, c.a.length - 1]];
  while (stack.length) {
    const [lo, hi] = stack.pop();
    if (lo >= hi) {
      if (lo === hi) c.markSorted(lo);
      continue;
    }
    c.pivot(hi);
    let i = lo;
    for (let j = lo; j < hi; j++) {
      if (c.compare(j, hi) < 0) {
        if (i !== j) c.swap(i, j);
        i++;
      }
    }
    if (i !== hi) c.swap(i, hi, "place");
    c.markSorted(i);
    stack.push([i + 1, hi]);
    stack.push([lo, i - 1]);
  }
  c.markAll();
}

function heapSort(c) {
  const n = c.a.length;
  const siftDown = (i, size) => {
    for (;;) {
      const l = 2 * i + 1;
      const r = l + 1;
      let big = i;
      if (l < size && c.compare(l, big) > 0) big = l;
      if (r < size && c.compare(r, big) > 0) big = r;
      if (big === i) return;
      c.swap(i, big);
      i = big;
    }
  };
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) siftDown(i, n);
  for (let end = n - 1; end > 0; end--) {
    c.swap(0, end, "extract");
    c.markSorted(end);
    siftDown(0, end);
  }
  c.markAll();
}

export const SORT_ALGORITHMS = {
  bubble: { name: "Bubble Sort", fn: bubbleSort },
  selection: { name: "Selection Sort", fn: selectionSort },
  insertion: { name: "Insertion Sort", fn: insertionSort },
  merge: { name: "Merge Sort", fn: mergeSort },
  quick: { name: "Quick Sort", fn: quickSort },
  heap: { name: "Heap Sort", fn: heapSort },
};

export function recordSort(key, input) {
  const a = [...input];
  const steps = [];
  const sorted = new Set();
  let comparisons = 0;
  let swaps = 0;
  // tag names the pseudocode line behind this step (see data/pseudocode.js)
  const snap = (type, indices, message, tag = type) =>
    steps.push({ array: [...a], type, tag, indices, sorted: [...sorted], comparisons, swaps, message });

  const c = {
    a,
    compare(i, j) {
      comparisons++;
      snap("compare", [i, j], t("Compare a[{0}] = {1} with a[{2}] = {3}.", i, a[i], j, a[j]));
      return a[i] - a[j];
    },
    compareValues(x, y, indices) {
      comparisons++;
      snap("compare", indices, t("Compare {0} with {1}.", x, y));
      return x - y;
    },
    swap(i, j, tag) {
      swaps++;
      [a[i], a[j]] = [a[j], a[i]];
      snap("swap", [i, j], t("Swap positions {0} and {1}.", i, j), tag);
    },
    write(k, v, tag) {
      swaps++;
      a[k] = v;
      snap("write", [k], t("Write {0} into position {1}.", v, k), tag);
    },
    pivot(p) {
      snap("pivot", [p], t("Choose pivot a[{0}] = {1}.", p, a[p]));
    },
    markSorted(i) {
      sorted.add(i);
    },
    markAll() {
      a.forEach((_, i) => sorted.add(i));
      snap("done", [], t("Sorted: {0} comparisons, {1} swaps or writes.", comparisons, swaps));
    },
  };

  snap("start", [], t("Initial array."));
  SORT_ALGORITHMS[key].fn(c);
  return steps;
}

export function countSort(key, input) {
  const a = [...input];
  let comparisons = 0;
  let swaps = 0;
  const c = {
    a,
    compare(i, j) {
      comparisons++;
      return a[i] - a[j];
    },
    compareValues(x, y) {
      comparisons++;
      return x - y;
    },
    swap(i, j) {
      swaps++;
      const kept = a[i];
      a[i] = a[j];
      a[j] = kept;
    },
    write(k, v) {
      swaps++;
      a[k] = v;
    },
    pivot() {},
    markSorted() {},
    markAll() {},
  };
  const t0 = performance.now();
  SORT_ALGORITHMS[key].fn(c);
  const time = performance.now() - t0;
  return { comparisons, swaps, time };
}
