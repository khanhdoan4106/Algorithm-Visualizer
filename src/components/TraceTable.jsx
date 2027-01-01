import { useMemo } from "react";
import { traceTable } from "../algorithms/trace.js";
import { t } from "../i18n.js";
import HandTable from "./HandTable.jsx";

export default function TraceTable({ steps, index, nodes, label, frontier }) {
  const table = useMemo(() => traceTable(steps, index, { nodes, label, frontier }), [steps, index, nodes, label, frontier]);
  return (
    <HandTable
      table={table}
      note={
        steps[0].dist
          ? t("Each cell is the best value so far and the node it comes from. Underlined: taken in that round, so it is final and left blank below.")
          : t("One row for each node taken, with what is waiting afterwards.")
      }
    />
  );
}
