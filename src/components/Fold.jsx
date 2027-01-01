import { useState } from "react";
import { ChevronDown } from "lucide-react";

// A side panel that opens and closes, and stays the way you left it.
export default function Fold({ id, title, open = false, className = "", children }) {
  const key = `algorithm-visualizer:fold:${id}`;
  const [shown] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved === null ? open : saved === "1";
    } catch {
      return open;
    }
  });
  const onToggle = (e) => {
    try {
      localStorage.setItem(key, e.currentTarget.open ? "1" : "0");
    } catch {
      // storage blocked by the browser
    }
  };
  return (
    <details className={`panel fold ${className}`} open={shown} onToggle={onToggle}>
      <summary>
        <h2>{title}</h2>
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      {children}
    </details>
  );
}
