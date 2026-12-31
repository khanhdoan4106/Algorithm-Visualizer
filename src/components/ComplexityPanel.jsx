import { t } from "../i18n.js";
import Fold from "./Fold.jsx";

// Complexity as a small textbook-style table: case on the left, notation set in math italics.
export default function ComplexityPanel({ title, info }) {
  const rows = [
    [t("Best case"), info.best],
    [t("Average case"), info.average],
    [t("Worst case"), info.worst],
    [t("Extra space"), info.space],
  ];
  return (
    <Fold id="complexity" title={t("{0}: complexity", title)}>
      <table className="w-full text-sm">
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label} className="border-b border-rule last:border-0">
              <th scope="row" className="py-1.5 text-left font-normal text-muted">
                {label}
              </th>
              <td className="math py-1.5 text-right text-base">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {info.note && <p className="mt-3 text-sm leading-relaxed text-muted">{t(info.note)}</p>}
    </Fold>
  );
}
