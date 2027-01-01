# Algorithm Visualizer

An interactive visualizer for graph algorithms (BFS, DFS, Dijkstra, A*, Prim, Kruskal),
sorting (Bubble, Selection, Insertion, Merge, Quick, Heap), search trees (BST, AVL) and
dynamic programming, built with React + Vite + Tailwind CSS. Fonts (IBM Plex Sans, Source Serif 4) are
self-hosted through Fontsource.

## [▶ Open the live demo](https://khanhdoan4106.github.io/Algorithm-Visualizer/)

[![Breadth-first search halfway through, with the pseudocode line highlighted](docs/screenshot.png)](https://khanhdoan4106.github.io/Algorithm-Visualizer/)

## Features

- Step-by-step visualization (Previous / Play / Pause / Next / Reset + speed
  control) for every algorithm
- Pseudocode in a pocket notebook next to the animation, with the line behind
  the current step highlighted
- The sentence for the current step sits above the picture. On a phone the play
  buttons stay at the bottom edge and the graph is drawn with larger text
- Edge weights are shown only for the algorithms that use them
- Keyboard: Space plays or pauses, ← and → step, Home and End jump
- **Quiz me:** playback stops before each decision and you say which node comes
  out next (or whether Kruskal keeps the edge). It works on any graph you draw,
  accepts every right answer when keys tie, and explains the wrong ones
- **Trees:** insert, find and delete in a BST or an AVL tree, with every rotation
  shown as its own step
- **Dynamic programming:** the table fills cell by cell, with the cells each answer
  was built from
- English and Vietnamese, light and dark theme. Pseudocode, complexity and the
  table by hand fold away, and the page remembers which ones you keep open
- **Table by hand:** the run written out as the table an exam asks for, copied as
  Markdown with one click
- Graph algorithms: BFS, DFS, Dijkstra, A*, Prim, Kruskal — all running on a shared demo
  graph or a graph you draw yourself
- Custom graph builder: add/delete nodes and edges, edit weights,
  directed/undirected, weighted/unweighted, random graph generator
  (max 12 nodes), undo, and a link that opens the same graph; your last graph is
  kept in the browser
- Sorting visualizer: random array generator with special cases (ascending,
  descending, nearly sorted, few unique values, all same), plus manual array
  input
- Algorithm Comparison page: benchmark all sorting algorithms and BFS vs DFS
  on large inputs (up to thousands of elements/nodes), with charts
- Complexity panels (best/average/worst/space) for every algorithm
- Textbook-style colours: white / gray / black vertices as in CLRS, a
  highlighter for the current step and red for the final path; the search
  frontier is drawn as a real queue, stack or priority queue

## Getting started

Requires [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install      # first time only
npm run dev      # open http://localhost:5173
npm run build    # production build into dist/
npm test         # checks every algorithm on random inputs
```

## Project structure

```
.
├── .github/workflows/deploy.yml   # build & deploy to GitHub Pages on every push to main
├── docs/screenshot.png            # picture in this README
├── public/                        # static files copied as-is (favicon)
├── src/
│   ├── algorithms/
│   │   ├── graphSearch.js         # BFS, DFS, Dijkstra, A*, Prim, Kruskal (step-by-step snapshots)
│   │   ├── quiz.js                # questions for quiz mode
│   │   ├── trace.js               # the table by hand
│   │   ├── tree.js                # BST and AVL trees
│   │   ├── dp.js                  # dynamic programming tables
│   │   ├── sorting.js             # Bubble, Selection, Insertion, Merge, Quick, Heap
│   │   └── benchmark.js           # fast BFS/DFS statistics for large graphs
│   ├── generators/
│   │   ├── arrayGenerator.js      # random / sorted / reversed / ... input arrays
│   │   └── graphGenerator.js      # random small graphs and large benchmark graphs
│   ├── data/
│   │   ├── complexity.js          # best / average / worst / space tables
│   │   ├── pseudocode.js          # pseudocode lines and the steps they belong to
│   │   ├── demoGraph.js           # canvas size and the default demo graph
│   │   └── theme.js               # colours used inside SVG and charts (CSS variables)
│   ├── components/                # Controls, Pseudocode, ComplexityPanel, FrontierStrip (queue / stack view), Quiz, TraceTable, Fold
│   ├── hooks/usePlayer.js         # playback state shared by all visualizers
│   ├── pages/                     # GraphPage, SortingPage, TreePage, DpPage, ComparisonPage
│   ├── utils/                     # number formatting, graph links
│   ├── i18n.js                    # Vietnamese text and the language switch
│   ├── theme.js                   # light / dark choice, saved in the browser
│   ├── App.jsx                    # tab navigation
│   ├── index.html                 # HTML shell
│   └── main.jsx                   # entry point
├── tests/                         # algorithm and link tests (node --test)
├── package.json
└── vite.config.js                 # Vite + Tailwind + PostCSS config (single file)
```

## Deployment

Every push to `main` builds the app and publishes it to GitHub Pages via
GitHub Actions. One-time setup: **Settings → Pages → Source: GitHub Actions**.

