import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useRef, useState } from 'react';
import { readPanel, wrap } from './contract.js';
import { SproutFace } from './face.js';
import { leavePage, ownAddress, pageRefOf, pageRoot, runAct, selection, takeSelection, watchSelection } from './page.js';
import { PANEL_MIN_WIDTH, useSprout, useSproutRoom, widest } from './store.js';
/** How long the panel has to answer after it opens, and after its page has loaded, before the person is told it did not. */
const ANSWERS_MS = 12_000;
const ANSWERS_LOADED_MS = 5_000;
/** The page is read again once it has been still this long. */
const STILL_MS = 400;
/**
 * Sprout beside a member's page. The chat is Vantage's own page in a frame,
 * so it is the same chat a person has there. This draws the panel around it:
 * a column at the right, over the page on a narrow window, and a sheet on a
 * phone. It tells the chat what page is beside it, and runs what Sprout asks
 * of that page. The frame stays once it is drawn, open or not, so an answer
 * goes on while the panel is shut.
 */
export function SproutPanel({ store, src, app, look, page, go, leave = 616 }) {
    const { open, drawn } = useSprout(store);
    const width = useSproutRoom(store, leave);
    const [line, setLine] = useState('waiting');
    /** Each try is a new frame. */
    const [tries, setTries] = useState(0);
    const frame = useRef(null);
    const aside = useRef(null);
    const opener = useRef(null);
    const hub = new URL(src, location.href).origin;
    const now = useRef({ page, go, look, open, app });
    now.current = { page, go, look, open, app };
    const say = useCallback((m) => frame.current?.contentWindow?.postMessage(wrap(m), hub), [hub]);
    /** The page as it was last told, so a page that did not change is not told again. */
    const told = useRef('');
    const read = useCallback(() => {
        const p = now.current.page;
        return p ? pageRefOf(p.href, p.title, p.decl, selection()) : null;
    }, []);
    const tellPage = useCallback(() => {
        const ref = read();
        const as = JSON.stringify(ref);
        if (as === told.current)
            return;
        told.current = as;
        say({ kind: 'page', page: ref });
    }, [read, say]);
    const hello = () => {
        const ref = read();
        told.current = JSON.stringify(ref);
        say({ kind: 'hello', app, look, width: innerWidth, page: ref, shown: open });
    };
    useEffect(() => {
        const on = (e) => {
            if (!frame.current || e.source !== frame.current.contentWindow || e.origin !== hub)
                return;
            const m = readPanel(e.data);
            const { page, go } = now.current;
            switch (m?.kind) {
                case 'ready':
                    setLine('up');
                    store.reach(say);
                    return;
                case 'act':
                    if (page)
                        runAct(m, page.decl, go);
                    return;
                case 'go': {
                    const to = ownAddress(m.href);
                    if (to)
                        go(to);
                    return;
                }
                case 'close':
                    return store.close();
                case 'full':
                    if (new URL(m.href, hub).origin === hub)
                        location.assign(new URL(m.href, hub).href);
                    return;
                case 'state':
                    return store.tell({ face: m.face, news: m.news });
                case 'took':
                    takeSelection();
                    return tellPage();
            }
        };
        addEventListener('message', on);
        return () => {
            removeEventListener('message', on);
            store.reach(undefined);
        };
    }, [hub, store, say, tellPage]);
    // A panel that never answers says so, and one that answers late is still let in.
    const [loaded, setLoaded] = useState(false);
    useEffect(() => {
        if (!open || line !== 'waiting')
            return;
        const t = setTimeout(() => setLine('down'), loaded ? ANSWERS_LOADED_MS : ANSWERS_MS);
        return () => clearTimeout(t);
    }, [open, line, loaded]);
    const again = () => {
        store.reach(undefined);
        setLoaded(false);
        setLine('waiting');
        setTries((n) => n + 1);
    };
    const up = line === 'up';
    useEffect(() => {
        if (up)
            say({ kind: 'look', look });
    }, [up, look, say]);
    useEffect(() => {
        if (!up)
            return;
        const tell = () => say({ kind: 'width', width: innerWidth });
        tell();
        addEventListener('resize', tell);
        return () => removeEventListener('resize', tell);
    }, [up, say]);
    useEffect(() => {
        if (up)
            say({ kind: 'shown', shown: open });
    }, [up, open, say]);
    // While the panel is open it knows the page as it stands: where the person goes, what they select, and what the page draws as it fills.
    const href = page?.href;
    useEffect(() => leavePage, [href]);
    useEffect(() => {
        if (!up || !open)
            return;
        tellPage();
        let still;
        const later = () => {
            clearTimeout(still);
            still = setTimeout(tellPage, STILL_MS);
        };
        const stop = watchSelection({ keep: false, heard: later });
        const root = pageRoot();
        const drawn = new MutationObserver(later);
        if (root)
            drawn.observe(root, { childList: true, subtree: true, characterData: true });
        return () => {
            clearTimeout(still);
            stop();
            drawn.disconnect();
        };
    }, [up, open, href, page?.title, tellPage]);
    // Opening moves the person's keys into the chat; closing gives them back where they were. A panel that was open when the page loaded takes no keys.
    const stood = useRef(open);
    useEffect(() => {
        if (open) {
            if (stood.current)
                return;
            if (!opener.current)
                opener.current = document.activeElement;
            if (up)
                frame.current?.focus();
        }
        else {
            stood.current = false;
            if (opener.current instanceof HTMLElement && opener.current.isConnected && (document.activeElement === frame.current || document.activeElement === document.body))
                opener.current.focus({ preventScroll: true });
            opener.current = null;
        }
    }, [open, up]);
    const [dragging, setDragging] = useState(null);
    const drag = {
        onPointerDown: (e) => {
            if (e.button !== 0)
                return;
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging({ x: e.clientX, from: width });
        },
        onPointerMove: (e) => {
            if (dragging)
                store.widen(Math.round(Math.max(PANEL_MIN_WIDTH, Math.min(widest(leave), dragging.from + dragging.x - e.clientX))));
        },
        onPointerUp: () => setDragging(null),
        onPointerCancel: () => setDragging(null),
    };
    if (!drawn)
        return null;
    return (_jsxs(_Fragment, { children: [open ? _jsx("div", { className: "osp-dim", "aria-hidden": true, onClick: () => store.close() }) : null, _jsxs("aside", { ref: aside, className: "osp", "aria-label": "Sprout", hidden: !open, "data-line": line, "data-dragging": dragging ? '' : undefined, style: width ? { '--osp-w': `${width}px` } : undefined, onKeyDown: (e) => {
                    if (e.key !== 'Escape' || e.defaultPrevented)
                        return;
                    e.preventDefault();
                    store.close();
                }, children: [_jsx("div", { role: "separator", "aria-orientation": "vertical", "aria-label": "Resize Sprout", "aria-valuenow": width, "aria-valuemin": PANEL_MIN_WIDTH, className: "osp-grip", ...drag }), _jsx("iframe", { ref: frame, title: "Sprout", src: src, allow: "clipboard-read; clipboard-write; microphone; fullscreen", onLoad: () => {
                            setLoaded(true);
                            hello();
                        } }, tries), up ? null : (_jsxs("div", { className: "osp-out", role: line === 'down' ? 'alert' : undefined, children: [_jsx(SproutFace, { state: line === 'down' ? 'failed' : 'resting', size: 40 }), line === 'down' ? (_jsxs(_Fragment, { children: [_jsx("h2", { children: "Sprout did not answer" }), _jsxs("p", { children: ["Sprout lives in Vantage, and Vantage may be down. ", app, " works without it."] }), _jsxs("span", { children: [_jsx("button", { type: "button", onClick: again, children: "Try again" }), _jsx("button", { type: "button", onClick: () => store.close(), children: "Close" })] })] })) : null] }))] })] }));
}
