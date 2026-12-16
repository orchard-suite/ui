import { jsx as _jsx } from "react/jsx-runtime";
// A floating menu tied to the element that opened it, drawn above the page so
// a grid cell that clips its content can still open one.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
const EDGE = 8;
const ITEMS = '[role^="menuitem"]:not(:disabled)';
const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';
/** The popovers open now, the newest last: only the newest answers a press outside or Escape. */
const open = [];
const stop = (event) => event.stopPropagation();
/**
 * A panel under its anchor, or above it when there is no room below. Escape
 * and a press outside close it. Focus moves into it as it opens and back to
 * what had it as it closes. A `menu` holds `MenuItem`s the arrow keys walk.
 */
export function Popover({ anchor, onClose, menu = false, label, width, children }) {
    const ref = useRef(null);
    const [box, setBox] = useState(null);
    const close = useRef(onClose);
    close.current = onClose;
    const [opener] = useState(() => (document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null));
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el)
            return;
        const fit = () => {
            if (!anchor.isConnected)
                return close.current();
            const a = anchor.getBoundingClientRect();
            const w = el.offsetWidth;
            const h = el.offsetHeight;
            let top = a.bottom + 4;
            if (top + h > innerHeight - EDGE)
                top = a.top - 4 - h;
            setBox({ left: Math.max(EDGE, Math.min(a.left, innerWidth - EDGE - w)), top: Math.max(EDGE, top) });
        };
        fit();
        const grown = new ResizeObserver(fit);
        grown.observe(el);
        addEventListener('resize', fit);
        addEventListener('scroll', fit, true);
        return () => {
            grown.disconnect();
            removeEventListener('resize', fit);
            removeEventListener('scroll', fit, true);
        };
    }, [anchor]);
    useEffect(() => {
        const me = {};
        open.push(me);
        const top = () => open.at(-1) === me;
        const down = (event) => {
            if (top() && !ref.current?.contains(event.target))
                close.current();
        };
        const key = (event) => {
            if (event.key === 'Escape' && top()) {
                event.preventDefault();
                close.current();
            }
        };
        document.addEventListener('mousedown', down, true);
        document.addEventListener('keydown', key);
        const el = ref.current;
        if (el && !el.contains(document.activeElement))
            (el.querySelector(menu ? ITEMS : FOCUSABLE) ?? el).focus({ preventScroll: true });
        return () => {
            open.splice(open.indexOf(me), 1);
            document.removeEventListener('mousedown', down, true);
            document.removeEventListener('keydown', key);
            const lost = document.activeElement === document.body || !!el?.contains(document.activeElement);
            if (lost)
                (opener?.isConnected ? opener : anchor).focus({ preventScroll: true });
        };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
    // Events bubble through a portal to what opened it; they stop here so it does not act on them twice.
    const keys = (event) => {
        if (event.key !== 'Escape')
            stop(event);
        if (menu)
            walk(event);
    };
    return createPortal(_jsx("div", { ref: ref, role: menu ? 'menu' : 'dialog', "aria-label": label, tabIndex: -1, className: "oui-pop", style: { left: box?.left ?? 0, top: box?.top ?? 0, opacity: box ? 1 : 0, width }, onClick: stop, onMouseDown: stop, onKeyDown: keys, children: children }), document.body);
}
/** Arrow keys walk a menu's items, round from the last to the first; Home and End go to either end. */
function walk(event) {
    const list = [...event.currentTarget.querySelectorAll(ITEMS)];
    const at = list.indexOf(document.activeElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: list.length - 1 }[event.key];
    if (to === undefined || !list.length)
        return;
    event.preventDefault();
    list[(to + list.length) % list.length]?.focus();
}
/** One row of a menu. `check` makes it a choice that is `active` when chosen: one of many, or one of a set. */
export function MenuItem({ children, onClick, active, check, danger, autoFocus }) {
    return (_jsx("button", { type: "button", role: check ? `menuitem${check}` : 'menuitem', "aria-checked": check ? !!active : undefined, autoFocus: autoFocus, onClick: onClick, className: `oui-item${active ? ' oui-item-on' : ''}${danger ? ' oui-item-danger' : ''}`, children: children }));
}
/** A heading over a part of a menu. */
export function MenuSection({ title }) {
    return _jsx("div", { className: "oui-section", children: title });
}
