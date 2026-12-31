import { useEffect, useRef } from "react";
import { Play, Pause, SkipBack, SkipForward, RotateCcw } from "lucide-react";
import { t } from "../i18n.js";

export default function Controls({ player }) {
  const { index, total, playing, speed, setSpeed, play, pause, next, prev, reset, seek } = player;

  const latest = useRef(player);
  latest.current = player;
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest("input, select, textarea")) return;
      // Space on a focused button already presses that button.
      if (e.key === " " && e.target.closest("button")) return;
      const p = latest.current;
      const action = { " ": p.playing ? p.pause : p.play, ArrowRight: p.next, ArrowLeft: p.prev, Home: p.reset, End: p.end }[e.key];
      if (!action) return;
      e.preventDefault();
      action();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="space-y-4">
      {/* On small screens these stay at the bottom edge, so the picture and the buttons are seen together. */}
      <div className="transport flex items-center gap-2">
        <button className="btn w-9 px-0" onClick={prev} disabled={index === 0} aria-label={t("Previous step")} title={`${t("Previous step")} (←)`}>
          <SkipBack size={16} />
        </button>
        {playing ? (
          <button className="btn btn-primary flex-1" onClick={pause} title={t("Space")}>
            <Pause size={16} /> {t("Pause")}
          </button>
        ) : (
          <button className="btn btn-primary flex-1" onClick={play} title={t("Space")}>
            <Play size={16} /> {index > 0 && index < total - 1 ? t("Resume") : t("Play")}
          </button>
        )}
        <button
          className="btn w-9 px-0"
          onClick={next}
          disabled={index >= total - 1}
          aria-label={t("Next step")}
          title={`${t("Next step")} (→)`}
        >
          <SkipForward size={16} />
        </button>
        <button className="btn w-9 px-0" onClick={reset} aria-label={t("Back to first step")} title={`${t("Back to first step")} (Home)`}>
          <RotateCcw size={16} />
        </button>
        <span className="min-w-[3.25rem] text-right text-sm font-medium lg:hidden" aria-hidden="true">
          {index + 1}/{total}
        </span>
      </div>
      <label className="block">
        <span className="label flex justify-between">
          <span>{t("Step")}</span>
          <span className="text-ink">
            {t("{0} of {1}", index + 1, total)}
          </span>
        </span>
        <input
          type="range"
          className="w-full"
          min={0}
          max={Math.max(0, total - 1)}
          value={index}
          onChange={(e) => seek(Number(e.target.value))}
        />
      </label>
      <label className="block">
        <span className="label flex justify-between">
          <span>{t("Speed")}</span>
          <span className="text-ink">{speed <= 3 ? t("Slow") : speed >= 8 ? t("Fast") : t("Normal")}</span>
        </span>
        <input
          type="range"
          className="w-full"
          min={1}
          max={10}
          value={speed}
          onChange={(e) => setSpeed(Number(e.target.value))}
        />
      </label>
    </div>
  );
}
