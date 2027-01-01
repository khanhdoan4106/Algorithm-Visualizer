import { useState } from "react";
import { Copy } from "lucide-react";
import { toMarkdown } from "../algorithms/trace.js";
import { t } from "../i18n.js";
import Fold from "./Fold.jsx";

export function CopyTable({ table }) {
  const [note, setNote] = useState("");
  const copy = () =>
    navigator.clipboard.writeText(toMarkdown(table)).then(
      () => setNote(t("Copied")),
      () => setNote(t("The browser blocked copying"))
    );
  return (
    <span className="flex items-center gap-3 text-[13px] text-muted">
      <span role="status">{note}</span>
      <button className="btn whitespace-nowrap" onClick={copy} onBlur={() => setNote("")}>
        <Copy size={14} /> {t("Copy as Markdown")}
      </button>
    </span>
  );
}

// The same run written out the way it is done by hand on paper.
export default function HandTable({ table, note }) {
  return (
    <Fold id="hand-table" title={t("Table by hand")}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-ink">
              {table.header.map((h) => (
                <th key={h} scope="col" className="px-2 py-1.5 text-left font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, r) => (
              <tr key={r} className="border-b border-rule">
                {row.cells.map((c, i) => (
                  <td key={i} className="whitespace-nowrap px-2 py-1.5">
                    {i === row.mark && c ? <span className="border-b-2 border-redpen font-semibold">{c}</span> : c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
        <p className="text-[13px] text-muted">{note}</p>
        <CopyTable table={table} />
      </div>
    </Fold>
  );
}
