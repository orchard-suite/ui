import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// How a column's values share out the rows that matched, as one bar split in
// proportion: the chips at the foot of a listing.
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Chip } from './Chip.js';
import { swatch } from './colors.js';
/** Whether a press turns a pick round: Control, Command, or Option held. */
const turning = (event) => event.ctrlKey || event.metaKey || event.altKey || event.type === 'contextmenu';
/**
 * One bar for a column, each share in its value's colour so it matches the
 * chips above it. Hovering a share raises it and names it with its count.
 * Given `onPick`, a share is a button: a click keeps only its rows, and a
 * click with Control, Command, or Option held (or a right click) leaves them
 * out. The rest, which no one value names, is never picked.
 */
export function DistributionBar({ dist, total, colorOf, onPick }) {
    const [hover, setHover] = useState(null);
    const shares = dist.buckets.map((b) => ({ ...b, tone: b.value === null ? 'none' : colorOf(b.value) }));
    if (dist.other)
        shares.push({ value: null, label: 'Everything else', count: dist.other, tone: 'rest' });
    if (!total || !shares.length)
        return null;
    // Many shares sit closer together, so the small ones keep some width.
    const gap = shares.length > 10 ? 1 : shares.length > 4 ? 2 : 3;
    const shown = hover ? shares[hover.at] : undefined;
    const summary = shares.map((s) => `${s.label}: ${s.count}`).join(', ');
    const pick = (event, s) => {
        event.preventDefault();
        onPick?.(s.value, turning(event));
    };
    return (_jsxs("div", { role: onPick ? 'group' : 'img', "aria-label": summary, className: "oui-dist", style: { gap }, onMouseLeave: () => setHover(null), children: [shares.map((s, i) => {
                const look = `oui-share oui-share-${s.tone === 'none' || s.tone === 'rest' ? s.tone : 'value'}${hover?.at === i ? ' oui-share-up' : ''}${hover && hover.at !== i ? ' oui-share-dim' : ''}`;
                const style = { flex: `${s.count} 1 0`, background: s.tone === 'none' || s.tone === 'rest' ? undefined : swatch(s.tone) };
                const enter = (ev) => setHover({ at: i, box: ev.currentTarget.getBoundingClientRect() });
                if (!onPick || s.tone === 'rest')
                    return _jsx("div", { className: look, style: style, onMouseEnter: enter }, s.value ?? s.label);
                return (_jsx("button", { type: "button", "aria-label": `${s.label}: ${s.count} of ${total}. Keep only these; with Control held, leave them out.`, className: look, style: style, onMouseEnter: enter, onFocus: (ev) => setHover({ at: i, box: ev.currentTarget.getBoundingClientRect() }), onBlur: () => setHover(null), onClick: (ev) => pick(ev, s), onContextMenu: (ev) => pick(ev, s) }, s.value ?? s.label));
            }), hover && shown && _jsx(Tip, { share: shown, total: total, box: hover.box, picks: !!onPick && shown.tone !== 'rest' })] }));
}
function Tip({ share, total, box, picks }) {
    const pct = (share.count / total) * 100;
    return createPortal(_jsxs("div", { className: "oui-tip", style: { left: box.left + box.width / 2, top: box.top - 6 }, children: [_jsxs("div", { className: "oui-tip-line", children: [share.value !== null && share.tone !== 'none' && share.tone !== 'rest' ? _jsx(Chip, { value: share.value, label: share.label, def: { type: 'string', colors: { [share.value]: share.tone } } }) : _jsx("span", { className: "oui-mono oui-muted", children: share.label }), _jsxs("span", { className: "oui-mono", children: [share.count, "/", total] }), _jsxs("span", { className: "oui-mono oui-faint", children: ["(", pct < 10 ? pct.toFixed(1) : Math.round(pct), "%)"] })] }), picks && _jsx("div", { className: "oui-tip-hint", children: "Click to keep only these. Ctrl-click to leave them out." })] }), document.body);
}
