import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// A listing as Orrery's catalog draws it: every entity a list matched, read a
// block at a time, with the title pinned, groups that fold, and at the foot
// the spread of each column's values as a bar of chips a click narrows by.
// It draws what it is handed. Where the rows come from, what a pick of a
// share does, and how a cell is changed are the caller's.
import { useMemo, useState } from 'react';
import { ListingCell, STATE_DEF } from './cells.js';
import { valueColor } from './colors.js';
import { DataGrid } from './DataGrid.js';
import { DistributionBar } from './DistributionBar.js';
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight } from './icons.js';
import { MenuItem, MenuSection, Popover } from './Popover.js';
const META_FIRST = [
    { id: 'status', title: '', width: 36 },
    { id: 'title', title: 'Title', width: 240 },
];
const META_LAST = [
    { id: 'key', title: 'Key', width: 220 },
    { id: 'state', title: 'State', width: 130 },
    { id: 'updatedAt', title: 'Updated', width: 130 },
];
/** The columns a listing of a blueprint shows: its status and title, then its fields and relations, or only those `only` names, then its key, state, and when it changed. */
export function listingColumns(bp, only) {
    const fields = Object.entries(bp.fields).map(([id, f]) => ({ id: `f:${id}`, title: f.title ?? id, width: f.type === 'markdown' || f.type === 'object' ? 240 : f.type === 'url' ? 200 : 150, def: f }));
    const relations = Object.entries(bp.relations).map(([id, r]) => ({ id: `r:${id}`, title: r.title ?? id, width: 180 }));
    const all = [...META_FIRST, ...fields, ...relations, ...META_LAST];
    if (!only)
        return all;
    return only.flatMap((id) => all.find((c) => c.id === id || c.id === `f:${id}` || c.id === `r:${id}`) ?? []);
}
/** What a listing is sorted by when a column is: the `sort` a hub's listing takes. */
export function sortKeyOf(column) {
    if (column.id.startsWith('f:'))
        return column.id.slice(2);
    return ['status', 'key', 'state', 'owner', 'lastSeenAt', 'updatedAt'].includes(column.id) ? `$${column.id}` : column.id;
}
/** The lines of the whole listing, top to bottom. A folded group keeps its heading and none of its rows. */
export function listingLines(total, groups, folded) {
    if (!groups)
        return Array.from({ length: total }, (_, at) => ({ kind: 'row', key: `r${at}`, depth: 0, row: at }));
    const out = [];
    for (const group of groups) {
        const shut = folded.has(group.key);
        out.push({ kind: 'group', key: `g${group.key}`, depth: 0, folded: shut, group });
        if (shut)
            continue;
        for (let i = 0; i < group.count; i++)
            out.push({ kind: 'row', key: `r${group.start + i}`, depth: 1, row: group.start + i });
    }
    return out;
}
export function ListingGrid(props) {
    const { label, columns, total, at, groups, distribution, sort = 'title', onSort, groupBy, onGroup, onHeader, renderHead, headProps, onResize, onPick, href, onOpen, renderCell, onPress, pressable, cellTitle, lead, trail, selected, onSpace, folded: kept, onFold, onDrawn, rowHeight = 37, scrollRef, onScroll, resetKey, empty, className } = props;
    const [ownFolded, setFolded] = useState(new Set());
    const folded = kept ?? ownFolded;
    const fold = (key) => (onFold ? onFold(key) : setFolded((f) => (f.has(key) ? new Set([...f].filter((k) => k !== key)) : new Set([...f, key]))));
    const lines = useMemo(() => listingLines(total, groups, folded), [total, groups, folded]);
    const [dragged, setDragged] = useState(null);
    const [menu, setMenu] = useState(null);
    const grid = columns.map((c, i) => ({ id: c.id, width: dragged?.column === c.id ? dragged.width : c.width, pinned: pinnedAt(columns, i) }));
    const byId = new Map(columns.map((c) => [c.id, c]));
    const col = (c) => byId.get(c.id);
    const entity = (line) => at(line);
    const opens = onHeader ?? (onSort || onGroup ? (column, anchor) => setMenu({ column, anchor }) : undefined);
    const spreadAt = columns.findIndex((c) => !distribution?.[c.id] && c.width >= 120);
    const drawnRows = (from, to) => {
        if (!onDrawn)
            return;
        const rows = lines.slice(from, to + 1).filter((l) => l.kind === 'row');
        const first = rows[0];
        const last = rows.at(-1);
        onDrawn(first?.kind === 'row' ? first.row : 0, last?.kind === 'row' ? last.row : 0);
    };
    const header = (c) => {
        const key = sortKeyOf(c);
        const active = sort === key || sort === `-${key}`;
        const draw = () => (_jsxs("span", { className: `oui-list-head${active ? ' oui-strong' : ''}`, title: [c.title, c.def?.description].filter(Boolean).join('\n') || undefined, children: [c.title, active && (sort.startsWith('-') ? _jsx(ArrowDown, { "aria-label": "high to low", className: "oui-icon-sm" }) : _jsx(ArrowUp, { "aria-label": "low to high", className: "oui-icon-sm" }))] }));
        const inner = renderHead ? renderHead(c, draw) : draw();
        // Not a button: Firefox never starts a drag from inside one, and a header the caller lets move (`headProps`) is dragged by what it shows.
        const open = (el) => opens?.(c, el.parentElement ?? el);
        return opens ? (_jsx("span", { role: "button", tabIndex: 0, "aria-haspopup": "menu", className: "oui-head-button oui-head-plain", onClick: (e) => open(e.currentTarget), onKeyDown: (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), open(e.currentTarget)), children: inner })) : (_jsx("span", { className: "oui-head-button oui-head-plain", children: inner }));
    };
    return (_jsxs(_Fragment, { children: [_jsx(DataGrid, { label: label, className: `oui-listing${className ? ` ${className}` : ''}`, columns: grid, lines: lines, rowHeight: rowHeight, groupHeight: rowHeight, head: (c) => header(col(c)), headProps: headProps ? (c) => headProps(col(c)) : undefined, sort: (c) => {
                    const key = sortKeyOf(c);
                    return sort === key ? 'ascending' : sort === `-${key}` ? 'descending' : undefined;
                }, onResize: onResize ? (c, width, done) => (done ? (setDragged(null), width > 0 && onResize(c.id, width)) : setDragged({ column: c.id, width })) : undefined, cell: (pos, c) => {
                    const e = entity(pos);
                    if (!e)
                        return _jsx("span", { className: "oui-pending" });
                    const column = col(c);
                    const draw = () => column.id === 'title' ? (_jsx("a", { href: href?.(e), className: "oui-title-link", onClick: (ev) => onOpen?.(e, ev), children: e.title })) : (_jsx(ListingCell, { e: e, column: column, href: href }));
                    return renderCell ? renderCell(e, column, draw) : draw();
                }, group: (g, line, _c, i) => i === 0 ? (_jsxs("button", { type: "button", "aria-expanded": !line.folded, onClick: (ev) => (ev.stopPropagation(), fold(g.key)), className: "oui-group-span", children: [line.folded ? _jsx(ChevronRight, { className: "oui-icon" }) : _jsx(ChevronDown, { className: "oui-icon" }), g.key, " ", _jsxs("span", { className: "oui-faint", children: ["\u00B7 ", g.count] })] })) : null, onFold: (line) => fold(line.group.key), lead: lead, trail: trail, selected: selected ? (pos) => !!entity(pos) && selected(entity(pos)) : undefined, quiet: (pos) => !!entity(pos)?.hidden, pressable: onPress ? (pos, c) => !!entity(pos) && (pressable ? pressable(entity(pos), col(c)) : true) : undefined, cellTitle: cellTitle ? (pos, c) => (entity(pos) ? cellTitle(entity(pos), col(c)) : undefined) : undefined, onPress: onPress ? (pos, c, _i, anchor) => entity(pos) && onPress(entity(pos), col(c), anchor) : undefined, onSpace: onSpace ? (pos) => entity(pos) && onSpace(entity(pos)) : undefined, onDrawn: drawnRows, scrollRef: scrollRef, onScroll: onScroll, resetKey: resetKey, empty: empty, feet: distribution && total > 0
                    ? [
                        {
                            label: 'Spread of values',
                            cell: (c, i) => {
                                const column = col(c);
                                // The status column is too narrow for a bar.
                                const d = column.id === 'status' ? undefined : distribution[column.id];
                                if (d)
                                    return _jsx(DistributionBar, { dist: d, total: total, colorOf: (value) => valueColor(column.id === 'state' ? STATE_DEF : column.def, value), ...(onPick ? { onPick: (value, not) => onPick(column, value, not) } : {}) });
                                return i === spreadAt ? _jsx("span", { className: "oui-small oui-muted oui-nowrap", children: "Spread of values" }) : null;
                            },
                        },
                    ]
                    : [] }), menu && (_jsxs(Popover, { anchor: menu.anchor, menu: true, label: `${menu.column.title || 'Status'} column`, onClose: () => setMenu(null), width: 224, children: [_jsx(MenuSection, { title: menu.column.title || 'Status' }), onSort && (_jsxs(_Fragment, { children: [_jsx(MenuItem, { check: "radio", autoFocus: true, active: sort === sortKeyOf(menu.column), onClick: () => (onSort(sortKeyOf(menu.column)), setMenu(null)), children: "Sort low to high" }), _jsx(MenuItem, { check: "radio", active: sort === `-${sortKeyOf(menu.column)}`, onClick: () => (onSort(`-${sortKeyOf(menu.column)}`), setMenu(null)), children: "Sort high to low" })] })), onGroup && (_jsxs(MenuItem, { check: "checkbox", active: groupBy === groupKeyOf(menu.column), onClick: () => (onGroup(groupBy === groupKeyOf(menu.column) ? null : groupKeyOf(menu.column)), setMenu(null)), children: ["Group by ", menu.column.title || 'status'] }))] }))] }));
}
/** The status and the title stay put at the left when they lead. */
function pinnedAt(columns, i) {
    const id = columns[i].id;
    return (i === 0 && (id === 'status' || id === 'title')) || (i === 1 && id === 'title' && columns[0].id === 'status');
}
/** What a listing is grouped by when a column is: the `group` a hub's listing takes. */
function groupKeyOf(column) {
    return column.id === 'title' ? '$title' : sortKeyOf(column);
}
