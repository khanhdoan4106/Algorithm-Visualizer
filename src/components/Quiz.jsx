import { Check, X } from "lucide-react";
import { t } from "../i18n.js";
import Rich from "./Rich.jsx";

export default function Quiz({ question, label, onAnswer, feedback, score }) {
  return (
    <div className="space-y-3">
      {feedback && (
        <p className="flex items-start gap-1.5 text-sm">
          {feedback.ok ? <Check size={18} className="shrink-0" /> : <X size={18} className="shrink-0 text-redpen" />}
          <span>
            <span className="font-semibold">{feedback.ok ? t("Right.") : t("Not this time.")}</span> {feedback.why}
          </span>
        </p>
      )}
      {question && (
        <>
          <p className="text-lg font-medium leading-snug sm:text-xl">{question.text}</p>
          <div className="flex flex-wrap gap-2">
            {question.options.map((o) => (
              <button key={o} className="btn min-w-[44px]" onClick={() => onAnswer(o)}>
                {question.kind === "node" ? label(o) : o}
              </button>
            ))}
          </div>
          {question.kind === "node" && <p className="text-[13px] text-muted">{t("You can also click the node on the paper.")}</p>}
        </>
      )}
      <p className="text-sm text-muted">
        <Rich text="{0} right out of {1}" values={[score.right, score.total]} />
        {score.streak > 2 && t(", {0} in a row", score.streak)}
      </p>
    </div>
  );
}
