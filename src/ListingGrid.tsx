// A listing as Orrery's catalog draws it: every entity a list matched, read a
// block at a time, with the title pinned, groups that fold, and at the foot
// the spread of each column's values as a bar of chips a click narrows by.
// It draws what it is handed. Where the rows come from, what a pick of a
// share does, and how a cell is changed are the caller's.

import { useMemo, useState, type HTMLAttributes, type MouseEvent, type ReactNode, type Ref, type UIEvent } from 'react'
import { ListingCell, STATE_DEF, type ListingColumn, type RefHref } from './cells.js'
import { valueColor } from './colors.js'
import { DataGrid, type GridColumn, type GridLine, type GridSide } from './DataGrid.js'
import { DistributionBar } from './DistributionBar.js'
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight } from './icons.js'
import { MenuItem, MenuSection, Popover } from './Popover.js'
import type { ColumnDistribution, ListingBlueprint, ListingEntity, ListingGroup } from './types.js'

/** The lines of a listing, by position among all that matched: each group's heading, then a place for each of its rows unless it is folded. */
export type ListingLine = GridLine<number, ListingGroup>

const META_FIRST: readonly ListingColumn[] = [
  { id: 'status', title: '', width: 36 },
  { id: 'title', title: 'Title', width: 240 },
]
const META_LAST: readonly ListingColumn[] = [
  { id: 'key', title: 'Key', width: 220 },
  { id: 'state', title: 'State', width: 130 },
  { id: 'updatedAt', title: 'Updated', width: 130 },
]

/** The columns a listing of a blueprint shows: its status and title, then its fields and relations, or only those `only` names, then its key, state, and when it changed. */
export function listingColumns(bp: ListingBlueprint, only?: readonly string[]): ListingColumn[] {
  const fields = Object.entries(bp.fields).map(([id, f]) => ({ id: `f:${id}`, title: f.title ?? id, width: f.type === 'markdown' || f.type === 'object' ? 240 : f.type === 'url' ? 200 : 150, def: f }))
  const relations = Object.entries(bp.relations).map(([id, r]) => ({ id: `r:${id}`, title: r.title ?? id, width: 180 }))
  const all = [...META_FIRST, ...fields, ...relations, ...META_LAST]
  if (!only) return all
  return only.flatMap((id) => all.find((c) => c.id === id || c.id === `f:${id}` || c.id === `r:${id}`) ?? [])
}

/** What a listing is sorted by when a column is: the `sort` a hub's listing takes. */
export function sortKeyOf(column: Pick<ListingColumn, 'id'>): string {
  if (column.id.startsWith('f:')) return column.id.slice(2)
  return ['status', 'key', 'state', 'owner', 'lastSeenAt', 'updatedAt'].includes(column.id) ? `$${column.id}` : column.id
}

/** The lines of the whole listing, top to bottom. A folded group keeps its heading and none of its rows. */
export function listingLines(total: number, groups: readonly ListingGroup[] | null | undefined, folded: ReadonlySet<string>): ListingLine[] {
  if (!groups) return Array.from({ length: total }, (_, at) => ({ kind: 'row', key: `r${at}`, depth: 0, row: at }))
  const out: ListingLine[] = []
  for (const group of groups) {
    const shut = folded.has(group.key)
    out.push({ kind: 'group', key: `g${group.key}`, depth: 0, folded: shut, group })
    if (shut) continue
    for (let i = 0; i < group.count; i++) out.push({ kind: 'row', key: `r${group.start + i}`, depth: 1, row: group.start + i })
  }
  return out
}

