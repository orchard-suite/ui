import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
export const FACE_SAYS = {
    resting: 'Sprout',
    opened: 'Sprout is listening',
    turned: 'Sprout is looking at this page',
    working: 'Sprout is working',
    done: 'Sprout is done',
    failed: 'Sprout could not finish',
};
/**
 * Sprout's face: two leaves on a stem, in one color, clear at the size of a
 * letter. Each state is its own drawing. It moves once when its state changes
 * and is then still; a person who asks their system for less motion sees it
 * change with no motion. Small, the same drawing is Sprout's mark.
 */
export function SproutFace({ state, size = 20, label }) {
    return (_jsx("svg", { className: "sface", "data-state": state, width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", ...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true }), children: _jsxs("g", { className: "sf-plant", children: [_jsx("path", { className: "sf-stem", d: "M12 22V11" }), _jsx("path", { className: "sf-l", d: "M12 15C8 15 5 12.5 5 8.5C9 8.5 12 11 12 15Z", fill: "currentColor", fillOpacity: 0.18 }), _jsx("path", { className: "sf-r", d: "M12 12C12 8 14.5 5 18.5 5C18.5 9 16 12 12 12Z", fill: "currentColor", fillOpacity: 0.18 }), _jsx("circle", { className: "sf-bud", cx: 12, cy: 10, r: 1.4, fill: "currentColor", stroke: "none" })] }) }));
}
