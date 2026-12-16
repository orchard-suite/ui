import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// The grid every listing and answer is drawn with. Its lines are virtual, so
// a hundred thousand rows cost what a screenful does. The pinned columns (a
// title, say) and a lead column (an opener, a box to tick) stay put while the
// rest scroll sideways, a trail column (a row's actions) stays at the right,
// the header stays at the top, and the feet (totals, the spread of values)
// stay at the bottom. One tab stop: the arrow keys move through the cells,
// Enter presses one, Space folds a group or does what the caller says.
//
// It draws only. What a cell holds, what a press does, and what the lines are
// is the caller's: a QueryGrid, a ListingGrid, or a member's own.
import { useVirtualizer } from '@tanstack/react-virtual';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
const INSIDE = 'a[href], button, input, select, textarea';
export function DataGrid(props) {
    const { label, columns, lines, head, cell, group, detail, lead, trail, feet = [], tree = false, sort, selected, quiet, pressable, cellTitle, onPress, onSpace, onFold, onResize, onDrawn, onRoom, headProps, rowHeight = 33, groupHeight = 35, detailHeight = 240, scrollRef, onScroll, resetKey, empty, className = '' } = props;
    const id = useId();
    const scroller = useRef(null);
    const body = useRef(null);
    const virtual = useVirtualizer({ count: lines.length, getScrollElement: () => scroller.current, getItemKey: (i) => lines[i]?.key ?? i, estimateSize: (i) => (lines[i]?.kind === 'group' ? groupHeight : lines[i]?.kind === 'detail' ? detailHeight : rowHeight), overscan: 16 });
    const [room, setRoom] = useState(1200);
    const [more, setMore] = useState(false);
    const [cursor, setCursor] = useState(null);
    // The cursor is drawn while the keyboard moves it, not after a press of the pointer.
    const [keyed, setKeyed] = useState(false);
    const leadWidth = lead?.width ?? 0;
    const lefts = pinnedLefts(columns, leadWidth);
    const lastPinned = lefts.findLastIndex((l) => l !== undefined);
    const total = leadWidth + columns.reduce((a, c) => a + c.width, 0) + (trail?.width ?? 0);
    const first = lead ? -1 : 0;
    const last = trail ? columns.length : columns.length - 1;
    const measure = () => {
        const el = scroller.current;
        if (!el)
            return;
        setMore(!trail && el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
        const width = Math.max(320, Math.round(el.clientWidth / 40) * 40);
        setRoom(width);
        onRoom?.(width);
    };
    useLayoutEffect(() => {
        measure();
        const el = scroller.current;
        if (!el)
            return;
        const watch = new ResizeObserver(measure);
        watch.observe(el);
        return () => watch.disconnect();
    }, [total]); // eslint-disable-line react-hooks/exhaustive-deps
    // What sits inside a cell is reached through the cell, so Tab leaves the grid in one step.
    useLayoutEffect(() => {
        body.current?.querySelectorAll(INSIDE).forEach((el) => (el.tabIndex = -1));
    });
    // A cursor past the end, after the rows narrowed, comes back to the last line.
    useEffect(() => setCursor((c) => (c && c.line >= lines.length ? (lines.length ? { line: lines.length - 1, col: c.col } : null) : c)), [lines.length]);
    const drawn = virtual.getVirtualItems();
    const from = drawn[0]?.index ?? 0;
    const to = drawn.at(-1)?.index ?? 0;
    useEffect(() => onDrawn?.(from, to), [from, to]); // eslint-disable-line react-hooks/exhaustive-deps
    const asked = useRef(resetKey);
    useEffect(() => {
        if (asked.current === resetKey)
            return;
        asked.current = resetKey;
        virtual.scrollToIndex(0);
    }, [resetKey]); // eslint-disable-line react-hooks/exhaustive-deps
    const cellId = (line, col) => `${id}-${line}-${col}`;
    const move = (at) => {
        setCursor(at);
        virtual.scrollToIndex(at.line, { align: 'auto' });
        requestAnimationFrame(() => document.getElementById(cellId(at.line, at.col))?.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
    };
    // A cell's link first, then whatever else it holds to press.
    const pressInside = (at) => {
        const el = document.getElementById(cellId(at.line, at.col));
        (el?.querySelector('a[href]') ?? el?.querySelector(INSIDE))?.click();
    };
    const startCol = lastPinned >= 0 ? 0 : first;
    const onKey = (e) => {
        if (!lines.length || e.target !== e.currentTarget)
            return;
        setKeyed(true);
        const at = cursor ?? { line: 0, col: startCol };
        const step = {
            ArrowDown: () => ({ line: Math.min(lines.length - 1, at.line + 1), col: at.col }),
            ArrowUp: () => ({ line: Math.max(0, at.line - 1), col: at.col }),
            ArrowRight: () => ({ line: at.line, col: Math.min(last, at.col + 1) }),
            ArrowLeft: () => ({ line: at.line, col: Math.max(first, at.col - 1) }),
            Home: () => ({ line: e.ctrlKey || e.metaKey ? 0 : at.line, col: first }),
            End: () => ({ line: e.ctrlKey || e.metaKey ? lines.length - 1 : at.line, col: last }),
            PageDown: () => ({ line: Math.min(lines.length - 1, at.line + 20), col: at.col }),
            PageUp: () => ({ line: Math.max(0, at.line - 20), col: at.col }),
        };
        if (step[e.key]) {
            e.preventDefault();
            move(step[e.key]());
            return;
        }
        const line = cursor && lines[cursor.line];
        if (!cursor || !line)
            return;
        if (e.key === ' ') {
            e.preventDefault();
            if (line.kind === 'group')
                onFold?.(line);
            else if (line.kind === 'row' && onSpace)
                onSpace(line.row);
            else if (lead)
                pressInside({ line: cursor.line, col: -1 });
        }
        else if (e.key === 'Enter' || e.key === 'F2') {
            e.preventDefault();
            if (line.kind === 'group')
                onFold?.(line);
            // A cell that does nothing of its own when pressed presses what it holds, such as its link.
            else if (line.kind === 'row' && onPress && cursor.col >= 0 && cursor.col < columns.length && (pressable ? pressable(line.row, columns[cursor.col], cursor.col) : true)) {
                const el = document.getElementById(cellId(cursor.line, cursor.col));
                if (el)
                    onPress(line.row, columns[cursor.col], cursor.col, el);
            }
            else
                pressInside(cursor);
        }
    };
    const on = (line, col) => keyed && cursor?.line === line && cursor.col === col;
    const place = (i) => ({ width: columns[i].width, flex: 'none', ...(lefts[i] !== undefined ? { left: lefts[i] } : {}) });
    const pin = (i) => (lefts[i] !== undefined ? ` oui-pin${i === lastPinned ? ' oui-pin-last' : ''}` : '');
    const end = (i) => (columns[i].end ? ' oui-end' : '');
    const side = (where, width, content, extra = '', at) => (_jsx("div", { id: at ? cellId(at.line, at.col) : undefined, role: at ? 'gridcell' : undefined, "aria-hidden": at ? undefined : true, className: `oui-${where}${extra}${at && on(at.line, at.col) ? ' oui-on' : ''}`, style: { width, flex: 'none' }, children: content }));
    const active = cursor ? cellId(cursor.line, cursor.col) : undefined;
    return (_jsxs("div", { className: `oui-grid ${className}`, children: [_jsxs("div", { ref: (el) => {
                    scroller.current = el;
                    if (typeof scrollRef === 'function')
                        scrollRef(el);
                    else if (scrollRef)
                        scrollRef.current = el;
                }, onScroll: (e) => {
                    measure();
                    onScroll?.(e);
                }, tabIndex: 0, onKeyDown: onKey, onPointerDown: () => setKeyed(false), onBlur: (e) => !e.currentTarget.contains(e.relatedTarget) && setKeyed(false), onFocus: (e) => e.target === e.currentTarget && !cursor && lines.length > 0 && setCursor({ line: 0, col: startCol }), role: tree ? 'treegrid' : 'grid', "aria-label": label, "aria-rowcount": lines.length + 1, "aria-colcount": columns.length, "aria-activedescendant": active, className: "oui-scroll", style: { scrollPaddingLeft: lastPinned >= 0 ? (lefts[lastPinned] ?? 0) + columns[lastPinned].width : leadWidth, scrollPaddingRight: trail?.width ?? 0 }, children: [_jsxs("div", { className: "oui-sheet", style: { width: total, minWidth: '100%' }, children: [_jsxs("div", { role: "row", "aria-rowindex": 1, className: "oui-head", children: [lead && side('lead', lead.width, lead.head, ' oui-side-head'), columns.map((c, i) => (_jsxs("div", { role: "columnheader", "aria-sort": sort?.(c), ...headProps?.(c, i), className: `oui-th${pin(i)}${end(i)}${headProps?.(c, i).className ? ` ${headProps(c, i).className}` : ''}`, style: place(i), children: [head(c, i), onResize && _jsx(Resizer, { width: c.width, onResize: (w, done) => onResize(c, w, done) })] }, c.id))), _jsx("div", { className: "oui-fill", "aria-hidden": true }), trail && side('trail', trail.width, trail.head, ' oui-side-head')] }), _jsx("div", { ref: body, className: "oui-body", style: { height: virtual.getTotalSize() }, children: drawn.map((v) => {
                                    const line = lines[v.index];
                                    const index = v.index;
                                    return (_jsx("div", { ref: virtual.measureElement, "data-index": index, className: "oui-line", style: { transform: `translateY(${v.start}px)` }, children: line.kind === 'group' ? (_jsxs("div", { role: "row", "aria-rowindex": index + 2, "aria-expanded": !line.folded, "aria-level": line.depth + 1, className: "oui-row oui-group", style: { minHeight: groupHeight }, children: [lead && side('lead', lead.width, lead.cell(line), '', { line: index, col: -1 }), columns.map((c, i) => (_jsx("div", { id: cellId(index, i), role: "gridcell", className: `oui-td${pin(i)}${end(i)}${on(index, i) ? ' oui-on' : ''}`, style: place(i), onClick: i === 0 ? () => (setCursor({ line: index, col: i }), onFold?.(line)) : undefined, children: group?.(line.group, line, c, i) }, c.id))), _jsx("div", { className: "oui-fill", "aria-hidden": true }), trail && side('trail', trail.width, trail.cell(line), '', { line: index, col: columns.length })] })) : line.kind === 'detail' ? (_jsx("div", { className: "oui-detail", children: _jsx("div", { className: "oui-detail-in", style: { width: Math.max(300, room - 4), paddingLeft: leadWidth + 16 }, children: detail?.(line.row, room) }) })) : line.kind === 'pending' ? (_jsxs("div", { role: "row", "aria-rowindex": index + 2, "aria-busy": true, className: "oui-row", style: { minHeight: rowHeight }, children: [lead && side('lead', lead.width, null), columns.map((c, i) => (_jsx("div", { role: "gridcell", className: `oui-td${pin(i)}`, style: place(i), children: _jsx("span", { className: "oui-pending" }) }, c.id))), _jsx("div", { className: "oui-fill", "aria-hidden": true }), trail && side('trail', trail.width, null)] })) : (_jsxs("div", { role: "row", "aria-rowindex": index + 2, "aria-expanded": tree ? !!line.open : undefined, "aria-selected": selected ? selected(line.row) : undefined, className: `oui-row${selected?.(line.row) ? ' oui-selected' : ''}${quiet?.(line.row) ? ' oui-quiet' : ''}`, style: { minHeight: rowHeight }, children: [lead && side('lead', lead.width, lead.cell(line), '', { line: index, col: -1 }), columns.map((c, i) => {
                                                    const presses = !!onPress && (pressable ? pressable(line.row, c, i) : true);
                                                    return (_jsx("div", { id: cellId(index, i), role: "gridcell", "aria-colindex": i + 1, title: cellTitle?.(line.row, c, i), className: `oui-td${pin(i)}${end(i)}${presses ? ' oui-press' : ''}${on(index, i) ? ' oui-on' : ''}`, style: place(i), onClick: (e) => {
                                                            setCursor({ line: index, col: i });
                                                            if (presses && !e.target.closest(INSIDE))
                                                                onPress(line.row, c, i, e.currentTarget);
                                                        }, children: cell(line.row, c, i) }, c.id));
                                                }), _jsx("div", { className: "oui-fill", "aria-hidden": true }), trail && side('trail', trail.width, trail.cell(line), '', { line: index, col: columns.length })] })) }, line.key));
                                }) }), feet.length > 0 && lines.length > 0 && (_jsx("div", { className: "oui-feet", children: feet.map((f) => (_jsxs("div", { role: "row", "aria-label": f.label, className: "oui-foot", children: [lead && side('lead', lead.width, f.lead ?? null, ' oui-side-head'), columns.map((c, i) => (_jsx("div", { role: "gridcell", className: `oui-tf${pin(i)}${end(i)}`, style: place(i), children: f.cell(c, i) }, c.id))), _jsx("div", { className: "oui-fill", "aria-hidden": true }), trail && side('trail', trail.width, null, ' oui-side-head')] }, f.label))) }))] }), lines.length === 0 && empty && _jsx("div", { className: "oui-empty", children: empty })] }), more && _jsx("div", { "aria-hidden": true, className: "oui-more" })] }));
}
/** Where each pinned column sits from the left edge, after the lead and the pinned columns before it; undefined for one that scrolls. */
function pinnedLefts(columns, lead) {
    let left = lead;
    return columns.map((c) => {
        if (!c.pinned)
            return undefined;
        const at = left;
        left += c.width;
        return at;
    });
}
/** The edge a column's width is dragged by. */
function Resizer({ width, onResize }) {
    const start = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const from = e.clientX;
        const el = e.currentTarget;
        el.setPointerCapture(e.pointerId);
        let now = width;
        const moved = (m) => {
            now = Math.max(40, Math.round(width + m.clientX - from));
            onResize(now, false);
        };
        const up = () => {
            el.removeEventListener('pointermove', moved);
            el.removeEventListener('pointerup', up);
            onResize(now, true);
        };
        el.addEventListener('pointermove', moved);
        el.addEventListener('pointerup', up);
    };
    // The mouse's own press is kept back too, so a header that drags to move its column does not start a drag from its edge.
    return _jsx("span", { "aria-hidden": true, className: "oui-resize", onPointerDown: start, onMouseDown: (e) => e.preventDefault(), onClick: (e) => e.stopPropagation(), onDoubleClick: () => onResize(0, true) });
}
