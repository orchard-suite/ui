// How a grid writes a value: as text, a number with its separators or as
// money, and a time in the reader's own zone.

import type { FieldFormat, QueryTotal } from './types.js'

/** The values a cell holds: none for an empty one, each of a list, or the one. */
export function cells(value: unknown): unknown[] {
  if (value === null || value === undefined || value === '') return []
  return Array.isArray(value) ? value.filter((v) => v !== null && v !== undefined && v !== '') : [value]
}

/** A value as one line of text. */
export function textOf(value: unknown): string {
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (value && typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

/** A cell as text, the way the grid writes it and a copy takes it. */
export function cellText(value: unknown): string {
  return cells(value).map(textOf).join(', ')
}

/** How many decimal places a currency's major unit has: 2 for USD, 0 for JPY. */
function minorDigits(currency: string): number {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2
}

/** A stored number as money: 123456 in USD minor units is $1,234.56. */
export function moneyText(value: number, format: FieldFormat, locale?: string): string {
  const digits = minorDigits(format.currency)
  const amount = format.minor ? value / 10 ** digits : value
  return new Intl.NumberFormat(locale, { style: 'currency', currency: format.currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(amount)
}

/** A number as a person reads it: as its format says, or grouped with at most two decimals. */
export function numberText(value: number, format?: FieldFormat, locale = 'en-US'): string {
  return format?.kind === 'currency' ? moneyText(value, format, locale) : value.toLocaleString(locale, { maximumFractionDigits: 2 })
}

/** A value that names a calendar day and no time, such as 2026-09-07. */
const DAY = /^\d{4}-\d{2}-\d{2}$/

/** A moment in the reader's own time: the day and the minute. A day with no time is that day, in no zone: midnight UTC read in Chicago would be the evening before. */
export function when(iso: string): string {
  if (DAY.test(iso)) return new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
  const d = new Date(iso)
  return `${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} ${d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`
}

/** How long ago a moment was, or how far ahead, in its largest whole unit. */
export function ago(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return 'never'
  const ms = now - new Date(iso).getTime()
  if (ms < -60_000) return `in ${span(-ms)}`
  if (ms < 0) return 'just now'
  return `${span(ms)} ago`
}

function span(ms: number): string {
  const s = Math.round(ms / 1000)
  if (s < 60) return `${s}s`
  const m = Math.round(s / 60)
  if (m < 60) return `${m}m`
  const h = Math.round(m / 60)
  if (h < 48) return `${h}h`
  return `${Math.round(h / 24)}d`
}

/** The totals that count rows or values, whatever the column holds. */
const COUNTS: ReadonlySet<QueryTotal> = new Set(['count', 'filled', 'distinct'])

/** A total as the foot and a group write it: a sum, a mean, or a bound of money as money; a count as a count. */
export function totalText(t: number | string, kind: string | undefined, format: FieldFormat | undefined, total: QueryTotal | undefined): string {
  if (typeof t === 'number') return numberText(t, total && COUNTS.has(total) ? undefined : format)
  return kind === 'datetime' && !Number.isNaN(Date.parse(t)) ? when(t) : t
}
