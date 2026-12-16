import { jsx as _jsx } from "react/jsx-runtime";
import { swatch, valueColor } from './colors.js';
/** A colour's chip: a tint of it behind its text, pulled toward the brightest ink so it reads in either theme. */
export const chipStyle = (c) => ({ background: `color-mix(in oklab, ${c} 16%, transparent)`, color: `color-mix(in oklab, ${c} var(--oui-chip-ink), var(--oui-text-strong))`, boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${c} 28%, transparent)` });
/** A short categorical value in the colour `valueColor` gives it. `label` is what shows when it is not the value itself. */
export function Chip({ value, label = value, def }) {
    return (_jsx("span", { className: "oui-chip", style: chipStyle(swatch(valueColor(def, value))), children: label }));
}
const LEVEL_NAME = { red: 'failing', amber: 'warning', green: 'healthy', grey: 'unknown' };
/** A status as a lamp: a shape and a colour for each level, so it reads without colour too. */
export function Lamp({ level, title }) {
    return _jsx("span", { role: "img", "aria-label": `Status: ${LEVEL_NAME[level]}`, className: `oui-lamp oui-lamp-${level}`, title: title });
}
