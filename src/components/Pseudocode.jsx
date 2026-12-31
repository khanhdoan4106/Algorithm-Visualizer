import { t } from "../i18n.js";
import Fold from "./Fold.jsx";

// Pseudocode in a pocket notebook, with the line behind the current step marked by the highlighter.
export default function Pseudocode({ lines, tag }) {
  return (
    <Fold id="pseudocode" title={t("Pseudocode")} open>
      <ol className="notebook">
        {lines.map(([indent, text, lineTag], i) => {
          const active = lineTag !== undefined && lineTag === tag;
          return (
            <li key={i} aria-current={active ? "step" : undefined} style={{ paddingLeft: indent * 14 }}>
              <span className={active ? "marker" : undefined}>{t(text)}</span>
            </li>
          );
        })}
      </ol>
    </Fold>
  );
}
