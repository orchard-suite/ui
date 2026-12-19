import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// A query's answer as a grid: every row the view kept, as it shapes them. A
// column's header opens what can be done with it (order, group, add up,
// width, where it moves); a cell opens what can be done with its value (keep
// only it, leave it out, group by it, copy it); a group folds; a row opens in
// place when the caller says what it shows. The title stays put while the
// rest scroll sideways, and the foot adds up the columns the view asks for.
// Every change is a new view handed to `onView`: the grid keeps none itself.
import { useMemo, useState } from 'react';
import { DataGrid } from './DataGrid.js';
import { Lamp } from './Chip.js';
import { cells, cellText, numberText, totalText, when } from './format.js';
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Plus } from './icons.js';
import { MenuItem, MenuSection, Popover } from './Popover.js';
import { STATUS_LEVELS } from './types.js';
import { groupedBy, groupKey, pickedIn, sortedBy, TOTAL_WORDS, totalled, totalsFor, widened, widthsOf } from './view.js';
const LEVELS = new Set(STATUS_LEVELS);
/** The edge each row's source colour takes. */
const EDGE = 3;
/** The room a row's opener takes before the title. */
const OPENER = 28;
export const rowId = (row) => `${row.blueprint}:${row.key}`;
/** The lines an answer draws, top to bottom: each group's heading, then what it holds unless it is folded, and an opened row followed by its detail. */
export function queryLines(answer, folded, open) {
    const out = [];
    const rows = (list, depth) => {
        for (const row of list) {
            const id = rowId(row);
            const opened = open.has(id);
            out.push({ kind: 'row', key: `r${id}`, row, depth, open: opened });
            if (opened)
                out.push({ kind: 'detail', key: `d${id}`, row, depth });
        }
    };
    const groups = (list, depth, path) => {
        for (const group of list) {
            const key = groupKey([...path, group.value]);
            const shut = folded.has(key);
            out.push({ kind: 'group', key: `g${key}`, group, depth, folded: shut });
            if (shut)
                continue;
            if (group.groups)
                groups(group.groups, depth + 1, [...path, group.value]);
            else
                rows((group.rows ?? []).flatMap((i) => answer.rows[i] ?? []), depth + 1);
        }
    };
    if (answer.groups)
        groups(answer.groups, 0, []);
    else
        rows(answer.rows, 0);
    return out;
}
export function QueryGrid({ answer, view, onView, label = 'Answer', hues = {}, fromWords, rowHref, onOpenRow, renderDetail, renderCell, onNarrow, onRemove, onMove, onEditColumn, className }) {
    const columns = answer.columns;
    const [folded, setFolded] = useState(new Set());
    const [open, setOpen] = useState(new Set());
    const lines = useMemo(() => queryLines(answer, folded, open), [answer, folded, open]);
    const [room, setRoom] = useState(1200);
    const [dragged, setDragged] = useState(null);
    const [menu, setMenu] = useState(null);
    const widths = useMemo(() => widthsOf(columns, answer.rows, room, { ...view?.widths, ...(dragged ? { [dragged.column]: dragged.width } : {}) }), [columns, answer.rows, room, view?.widths, dragged]);
    const titleAt = Math.max(0, columns.findIndex((c) => c.id === 'title'));
    const grid = columns.map((c, i) => ({ id: c.id, width: widths[i], end: c.kind === 'number', pinned: i === titleAt }));
    const sort = view?.sort?.[0];
    const grouped = new Set(view?.group ?? []);
    const sources = Object.keys(answer.counts);
    const opens = !!renderDetail;
    const toggle = (set, key) => {
        const next = new Set(set);
        if (!next.delete(key))
            next.add(key);
        return next;
    };
    const fold = (line) => setFolded((f) => toggle(f, line.key.slice(1)));
    const openRow = (row) => opens && setOpen((o) => toggle(o, rowId(row)));
    const totalShown = (i, t) => totalText(t, columns[i].kind, columns[i].format, view?.totals?.[columns[i].id]);
    const value = (v, row, column) => {
        const draw = () => _jsx(Cell, { value: v, column: column });
        return renderCell ? renderCell(v, row, column, draw) : draw();
    };
    const title = (row, v) => {
        const text = cellText(v) || row.key;
        const href = rowHref?.(row);
        if (!href)
            return _jsx("span", { className: "oui-strong", children: text });
        return (_jsx("a", { href: href, className: "oui-title-link", onClick: (e) => onOpenRow?.(row, e), children: text }));
    };
    const opener = (shown, words, act, big = false) => (_jsx("button", { type: "button", "aria-label": words, onClick: act, className: "oui-opener", children: shown ? _jsx(ChevronDown, { className: big ? 'oui-icon-md' : 'oui-icon' }) : _jsx(ChevronRight, { className: big ? 'oui-icon-md' : 'oui-icon' }) }));
    return (_jsxs(_Fragment, { children: [_jsx(DataGrid, { label: label, className: className, columns: grid, lines: lines, tree: true, onRoom: setRoom, sort: (c) => (sort?.column === c.id ? (sort.desc ? 'descending' : 'ascending') : undefined), lead: {
                    width: EDGE + OPENER,
                    cell: (line) => line.kind === 'group' ? (_jsx("span", { className: "oui-lead-in", style: { paddingLeft: EDGE }, children: opener(!line.folded, `${line.folded ? 'Open' : 'Fold'} ${groupLabel(line.group, columns)}`, () => fold(line), true) })) : (_jsxs("span", { className: "oui-lead-in", children: [_jsx("span", { className: "oui-edge", style: { width: EDGE, background: hues[line.row.blueprint] } }), opens && opener(!!line.open, line.open ? 'Close the row' : 'Open the row', () => openRow(line.row))] })),
                }, head: (c, i) => {
                    const column = columns[i];
                    const by = sort?.column === c.id ? (sort.desc ? 'desc' : 'asc') : null;
                    const words = fromWords?.(column);
                    const inner = (_jsxs(_Fragment, { children: [_jsxs("span", { className: `oui-head-title${by || grouped.has(c.id) ? ' oui-strong' : ''}`, children: [column.title, column.estimated && _jsx("span", { className: "oui-note", title: "Some values are from before the hub kept history: a value marked \u2248 is the earliest the hub knew, carried back, and an empty one may be unknown", children: "\u2248 estimated" }), by === 'asc' && _jsx(ArrowUp, { "aria-label": "low to high", className: "oui-icon-sm" }), by === 'desc' && _jsx(ArrowDown, { "aria-label": "high to low", className: "oui-icon-sm" }), grouped.has(c.id) && _jsx("span", { className: "oui-note", children: "grouped" })] }), sources.length > 1 && (_jsxs("span", { className: "oui-squares", children: [sources.map((s) => (_jsx("span", { "aria-hidden": true, className: `oui-square${column.from[s] === undefined ? ' oui-square-empty' : ''}`, style: column.from[s] !== undefined ? { background: hues[s] } : undefined }, s))), words && _jsx("span", { className: "oui-sr", children: words })] }))] }));
                    return onView ? (_jsx("button", { type: "button", "aria-haspopup": "menu", title: words, onClick: (e) => setMenu({ anchor: e.currentTarget, kind: 'head', col: i }), className: "oui-head-button", children: inner })) : (_jsx("span", { className: "oui-head-button", title: words, children: inner }));
                }, onResize: onView ? (c, width, done) => (done ? (setDragged(null), onView(widened(view, c.id, width || null))) : setDragged({ column: c.id, width })) : undefined, cell: (row, c, i) => {
                    const v = row.values[i];
                    const guessed = row.estimated?.includes(c.id) ? (_jsxs("span", { className: "oui-faint", title: "Estimated: the earliest value the hub knew, carried back to this moment", children: ["\u2248", _jsx("span", { className: "oui-sr", children: " estimated:" }), ' '] })) : null;
                    return (_jsxs(_Fragment, { children: [guessed, i === titleAt ? title(row, v) : value(v, row, columns[i])] }));
                }, pressable: (_, __, i) => i !== titleAt && !!onView, onPress: (row, _c, i, anchor) => setMenu({ anchor, kind: 'cell', col: i, value: row.values[i] }), onSpace: openRow, onFold: fold, group: (g, line, c, i) => {
                    if (i === titleAt) {
                        const at = columns.findIndex((x) => x.id === g.column);
                        return (_jsxs("span", { className: "oui-group-head", style: { paddingLeft: line.depth * 14 }, children: [_jsx("span", { className: "oui-muted oui-small", children: columns[at]?.title }), _jsx("span", { className: "oui-strong oui-group-value", children: g.column === '$status' && typeof g.value === 'string' && LEVELS.has(g.value) ? (_jsxs("span", { className: "oui-with-lamp", children: [_jsx(Lamp, { level: g.value }), " ", groupLabel(g, columns)] })) : (groupLabel(g, columns)) }), _jsx("span", { className: "oui-small oui-muted oui-nums", children: g.count.toLocaleString('en-US') })] }));
                    }
                    const t = g.totals[c.id];
                    return t !== undefined && t !== null ? _jsx("span", { children: totalShown(i, t) }) : null;
                }, detail: renderDetail, feet: [
                    {
                        label: 'Totals',
                        cell: (c, i) => {
                            const total = view?.totals?.[c.id];
                            const t = answer.totals?.[c.id];
                            const content = total ? (_jsxs(_Fragment, { children: [_jsx("span", { className: "oui-muted", children: TOTAL_WORDS[total] }), _jsx("span", { className: "oui-nums", children: t === null || t === undefined ? '-' : totalShown(i, t) })] })) : i === titleAt ? (_jsxs("span", { className: "oui-muted oui-nums", children: [answer.kept.toLocaleString('en-US'), " rows"] })) : onView ? (_jsx(Plus, { className: "oui-icon-sm" })) : null;
                            const column = columns[i];
                            return onView ? (_jsx("button", { type: "button", "aria-haspopup": "menu", onClick: (e) => setMenu({ anchor: e.currentTarget, kind: 'foot', col: i }), "aria-label": total ? `${column.title}: ${TOTAL_WORDS[total]} ${t ?? ''}. Change how it adds up` : `Add up ${column.title}`, className: `oui-foot-button${total ? ' oui-foot-set' : ''}`, children: content })) : (_jsx("span", { className: "oui-foot-button oui-foot-set", children: content }));
                        },
                    },
                ] }), menu && onView && menu.kind === 'head' && (_jsx(HeaderMenu, { anchor: menu.anchor, column: columns[menu.col], first: menu.col === 0, last: menu.col === columns.length - 1, view: view, onView: onView, ...(onNarrow ? { onNarrow: () => onNarrow(columns[menu.col].id) } : {}), ...(onRemove ? { onRemove: () => onRemove(columns[menu.col].id) } : {}), ...(onMove ? { onMove: (by) => onMove(columns[menu.col].id, by) } : {}), ...(onEditColumn ? { onEdit: () => onEditColumn(columns[menu.col].id) } : {}), onClose: () => setMenu(null) })), menu && onView && menu.kind === 'cell' && _jsx(CellMenu, { anchor: menu.anchor, column: columns[menu.col], value: menu.value, view: view, onView: onView, onClose: () => setMenu(null) }), menu && onView && menu.kind === 'foot' && _jsx(TotalMenu, { anchor: menu.anchor, column: columns[menu.col], view: view, onView: onView, onClose: () => setMenu(null) })] }));
}
/** A group's value as its heading says it. */
function groupLabel(g, columns) {
    const column = columns.find((c) => c.id === g.column);
    if (!cells(g.value).length)
        return 'No value';
    return typeof g.value === 'number' && column?.kind === 'number' ? numberText(g.value, column.format) : cellText(g.value);
}
/** One value as the grid writes it: a status with its lamp, a time in the reader's own, a number with its separators, a list joined, and long words held to a few lines (the cell's menu and its row say the rest). */
export function Cell({ value, column }) {
    const all = cells(value);
    if (!all.length)
        return null;
    if (column.id === '$status' && typeof value === 'string' && LEVELS.has(value)) {
        return (_jsxs("span", { className: "oui-with-lamp", children: [_jsx(Lamp, { level: value }), " ", value] }));
    }
    if (column.kind === 'number')
        return _jsx(_Fragment, { children: all.map((v) => (typeof v === 'number' ? numberText(v, column.format) : cellText(v))).join(', ') });
    if (column.kind === 'datetime')
        return _jsx(_Fragment, { children: all.map((v) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? when(v) : cellText(v))).join(', ') });
    return _jsx("span", { className: "oui-clamp", children: cellText(value) });
}
/** What can be done with a column: its order, its groups, how it adds up, its width and place, and narrowing by it. */
function HeaderMenu({ anchor, column, first, last, view, onView, onNarrow, onRemove, onMove, onEdit, onClose }) {
    const kind = column.kind;
    const sort = view?.sort?.[0]?.column === column.id ? (view.sort[0].desc ? 'desc' : 'asc') : null;
    const grouped = !!view?.group?.includes(column.id);
    const total = view?.totals?.[column.id];
    const act = (f) => () => (f(), onClose());
    const low = kind === 'number' ? '1 → 9' : kind === 'datetime' ? 'Oldest first' : 'A → Z';
    const high = kind === 'number' ? '9 → 1' : kind === 'datetime' ? 'Newest first' : 'Z → A';
    return (_jsxs(Popover, { anchor: anchor, menu: true, label: `${column.title} column`, onClose: onClose, width: 240, children: [_jsx(MenuSection, { title: column.title }), _jsxs(MenuItem, { check: "radio", active: sort === 'asc', autoFocus: true, onClick: act(() => onView(sortedBy(view, column.id, sort === 'asc' ? null : false))), children: ["Sort ", low] }), _jsxs(MenuItem, { check: "radio", active: sort === 'desc', onClick: act(() => onView(sortedBy(view, column.id, sort === 'desc' ? null : true))), children: ["Sort ", high] }), _jsxs(MenuItem, { check: "checkbox", active: grouped, onClick: act(() => onView(groupedBy(view, column.id, !grouped))), children: ["Group by ", column.title] }), onNarrow && _jsx(MenuItem, { onClick: act(onNarrow), children: "Narrow by its values\u2026" }), _jsx(MenuSection, { title: "Add up" }), totalsFor(kind).map((t) => (_jsx(MenuItem, { check: "radio", active: total === t, onClick: act(() => onView(totalled(view, column.id, total === t ? null : t))), children: TOTAL_WORDS[t] }, t))), _jsx(MenuSection, { title: "Column" }), onMove && !first && _jsx(MenuItem, { onClick: act(() => onMove(-1)), children: "Move left" }), onMove && !last && _jsx(MenuItem, { onClick: act(() => onMove(1)), children: "Move right" }), view?.widths?.[column.id] !== undefined && _jsx(MenuItem, { onClick: act(() => onView(widened(view, column.id, null))), children: "Fit its width again" }), onEdit && _jsx(MenuItem, { onClick: act(onEdit), children: "Rename, or change what fills it\u2026" }), onRemove && (_jsx(MenuItem, { danger: true, onClick: act(onRemove), children: "Remove the column" }))] }));
}
/** What can be done with a cell's value: keep only the rows holding it, leave them out, group by its column, or copy it. A list offers each of its values. */
function CellMenu({ anchor, column, value, view, onView, onClose }) {
    const all = cells(value);
    const values = all.length ? all.slice(0, 6) : [null];
    const keep = (v, not) => () => (onView(pickedIn(view, column.id, v, not)), onClose());
    const words = (v) => (v === null ? 'no value' : cellText(v));
    return (_jsxs(Popover, { anchor: anchor, menu: true, label: `${column.title}: ${cellText(value) || 'no value'}`, onClose: onClose, width: 288, children: [_jsx(MenuSection, { title: column.title }), values.map((v, i) => (_jsxs("div", { children: [_jsx(MenuItem, { autoFocus: i === 0, onClick: keep(v, false), children: _jsxs("span", { className: "oui-truncate", children: ["Keep only ", _jsx("b", { className: "oui-strong", children: words(v) })] }) }), _jsx(MenuItem, { onClick: keep(v, true), children: _jsxs("span", { className: "oui-truncate", children: ["Leave out ", _jsx("b", { className: "oui-strong", children: words(v) })] }) })] }, i))), !view?.group?.includes(column.id) && _jsxs(MenuItem, { onClick: () => (onView(groupedBy(view, column.id, true)), onClose()), children: ["Group by ", column.title] }), all.length > 0 && _jsx(MenuItem, { onClick: () => (void navigator.clipboard?.writeText(cellText(value)), onClose()), children: "Copy the value" })] }));
}
/** How a column adds up at the foot and in each group. */
function TotalMenu({ anchor, column, view, onView, onClose }) {
    const total = view?.totals?.[column.id];
    const pick = (t) => () => (onView(totalled(view, column.id, t)), onClose());
    return (_jsxs(Popover, { anchor: anchor, menu: true, label: `Add up ${column.title}`, onClose: onClose, width: 224, children: [_jsx(MenuSection, { title: `Add up ${column.title}` }), totalsFor(column.kind).map((t, i) => (_jsx(MenuItem, { check: "radio", autoFocus: i === 0, active: total === t, onClick: pick(t), children: TOTAL_WORDS[t] }, t))), total && _jsx(MenuItem, { onClick: pick(null), children: "Do not add it up" })] }));
}
