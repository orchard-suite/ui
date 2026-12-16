import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
function Svg({ children, ...props }) {
    return (_jsx("svg", { viewBox: "0 0 24 24", width: "1em", height: "1em", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, ...props, children: children }));
}
export const ChevronDown = (p) => _jsx(Svg, { ...p, children: _jsx("path", { d: "m6 9 6 6 6-6" }) });
export const ChevronRight = (p) => _jsx(Svg, { ...p, children: _jsx("path", { d: "m9 18 6-6-6-6" }) });
export const ArrowUp = (p) => _jsxs(Svg, { ...p, children: [_jsx("path", { d: "m5 12 7-7 7 7" }), _jsx("path", { d: "M12 19V5" })] });
export const ArrowDown = (p) => _jsxs(Svg, { ...p, children: [_jsx("path", { d: "M12 5v14" }), _jsx("path", { d: "m19 12-7 7-7-7" })] });
export const Plus = (p) => _jsxs(Svg, { ...p, children: [_jsx("path", { d: "M5 12h14" }), _jsx("path", { d: "M12 5v14" })] });