export interface ListingGridProps<E extends ListingEntity> {
  label: string
  columns: readonly ListingColumn[]
  /** How many matched, whatever has been read of them. */
  total: number
  /** The row at a position among all that matched; undefined while it is read. */
  at: (index: number) => E | undefined
  /** The groups among all that matched, when the listing is grouped. */
  groups?: readonly ListingGroup[] | null
  /** How every row that matched shares out each column's values, by column id: the bars at the foot. */
  distribution?: Record<string, ColumnDistribution>
  /** The listing's order, as its `sort` (`-` before it for high to low). */
  sort?: string
  /** A header menu sorted it. With `onGroup`, the menu the grid opens on a header; left out with it, headers open nothing unless `onHeader` does. */
  onSort?: (sort: string) => void
  /** The column the listing is grouped by, and a header menu grouping by another, or by none. */
  groupBy?: string | null
  onGroup?: (column: string | null) => void
  /** The caller's own menu for a header, in place of the grid's. */
  onHeader?: (column: ListingColumn, anchor: HTMLElement) => void
  /** A header drawn by the caller; `fallback` draws it as the grid would. */
  renderHead?: (column: ListingColumn, fallback: () => ReactNode) => ReactNode
  headProps?: (column: ListingColumn) => HTMLAttributes<HTMLDivElement>
  /** A column's edge dragged to a new width, once it is let go. */
  onResize?: (column: string, width: number) => void
  /** A share of a column picked from the bar under it: keep its rows, or, `not`, leave them out. */
  onPick?: (column: ListingColumn, value: string | null, not: boolean) => void
  /** Where an entity's page is, for its title and every chip that points at one. */
  href?: RefHref
  /** A title followed, with the click's event to take over the navigation. */
  onOpen?: (entity: E, event: MouseEvent<HTMLAnchorElement>) => void
  /** A cell drawn by the caller; `fallback` draws it as the grid would. */
  renderCell?: (entity: E, column: ListingColumn, fallback: () => ReactNode) => ReactNode
  onPress?: (entity: E, column: ListingColumn, anchor: HTMLElement) => void
  pressable?: (entity: E, column: ListingColumn) => boolean
  cellTitle?: (entity: E, column: ListingColumn) => string | undefined
  /** A column at the left, such as a box to tick, and one at the right, such as a row's actions. Their cells get the line; a row's is its position. */
  lead?: GridSide<number, ListingGroup>
  trail?: GridSide<number, ListingGroup>
  selected?: (entity: E) => boolean
  onSpace?: (entity: E) => void
  /** The groups folded, and a group folded or opened, when the caller keeps them. */
  folded?: ReadonlySet<string>
  onFold?: (key: string) => void
  /** The first and last positions drawn, so the caller reads the blocks they sit in. */
  onDrawn?: (from: number, to: number) => void
  rowHeight?: number
  scrollRef?: Ref<HTMLDivElement>
  onScroll?: (event: UIEvent<HTMLDivElement>) => void
  resetKey?: string
  empty?: ReactNode
  className?: string
}

