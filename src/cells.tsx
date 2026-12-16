// A listing's cells, as Orrery's catalog grid draws them: a status as its
// lamp, a choice as its chip, a link as its address, a relation as chips of
// what it points at, a time as how long ago.

import type { ReactNode } from 'react'
import { Chip, Lamp } from './Chip.js'
import { ago, moneyText } from './format.js'
import type { ListingEntity, ListingFieldDef, ListingRef } from './types.js'

/** A column of a listing. Its id says what fills it: `status`, `title`, `key`, `state`, `owner`, `lastSeenAt`, `updatedAt`, a field as `f:<name>`, a relation as `r:<name>`, what points here as `i:<blueprint>.<relation>`, or a member's own. */
export interface ListingColumn {
  id: string
  title: string
  width: number
  def?: ListingFieldDef
}

/** How many values a cell draws before it says how many more there are. */
const SHOWN = 3

/** What the state of an entity looks like as a chip. */
export const STATE_DEF: ListingFieldDef = { type: 'enum', values: ['active', 'missing', 'deleted'], colors: { active: 'green', missing: 'yellow', deleted: 'grey' } }

/** A value cut to fit one line. */
function short(value: unknown, max = 80): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') return value.length > max ? `${value.slice(0, max - 1)}…` : value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (Array.isArray(value)) return value.map((v) => short(v, 30)).join(', ')
  const text = JSON.stringify(value)
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

/** How a listing cell links to an entity: its page, or none. */
export type RefHref = (ref: ListingRef) => string | undefined

/** An entity another points at, as a small chip, linked to its page when the caller says where that is. */
export function RefChip({ target, hint, href }: { target: ListingRef; hint?: string; href?: RefHref }) {
  const text = <span className="oui-truncate">{target.title ?? target.key.split('/').pop()}</span>
  const to = href?.(target)
  return to ? (
    <a href={to} className="oui-ref" title={hint ?? target.key}>
      {text}
    </a>
  ) : (
    <span className="oui-ref" title={hint ?? target.key}>
      {text}
    </span>
  )
}

function Chips({ children, more }: { children: ReactNode; more: number }) {
  return (
    <span className="oui-chips">
      {children}
      {more > 0 && <span className="oui-mono oui-faint">+{more}</span>}
    </span>
  )
}

/** One cell of a listing as the catalog grid draws it. A column it does not know is empty. */
export function ListingCell({ e, column, href }: { e: ListingEntity; column: ListingColumn; href?: RefHref }) {
  const id = column.id
  switch (id) {
    case 'status':
      return <Lamp level={e.status.level} title={e.status.reasons.join('\n')} />
    case 'title':
      return <span className="oui-strong">{e.title}</span>
    case 'key':
      return <span className="oui-mono oui-muted">{e.key}</span>
    case 'state':
      return <Chip value={e.state} def={STATE_DEF} />
    case 'owner':
      return <span className="oui-mono oui-muted">{e.owner}</span>
    case 'lastSeenAt':
      return <span className="oui-muted oui-nums">{ago(e.lastSeenAt)}</span>
    case 'updatedAt':
      return <span className="oui-muted oui-nums">{ago(e.updatedAt)}</span>
  }
  if (id.startsWith('r:') || id.startsWith('i:')) {
    const name = id.slice(2)
    const targets = (id.startsWith('r:') ? e.relations[name] : e.incomingRefs?.[name]) ?? []
    const count = id.startsWith('i:') ? (e.incomingCount?.[name] ?? targets.length) : targets.length
    return (
      <Chips more={count - Math.min(SHOWN, targets.length)}>
        {targets.slice(0, SHOWN).map((t) => (
          <RefChip key={`${t.blueprint}:${t.key}`} target={t} href={href} />
        ))}
      </Chips>
    )
  }
  if (!id.startsWith('f:')) return null
  const v = e.fields[id.slice(2)]
  if (v === null || v === undefined || v === '') return <span className="oui-faint">-</span>
  return <FieldValue v={v} def={column.def} people={e.people} href={href} />
}

/** A field's value: a person as a chip of who they are, a choice as its chip, a link as its address, a time as how long ago, money as money. */
export function FieldValue({ v, def, people, href }: { v: unknown; def: ListingFieldDef | undefined; people?: ListingEntity['people']; href?: RefHref }) {
  if (def?.type === 'user' && people) {
    const values = (Array.isArray(v) ? v : [v]).filter((x): x is string => typeof x === 'string')
    if (values.some((x) => people[x.trim().toLowerCase()]))
      return (
        <Chips more={0}>
          {values.map((x) => {
            const person = people[x.trim().toLowerCase()]
            return person ? <RefChip key={x} target={person} hint={x} href={href} /> : <span key={x} className="oui-truncate">{x}</span>
          })}
        </Chips>
      )
  }
  if ((def?.type === 'enum' || def?.chip) && typeof v === 'string') return <Chip value={v} def={def} />
  if (typeof v === 'boolean') return <Chip value={String(v)} label={v ? 'yes' : 'no'} def={def} />
  if (def?.type === 'url' || def?.type === 'openapi') {
    const links = (Array.isArray(v) ? v : [v]).filter((x): x is string => typeof x === 'string' && x !== '')
    if (links.length)
      return (
        <Chips more={0}>
          {links.map((url) => (
            <a key={url} href={url} target="_blank" rel="noreferrer" title={url} className="oui-link" onClick={(ev) => ev.stopPropagation()}>
              {url.replace(/^https?:\/\//, '')}
            </a>
          ))}
        </Chips>
      )
  }
  if (def?.type === 'datetime' && typeof v === 'string') return <span className="oui-muted oui-nums">{ago(v)}</span>
  if (Array.isArray(v) && v.every((x) => typeof x === 'string') && (def?.type === 'enum' || def?.type === 'array'))
    return (
      <Chips more={v.length - Math.min(SHOWN, v.length)}>
        {(v as string[]).slice(0, SHOWN).map((x) => (
          <Chip key={x} value={x} def={def} />
        ))}
      </Chips>
    )
  if (typeof v === 'number') {
    if (def?.format?.kind === 'currency')
      return (
        <span className="oui-mono" title={String(v)}>
          {moneyText(v, def.format)}
        </span>
      )
    return <span className="oui-mono">{Number.isInteger(v) ? v : v.toFixed(2)}</span>
  }
  return <span>{short(v)}</span>
}
