import { createElement, Fragment } from "react";
import { t } from "../i18n.js";

// A translated sentence with bold values in it, in whatever order the language puts them.
export default function Rich({ text, values }) {
  const parts = t(text).split(/\{(\d)\}/);
  return createElement(Fragment, null, ...parts.map((s, i) => (i % 2 ? <span className="font-semibold text-ink">{values[s]}</span> : s)));
}
