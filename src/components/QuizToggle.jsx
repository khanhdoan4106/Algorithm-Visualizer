import { t } from "../i18n.js";

export default function QuizToggle({ checked, onChange }) {
  return (
    <label className="tap flex items-center gap-2 text-sm">
      <input type="checkbox" className="accent-ink" checked={checked} onChange={onChange} />
      {t("Quiz me on each next step")}
    </label>
  );
}
