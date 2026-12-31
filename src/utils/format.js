// Number formatting helpers shared by the visualizers and charts.

import { getLang } from "../i18n.js";

const decimal = (s) => (getLang() === "vi" ? s.replace(".", ",") : s);

export const fmt = (x) => (Number.isInteger(x) ? String(x) : decimal(x.toFixed(1)));

export const compact = (v) => new Intl.NumberFormat(getLang(), { notation: "compact", maximumFractionDigits: 1 }).format(v);

export const full = (v) => new Intl.NumberFormat(getLang()).format(v);

export const ms = (v) => `${decimal(v.toFixed(2))} ms`;
