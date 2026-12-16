// What a grid's menus do to a query's view: each returns the view after one
// change, and the caller keeps it. Pure, so a member can call them too.

import { cells, cellText } from './format.js'
import { QUERY_GROUPS_MAX, type ColumnKind, type GridClause, type QueryColumn, type QueryRow, type QueryTotal, type QueryView } from './types.js'

/** What a total is called. */
export const TOTAL_WORDS: Readonly<Record<QueryTotal, string>> = { count: 'Rows', filled: 'Rows with a value', distinct: 'Different values', sum: 'Sum', avg: 'Average', min: 'Lowest', max: 'Highest' }

/** The ways a column of this kind adds up. */
export function totalsFor(kind: ColumnKind): QueryTotal[] {
  if (kind === 'number') return ['sum', 'avg', 'min', 'max', 'filled', 'distinct', 'count']
  if (kind === 'datetime') return ['min', 'max', 'filled', 'distinct', 'count']
  return ['filled', 'distinct', 'count']
}

/** The view with one column's order set: the column alone, low to high or high to low; or none. */
export function sortedBy(view: QueryView | undefined, column: string, desc: boolean | null): QueryView {
  const { sort: _was, ...rest } = view ?? {}
  return desc === null ? rest : { ...rest, sort: [{ column, desc }] }
}

/** The view grouped by one more column, or by one fewer. */
export function groupedBy(view: QueryView | undefined, column: string, on: boolean): QueryView {
  const was = view?.group ?? []
  const group = on ? [...was.filter((g) => g !== column), column].slice(-QUERY_GROUPS_MAX) : was.filter((g) => g !== column)
  const { group: _g, ...rest } = view ?? {}
  return group.length ? { ...rest, group } : rest
}

/** The view with a column adding up one way, or not at all. */
export function totalled(view: QueryView | undefined, column: string, total: QueryTotal | null): QueryView {
  const { [column]: _was, ...others } = view?.totals ?? {}
  const totals = total ? { ...others, [column]: total } : others
  const { totals: _t, ...rest } = view ?? {}
  return Object.keys(totals).length ? { ...rest, totals } : rest
}

/** The view with a column's width set by hand, or, with null, fitted again. */
export function widened(view: QueryView | undefined, column: string, width: number | null): QueryView {
  const { [column]: _w, ...others } = view?.widths ?? {}
  const widths = width === null ? others : { ...others, [column]: width }
  const { widths: _all, ...rest } = view ?? {}
  return Object.keys(widths).length ? { ...rest, widths } : rest
}

/** JSON with every object's keys in order, so two equal values read the same. */
function stable(value: unknown): string {
  const sorted = (v: unknown): unknown => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted((v as Record<string, unknown>)[k])])) : v)
  return JSON.stringify(sorted(value))
}

/** What a condition compares a value as: the text a hub reads back as the same value. */
function clauseText(value: unknown): string {
  return typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value)
}

/** A condition turned round: what it kept is left out. */
function opposite(c: GridClause): GridClause {
  if (c.where) {
    const match = c.match ?? 'any'
    if (match !== 'all') return { field: c.field, op: c.op, value: c.value, where: c.where, match: match === 'any' ? 'none' : 'any', ...(c.not ? { not: true } : {}) }
    return { field: c.field, op: c.op, value: c.value, where: c.where, match, ...(c.not ? {} : { not: true }) }
  }
  if (c.op === 'eq' || c.op === 'neq') return { field: c.field, op: c.op === 'eq' ? 'neq' : 'eq', value: c.value }
  return c.not ? { field: c.field, op: c.op, value: c.value } : { field: c.field, op: c.op, value: c.value, not: true }
}

function sameClause(a: GridClause, b: GridClause): boolean {
  return a.field === b.field && a.op === b.op && a.value === b.value && !a.not === !b.not && (a.match ?? 'any') === (b.match ?? 'any') && stable(a.where ?? null) === stable(b.where ?? null)
}

/**
 * The conditions after a share of a column is picked: picking the same again
 * takes it away, its opposite goes, and a value kept of a field replaces the
 * value kept before, since a field holds one.
 */
export function withShare(clauses: readonly GridClause[], picked: GridClause): GridClause[] {
  if (clauses.some((c) => sameClause(c, picked))) return clauses.filter((c) => !sameClause(c, picked))
  const against = opposite(picked)
  const single = picked.op === 'eq' && !picked.field.startsWith('r:')
  return [...clauses.filter((c) => !sameClause(c, against) && !(single && c.field === picked.field && c.op === 'eq')), picked]
}

/** The conditions after a value of a column is picked: keep the rows holding it, or, `not`, leave them out. No value is picked as the column not being set. */
export function pickValue(where: readonly GridClause[], column: string, value: unknown, not: boolean): GridClause[] {
  const set: GridClause = value === null || value === undefined ? { field: column, op: 'exists', value: '', not: true } : { field: column, op: 'eq', value: clauseText(value) }
  return withShare(where, not ? opposite(set) : set)
}

/** The view after a value of a column is picked, as `pickValue` says. */
export function pickedIn(view: QueryView | undefined, column: string, value: unknown, not: boolean): QueryView {
  const next = pickValue(view?.where ?? [], column, value, not)
  const { where: _w, ...rest } = view ?? {}
  return next.length ? { ...rest, where: next } : rest
}

const isKey = (id: string): boolean => id === '$key' || id === 'key'

/** How wide each column is drawn, unless a person set it: wide enough for its header and its longest value among the first rows, within bounds the room sets. */
export function widthsOf(columns: readonly QueryColumn[], rows: readonly QueryRow[], room: number, set: Readonly<Record<string, number>> = {}): number[] {
  const sample = rows.slice(0, 400)
  return columns.map((c, i) => {
    if (set[c.id]) return set[c.id]!
    const longest = Math.max(c.title.length + 4, ...sample.map((r) => cellText(r.values[i]).length))
    const most = Math.min(c.id === 'title' || isKey(c.id) ? 360 : 280, Math.round(room * (c.id === 'title' ? (room < 640 ? 0.5 : 0.4) : 0.45)))
    return Math.min(most, Math.max(96, Math.round(longest * 7.4) + 28))
  })
}

/** A group's name among all the groups of an answer: the keys of it and every group round it. */
export function groupKey(path: readonly unknown[]): string {
  return stable(path.map((v) => {
    const all = cells(v)
    return all.length === 0 ? null : all.length === 1 ? stable(all[0]) : stable(all.map(stable).sort())
  }))
}