export function ListingGrid<E extends ListingEntity>(props: ListingGridProps<E>) {
  const { label, columns, total, at, groups, distribution, sort = 'title', onSort, groupBy, onGroup, onHeader, renderHead, headProps, onResize, onPick, href, onOpen, renderCell, onPress, pressable, cellTitle, lead, trail, selected, onSpace, folded: kept, onFold, onDrawn, rowHeight = 37, scrollRef, onScroll, resetKey, empty, className } = props
  const [ownFolded, setFolded] = useState<ReadonlySet<string>>(new Set())
  const folded = kept ?? ownFolded
  const fold = (key: string) => (onFold ? onFold(key) : setFolded((f) => (f.has(key) ? new Set([...f].filter((k) => k !== key)) : new Set([...f, key]))))
  const lines = useMemo(() => listingLines(total, groups, folded), [total, groups, folded])
  const [dragged, setDragged] = useState<{ column: string; width: number } | null>(null)
  const [menu, setMenu] = useState<{ column: ListingColumn; anchor: HTMLElement } | null>(null)
  const grid: GridColumn[] = columns.map((c, i) => ({ id: c.id, width: dragged?.column === c.id ? dragged.width : c.width, pinned: pinnedAt(columns, i) }))
  const byId = new Map(columns.map((c) => [c.id, c]))
  const col = (c: GridColumn) => byId.get(c.id)!
  const entity = (line: number) => at(line)
  const opens = onHeader ?? (onSort || onGroup ? (column: ListingColumn, anchor: HTMLElement) => setMenu({ column, anchor }) : undefined)
  const spreadAt = columns.findIndex((c) => !distribution?.[c.id] && c.width >= 120)
  const drawnRows = (from: number, to: number) => {
    if (!onDrawn) return
    const rows = lines.slice(from, to + 1).filter((l) => l.kind === 'row')
    const first = rows[0]
    const last = rows.at(-1)
    onDrawn(first?.kind === 'row' ? first.row : 0, last?.kind === 'row' ? last.row : 0)
  }

  const header = (c: ListingColumn) => {
    const key = sortKeyOf(c)
    const active = sort === key || sort === `-${key}`
    const draw = () => (
      <span className={`oui-list-head${active ? ' oui-strong' : ''}`} title={[c.title, c.def?.description].filter(Boolean).join('\n') || undefined}>
        {c.title}
        {active && (sort.startsWith('-') ? <ArrowDown aria-label="high to low" className="oui-icon-sm" /> : <ArrowUp aria-label="low to high" className="oui-icon-sm" />)}
      </span>
    )
    const inner = renderHead ? renderHead(c, draw) : draw()
    // Not a button: Firefox never starts a drag from inside one, and a header the caller lets move (`headProps`) is dragged by what it shows.
    const open = (el: HTMLElement) => opens?.(c, el.parentElement ?? el)
    return opens ? (
      <span role="button" tabIndex={0} aria-haspopup="menu" className="oui-head-button oui-head-plain" onClick={(e) => open(e.currentTarget)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), open(e.currentTarget))}>
        {inner}
      </span>
    ) : (
      <span className="oui-head-button oui-head-plain">{inner}</span>
    )
  }

  return (
    <>
      <DataGrid<number, ListingGroup>
        label={label}
        className={`oui-listing${className ? ` ${className}` : ''}`}
        columns={grid}
        lines={lines}
        rowHeight={rowHeight}
        groupHeight={rowHeight}
        head={(c) => header(col(c))}
        headProps={headProps ? (c) => headProps(col(c)) : undefined}
        sort={(c) => {
          const key = sortKeyOf(c)
          return sort === key ? 'ascending' : sort === `-${key}` ? 'descending' : undefined
        }}
        onResize={onResize ? (c, width, done) => (done ? (setDragged(null), width > 0 && onResize(c.id, width)) : setDragged({ column: c.id, width })) : undefined}
        cell={(pos, c) => {
          const e = entity(pos)
          if (!e) return <span className="oui-pending" />
          const column = col(c)
          const draw = () =>
            column.id === 'title' ? (
              <a href={href?.(e)} className="oui-title-link" onClick={(ev) => onOpen?.(e, ev)}>
                {e.title}
              </a>
            ) : (
              <ListingCell e={e} column={column} href={href} />
            )
          return renderCell ? renderCell(e, column, draw) : draw()
        }}
        group={(g, line, _c, i) =>
          i === 0 ? (
            <button type="button" aria-expanded={!line.folded} onClick={(ev) => (ev.stopPropagation(), fold(g.key))} className="oui-group-span">
              {line.folded ? <ChevronRight className="oui-icon" /> : <ChevronDown className="oui-icon" />}
              {g.key} <span className="oui-faint">· {g.count}</span>
            </button>
          ) : null
        }
        onFold={(line) => fold(line.group.key)}
        lead={lead}
        trail={trail}
        selected={selected ? (pos) => !!entity(pos) && selected(entity(pos)!) : undefined}
        quiet={(pos) => !!entity(pos)?.hidden}
        pressable={onPress ? (pos, c) => !!entity(pos) && (pressable ? pressable(entity(pos)!, col(c)) : true) : undefined}
        cellTitle={cellTitle ? (pos, c) => (entity(pos) ? cellTitle(entity(pos)!, col(c)) : undefined) : undefined}
        onPress={onPress ? (pos, c, _i, anchor) => entity(pos) && onPress(entity(pos)!, col(c), anchor) : undefined}
        onSpace={onSpace ? (pos) => entity(pos) && onSpace(entity(pos)!) : undefined}
        onDrawn={drawnRows}
        scrollRef={scrollRef}
        onScroll={onScroll}
        resetKey={resetKey}
        empty={empty}
        feet={
          distribution && total > 0
            ? [
                {
                  label: 'Spread of values',
                  cell: (c, i) => {
                    const column = col(c)
                    // The status column is too narrow for a bar.
                    const d = column.id === 'status' ? undefined : distribution[column.id]
                    if (d) return <DistributionBar dist={d} total={total} colorOf={(value) => valueColor(column.id === 'state' ? STATE_DEF : column.def, value)} {...(onPick ? { onPick: (value: string | null, not: boolean) => onPick(column, value, not) } : {})} />
                    return i === spreadAt ? <span className="oui-small oui-muted oui-nowrap">Spread of values</span> : null
                  },
                },
              ]
            : []
        }
      />
      {menu && (
        <Popover anchor={menu.anchor} menu label={`${menu.column.title || 'Status'} column`} onClose={() => setMenu(null)} width={224}>
          <MenuSection title={menu.column.title || 'Status'} />
          {onSort && (
            <>
              <MenuItem check="radio" autoFocus active={sort === sortKeyOf(menu.column)} onClick={() => (onSort(sortKeyOf(menu.column)), setMenu(null))}>
                Sort low to high
              </MenuItem>
              <MenuItem check="radio" active={sort === `-${sortKeyOf(menu.column)}`} onClick={() => (onSort(`-${sortKeyOf(menu.column)}`), setMenu(null))}>
                Sort high to low
              </MenuItem>
            </>
          )}
          {onGroup && (
            <MenuItem check="checkbox" active={groupBy === groupKeyOf(menu.column)} onClick={() => (onGroup(groupBy === groupKeyOf(menu.column) ? null : groupKeyOf(menu.column)), setMenu(null))}>
              Group by {menu.column.title || 'status'}
            </MenuItem>
          )}
        </Popover>
      )}
    </>
  )
}

/** The status and the title stay put at the left when they lead. */
function pinnedAt(columns: readonly ListingColumn[], i: number): boolean {
  const id = columns[i]!.id
  return (i === 0 && (id === 'status' || id === 'title')) || (i === 1 && id === 'title' && columns[0]!.id === 'status')
}

/** What a listing is grouped by when a column is: the `group` a hub's listing takes. */
function groupKeyOf(column: Pick<ListingColumn, 'id'>): string {
  return column.id === 'title' ? '$title' : sortKeyOf(column)
}
