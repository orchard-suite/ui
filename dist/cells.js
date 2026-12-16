import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Chip, Lamp } from './Chip.js';
import { ago, moneyText } from './format.js';
/** How many values a cell draws before it says how many more there are. */
const SHOWN = 3;
/** What the state of an entity looks like as a chip. */
export const STATE_DEF = { type: 'enum', values: ['active', 'missing', 'deleted'], colors: { active: 'green', missing: 'yellow', deleted: 'grey' } };
/** A value cut to fit one line. */
function short(value, max = 80) {
    if (value === null || value === undefined)
        return '';
    if (typeof value === 'string')
        return value.length > max ? `${value.slice(0, max - 1)}…` : value;
    if (typeof value === 'number' || typeof value === 'boolean')
        return String(value);
    if (Array.isArray(value))
        return value.map((v) => short(v, 30)).join(', ');
    const text = JSON.stringify(value);
    return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
/** An entity another points at, as a small chip, linked to its page when the caller says where that is. */
export function RefChip({ target, hint, href }) {
    const text = _jsx("span", { className: "oui-truncate", children: target.title ?? target.key.split('/').pop() });
    const to = href?.(target);
    return to ? (_jsx("a", { href: to, className: "oui-ref", title: hint ?? target.key, children: text })) : (_jsx("span", { className: "oui-ref", title: hint ?? target.key, children: text }));
}
function Chips({ children, more }) {
    return (_jsxs("span", { className: "oui-chips", children: [children, more > 0 && _jsxs("span", { className: "oui-mono oui-faint", children: ["+", more] })] }));
}
/** One cell of a listing as the catalog grid draws it. A column it does not know is empty. */
export function ListingCell({ e, column, href }) {
    const id = column.id;
    switch (id) {
        case 'status':
            return _jsx(Lamp, { level: e.status.level, title: e.status.reasons.join('\n') });
        case 'title':
            return _jsx("span", { className: "oui-strong", children: e.title });
        case 'key':
            return _jsx("span", { className: "oui-mono oui-muted", children: e.key });
        case 'state':
            return _jsx(Chip, { value: e.state, def: STATE_DEF });
        case 'owner':
            return _jsx("span", { className: "oui-mono oui-muted", children: e.owner });
        case 'lastSeenAt':
            return _jsx("span", { className: "oui-muted oui-nums", children: ago(e.lastSeenAt) });
        case 'updatedAt':
            return _jsx("span", { className: "oui-muted oui-nums", children: ago(e.updatedAt) });
    }
    if (id.startsWith('r:') || id.startsWith('i:')) {
        const name = id.slice(2);
        const targets = (id.startsWith('r:') ? e.relations[name] : e.incomingRefs?.[name]) ?? [];
        const count = id.startsWith('i:') ? (e.incomingCount?.[name] ?? targets.length) : targets.length;
        return (_jsx(Chips, { more: count - Math.min(SHOWN, targets.length), children: targets.slice(0, SHOWN).map((t) => (_jsx(RefChip, { target: t, href: href }, `${t.blueprint}:${t.key}`))) }));
    }
    if (!id.startsWith('f:'))
        return null;
    const v = e.fields[id.slice(2)];
    if (v === null || v === undefined || v === '')
        return _jsx("span", { className: "oui-faint", children: "-" });
    return _jsx(FieldValue, { v: v, def: column.def, people: e.people, href: href });
}
/** A field's value: a person as a chip of who they are, a choice as its chip, a link as its address, a time as how long ago, money as money. */
export function FieldValue({ v, def, people, href }) {
    if (def?.type === 'user' && people) {
        const values = (Array.isArray(v) ? v : [v]).filter((x) => typeof x === 'string');
        if (values.some((x) => people[x.trim().toLowerCase()]))
            return (_jsx(Chips, { more: 0, children: values.map((x) => {
                    const person = people[x.trim().toLowerCase()];
                    return person ? _jsx(RefChip, { target: person, hint: x, href: href }, x) : _jsx("span", { className: "oui-truncate", children: x }, x);
                }) }));
    }
    if ((def?.type === 'enum' || def?.chip) && typeof v === 'string')
        return _jsx(Chip, { value: v, def: def });
    if (typeof v === 'boolean')
        return _jsx(Chip, { value: String(v), label: v ? 'yes' : 'no', def: def });
    if (def?.type === 'url' || def?.type === 'openapi') {
        const links = (Array.isArray(v) ? v : [v]).filter((x) => typeof x === 'string' && x !== '');
        if (links.length)
            return (_jsx(Chips, { more: 0, children: links.map((url) => (_jsx("a", { href: url, target: "_blank", rel: "noreferrer", title: url, className: "oui-link", onClick: (ev) => ev.stopPropagation(), children: url.replace(/^https?:\/\//, '') }, url))) }));
    }
    if (def?.type === 'datetime' && typeof v === 'string')
        return _jsx("span", { className: "oui-muted oui-nums", children: ago(v) });
    if (Array.isArray(v) && v.every((x) => typeof x === 'string') && (def?.type === 'enum' || def?.type === 'array'))
        return (_jsx(Chips, { more: v.length - Math.min(SHOWN, v.length), children: v.slice(0, SHOWN).map((x) => (_jsx(Chip, { value: x, def: def }, x))) }));
    if (typeof v === 'number') {
        if (def?.format?.kind === 'currency')
            return (_jsx("span", { className: "oui-mono", title: String(v), children: moneyText(v, def.format) }));
        return _jsx("span", { className: "oui-mono", children: Number.isInteger(v) ? v : v.toFixed(2) });
    }
    return _jsx("span", { children: short(v) });
}
