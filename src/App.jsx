import { lazy, Suspense, useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import GraphPage from "./pages/GraphPage.jsx";
import SortingPage from "./pages/SortingPage.jsx";
import TreePage from "./pages/TreePage.jsx";
import DpPage from "./pages/DpPage.jsx";
import { getLang, saveLang, t } from "./i18n.js";
import { getTheme, saveTheme } from "./theme.js";

// The charts library is most of the bundle, so load it only when this tab opens.
const ComparisonPage = lazy(() => import("./pages/ComparisonPage.jsx"));

const TABS = [
  { id: "graph", label: "Graph search", Page: GraphPage },
  { id: "sorting", label: "Sorting", Page: SortingPage },
  { id: "trees", label: "Trees", Page: TreePage },
  { id: "dp", label: "Dynamic programming", Page: DpPage },
  { id: "compare", label: "Comparison", Page: ComparisonPage },
];

// The tab lives in the address (#sorting), so reload, Back and shared links work.
const tabFromHash = (hash) => {
  const id = hash.slice(1).split("=")[0];
  return TABS.some((x) => x.id === id) ? id : "graph";
};

export default function App() {
  const [hash, setHash] = useState(location.hash);
  const [theme, setTheme] = useState(getTheme);
  const tab = tabFromHash(hash);
  const dark = theme === "dark";
  const switchTheme = () => {
    const next = dark ? "light" : "dark";
    saveTheme(next);
    setTheme(next);
  };
  useEffect(() => {
    const onHash = () => setHash(location.hash);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const { Page } = TABS.find((x) => x.id === tab);

  return (
    <div className="min-h-screen">
      <header className="border-b border-rule">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-10 px-4 sm:px-6">
          <h1 className="py-3 text-lg font-bold tracking-tight">Algorithm Visualizer</h1>
          <div className="ml-auto flex items-center gap-1 lg:order-last">
            <button className="btn border-transparent text-muted hover:text-ink" lang={getLang() === "vi" ? "en" : "vi"} onClick={() => saveLang(getLang() === "vi" ? "en" : "vi")}>
              {getLang() === "vi" ? "English" : "Tiếng Việt"}
            </button>
            <button
              className="btn w-9 border-transparent px-0 text-muted hover:text-ink"
              onClick={switchTheme}
              aria-label={dark ? t("Light theme") : t("Dark theme")}
              title={dark ? t("Light theme") : t("Dark theme")}
            >
              {dark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
          <nav className="-mb-px flex w-full gap-6 overflow-x-auto lg:w-auto" aria-label={t("Pages")}>
            {TABS.map(({ id, label }) => (
              <button
                key={id}
                onClick={() => tab !== id && (location.hash = id)}
                aria-current={tab === id ? "page" : undefined}
                className={`whitespace-nowrap border-b-2 py-3 text-[15px] lg:py-4 font-medium transition-colors ${
                  tab === id ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {t(label)}
              </button>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 lg:pb-6">
        <Suspense fallback={<p className="text-sm text-muted">{t("Loading…")}</p>}>
          {/* The key makes a graph link opened in this same tab load its graph. */}
          <Page key={hash.startsWith("#graph=") ? hash : tab} />
        </Suspense>
      </main>
    </div>
  );
}
