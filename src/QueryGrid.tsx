// A query's answer as a grid: every row the view kept, as it shapes them. A
// column's header opens what can be done with it (order, group, add up,
// width, where it moves); a cell opens what can be done with its value (keep
// only it, leave it out, group by it, copy it); a group folds; a row opens in
// place when the caller says what it shows. The title stays put while the
// rest scroll sideways, and the foot adds up the columns the view asks for.
// Every change is a new view handed to `onView`: the grid keeps none itself.

import { useMemo, useState, type MouseEvent, type ReactNode } from 'react'
import { DataGrid, type GridColumn, type GridLine } from './DataGrid.js'
import { Lamp } from './Chip.js'
import { cells, cellText, numberText, totalText, when } from './format.js'
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Plus } from './icons.js'
import { MenuItem, MenuSection, Popover } from './Popover.js'
import { STATUS_LEVELS, type QueryAnswer, type QueryAnswerGroup, type QueryColumn, type QueryRow, type QueryView, type StatusLevel } from './types.js'
import { groupedBy, groupKey, pickedIn, sortedBy, TOTAL_WORDS, totalled, totalsFor, widened, widthsOf } from './view.js'

const LEVELS: ReadonlySet<string> = new Set(STATUS_LEVELS)
/** The edge each row's source colour takes. */
const EDGE = 3
/** The room a row's opener takes before the title. */
const OPENER = 28

export interface QueryGridProps {
  /** The answer, as `POST /v1/query?shaped=true` returns it: its innermost groups name their rows. */
  answer: QueryAnswer
  /** The view the answer was shaped by: its order, groups, totals, and widths. */
  view?: QueryView
  /** A menu changed the view. Left out, the grid is read only: no menus, no width to drag. */
  onView?: (view: QueryView | undefined) => void
  /** What the grid is called to a screen reader. */
  label?: string
  /** The colour of each source's rows, as CSS, by source (`answer.counts`' keys): an edge on each row, and a square in the header of each column it fills. */
  hues?: Readonly<Record<string, string>>
  /** What each source fills a column with, in words, when the answer reads several. */
  fromWords?: (column: QueryColumn) => string | undefined
  /** Where a row's page is; its title links there. Left out, or undefined for a row, its title is text. */
  rowHref?: (row: QueryRow) => string | undefined
  /** A row's title followed, by a click or by Enter, with the click's event to take over the navigation. Left out, the link goes to `rowHref`. */
  onOpenRow?: (row: QueryRow, event: MouseEvent<HTMLAnchorElement>) => void
  /** What a row shows opened in place. Left out, rows do not open. */
  renderDetail?: (row: QueryRow, room: number) => ReactNode
  /** A cell drawn by the caller; `fallback` draws it as the grid would. */
  renderCell?: (value: unknown, row: QueryRow, column: QueryColumn, fallback: () => ReactNode) => ReactNode
  /** Opens the caller's own way to narrow by a column's values. */
  onNarrow?: (column: string) => void
  /** Column changes, when the reader may change the query. */
  onRemove?: (column: string) => void
  onMove?: (column: string, by: -1 | 1) => void
  onEditColumn?: (column: string) => void
  /** A class on the grid's frame, for its size where it stands. */
  className?: string
}

type Line = GridLine<QueryRow, QueryAnswerGroup>
type Menu = { anchor: HTMLElement; kind: 'head' | 'cell' | 'foot'; col: number; value?: unknown }

export const rowId = (row: Pick<QueryRow, 'blueprint' | 'key'>): string => `${row.blueprint}:${row.key}`

/** The lines an answer draws, top to bottom: each group's heading, then what it holds unless it is folded, and an opened row followed by its detail. */
export function queryLines(answer: Pick<QueryAnswer, 'rows' | 'groups'>, folded: ReadonlySet<string>, open: ReadonlySet<string>): Line[] {
  const out: Line[] = []
  const rows = (list: readonly QueryRow[], depth: number) => {
    for (const row of list) {
      const id = rowId(row)
      const opened = open.has(id)
      out.push({ kind: 'row', key: `r${id}`, row, depth, open: opened })
      if (opened) out.push({ kind: 'detail', key: `d${id}`, row, depth })
    }
  }
  const groups = (list: readonly QueryAnswerGroup[], depth: number, path: unknown[]) => {
    for (const group of list) {
      const key = groupKey([...path, group.value])
      const shut = folded.has(key)
      out.push({ kind: 'group', key: `g${key}`, group, depth, folded: shut })
      if (shut) continue
      if (group.groups) groups(group.groups, depth + 1, [...path, group.value])
      else rows((group.rows ?? []).flatMap((i) => answer.rows[i] ?? []), depth + 1)
    }
  }
  if (answer.groups) groups(answer.groups, 0, [])
  else rows(answer.rows, 0)
  return out
}

export function QueryGrid({ answer, view, onView, label = 'Answer', hues = {}, fromWords, rowHref, onOpenRow, renderDetail, renderCell, onNarrow, onRemove, onMove, onEditColumn, className }: QueryGridProps) {
  const columns = answer.columns
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set())
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set())
  const lines = useMemo(() => queryLines(answer, folded, open), [answer, folded, open])
  const [room, setRoom] = useState(1200)
  const [dragged, setDragged] = useState<{ column: string; width: number } | null>(null)
  const [menu, setMenu] = useState<Menu | null>(null)
  const widths = useMemo(() => widthsOf(columns, answer.rows, room, { ...view?.widths, ...(dragged ? { [dragged.column]: dragged.width } : {}) }), [columns, answer.rows, room, view?.widths, dragged])
  const titleAt = Math.max(0, columns.findIndex((c) => c.id === 'title'))
  const grid: GridColumn[] = columns.map((c, i) => ({ id: c.id, width: widths[i]!, end: c.kind === 'number', pinned: i === titleAt }))
  const sort = view?.sort?.[0]
  const grouped = new Set(view?.group ?? [])
  const sources = Object.keys(answer.counts)
  const opens = !!renderDetail

  const toggle = (set: ReadonlySet<string>, key: string) => {
    const next = new Set(set)
    if (!next.delete(key)) next.add(key)
    return next
  }
  const fold = (line: Extract<Line, { kind: 'group' }>) => setFolded((f) => toggle(f, line.key.slice(1)))
  const openRow = (row: QueryRow) => opens && setOpen((o) => toggle(o, rowId(row)))
  const totalShown = (i: number, t: number | string) => totalText(t, columns[i]!.kind, columns[i]!.format, view?.totals?.[columns[i]!.id])

  const value = (v: unknown, row: QueryRow, column: QueryColumn) => {
    const draw = () => <Cell value={v} column={column} />
    return renderCell ? renderCell(v, row, column, draw) : draw()
  }
  const title = (row: QueryRow, v: unknown) => {
    const text = cellText(v) || row.key
    const href = rowHref?.(row)
    if (!href) return <span className="oui-strong">{text}</span>
    return (
      <a href={href} className="oui-title-link" onClick={(e) => onOpenRow?.(row, e)}>
        {text}
      </a>
    )
  }
  const opener = (shown: boolean, words: string, act: () => void, big = false) => (
    <button type="button" aria-label={words} onClick={act} className="oui-opener">
      {shown ? <ChevronDown className={big ? 'oui-icon-md' : 'oui-icon'} /> : <ChevronRight className={big ? 'oui-icon-md' : 'oui-icon'} />}
    </button>
  )

  return (
    <>
      <DataGrid<QueryRow, QueryAnswerGroup>
        label={label}
        className={className}
        columns={grid}
        lines={lines}
        tree
        onRoom={setRoom}
        sort={(c) => (sort?.column === c.id ? (sort.desc ? 'descending' : 'ascending') : undefined)}
        lead={{
          width: EDGE + OPENER,
          cell: (line) =>
            line.kind === 'group' ? (
              <span className="oui-lead-in" style={{ paddingLeft: EDGE }}>{opener(!line.folded, `${line.folded ? 'Open' : 'Fold'} ${groupLabel(line.group, columns)}`, () => fold(line), true)}</span>
            ) : (
              <span className="oui-lead-in">
                <span className="oui-edge" style={{ width: EDGE, background: hues[line.row.blueprint] }} />
                {opens && opener(!!line.open, line.open ? 'Close the row' : 'Open the row', () => openRow(line.row))}
              </span>
            ),
        }}
        head={(c, i) => {
          const column = columns[i]!
          const by = sort?.column === c.id ? (sort.desc ? 'desc' : 'asc') : null
          const words = fromWords?.(column)
          const inner = (
            <>
              <span className={`oui-head-title${by || grouped.has(c.id) ? ' oui-strong' : ''}`}>
                {column.title}
                {column.estimated && <span className="oui-note" title="Some values are from before the hub kept history: a value marked ≈ is the earliest the hub knew, carried back, and an empty one may be unknown">≈ estimated</span>}
                {by === 'asc' && <ArrowUp aria-label="low to high" className="oui-icon-sm" />}
                {by === 'desc' && <ArrowDown aria-label="high to low" className="oui-icon-sm" />}
                {grouped.has(c.id) && <span className="oui-note">grouped</span>}
              </span>
              {sources.length > 1 && (
                <span className="oui-squares">
                  {sources.map((s) => (
                    <span key={s} aria-hidden className={`oui-square${column.from[s] === undefined ? ' oui-square-empty' : ''}`} style={column.from[s] !== undefined ? { background: hues[s] } : undefined} />
                  ))}
                  {words && <span className="oui-sr">{words}</span>}
                </span>
              )}
            </>
          )
          return onView ? (
            <button type="button" aria-haspopup="menu" title={words} onClick={(e) => setMenu({ anchor: e.currentTarget, kind: 'head', col: i })} className="oui-head-button">
              {inner}
            </button>
          ) : (
            <span className="oui-head-button" title={words}>
              {inner}
            </span>
          )
        }}
        onResize={onView ? (c, width, done) => (done ? (setDragged(null), onView(widened(view, c.id, width || null))) : setDragged({ column: c.id, width })) : undefined}
        cell={(row, c, i) => {
          const v = row.values[i]
          const guessed = row.estimated?.includes(c.id) ? (
            <span className="oui-faint" title="Estimated: the earliest value the hub knew, carried back to this moment">
              ≈<span className="oui-sr"> estimated:</span>{' '}
            </span>
          ) : null
          return (
            <>
              {guessed}
              {i === titleAt ? title(row, v) : value(v, row, columns[i]!)}
            </>
          )
        }}
        pressable={(_, __, i) => i !== titleAt && !!onView}
        onPress={(row, _c, i, anchor) => setMenu({ anchor, kind: 'cell', col: i, value: row.values[i] })}
        onSpace={openRow}
        onFold={fold}
        group={(g, line, c, i) => {
          if (i === titleAt) {
            const at = columns.findIndex((x) => x.id === g.column)
            return (
              <span className="oui-group-head" style={{ paddingLeft: line.depth * 14 }}>
                <span className="oui-muted oui-small">{columns[at]?.title}</span>
                <span className="oui-strong oui-group-value">
                  {g.column === '$status' && typeof g.value === 'string' && LEVELS.has(g.value) ? (
                    <span className="oui-with-lamp">
                      <Lamp level={g.value as StatusLevel} /> {groupLabel(g, columns)}
                    </span>
                  ) : (
                    groupLabel(g, columns)
                  )}
                </span>
                <span className="oui-small oui-muted oui-nums">{g.count.toLocaleString('en-US')}</span>
              </span>
            )
          }
          const t = g.totals[c.id]
          return t !== undefined && t !== null ? <span>{totalShown(i, t)}</span> : null
        }}
        detail={renderDetail}
        feet={[
          {
            label: 'Totals',
            cell: (c, i) => {
              const total = view?.totals?.[c.id]
              const t = answer.totals?.[c.id]
              const content = total ? (
                <>
                  <span className="oui-muted">{TOTAL_WORDS[total]}</span>
                  <span className="oui-nums">{t === null || t === undefined ? '-' : totalShown(i, t)}</span>
                </>
              ) : i === titleAt ? (
                <span className="oui-muted oui-nums">{answer.kept.toLocaleString('en-US')} rows</span>
              ) : onView ? (
                <Plus className="oui-icon-sm" />
              ) : null
              const column = columns[i]!
              return onView ? (
                <button type="button" aria-haspopup="menu" onClick={(e) => setMenu({ anchor: e.currentTarget, kind: 'foot', col: i })} aria-label={total ? `${column.title}: ${TOTAL_WORDS[total]} ${t ?? ''}. Change how it adds up` : `Add up ${column.title}`} className={`oui-foot-button${total ? ' oui-foot-set' : ''}`}>
                  {content}
                </button>
              ) : (
                <span className="oui-foot-button oui-foot-set">{content}</span>
              )
            },
          },
        ]}
      />
      {menu && onView && menu.kind === 'head' && (
        <HeaderMenu
          anchor={menu.anchor}
          column={columns[menu.col]!}
          first={menu.col === 0}
          last={menu.col === columns.length - 1}
          view={view}
          onView={onView}
          {...(onNarrow ? { onNarrow: () => onNarrow(columns[menu.col]!.id) } : {})}
          {...(onRemove ? { onRemove: () => onRemove(columns[menu.col]!.id) } : {})}
          {...(onMove ? { onMove: (by: -1 | 1) => onMove(columns[menu.col]!.id, by) } : {})}
          {...(onEditColumn ? { onEdit: () => onEditColumn(columns[menu.col]!.id) } : {})}
          onClose={() => setMenu(null)}
        />
      )}
      {menu && onView && menu.kind === 'cell' && <CellMenu anchor={menu.anchor} column={columns[menu.col]!} value={menu.value} view={view} onView={onView} onClose={() => setMenu(null)} />}
      {menu && onView && menu.kind === 'foot' && <TotalMenu anchor={menu.anchor} column={columns[menu.col]!} view={view} onView={onView} onClose={() => setMenu(null)} />}
    </>
  )
}

/** A group's value as its heading says it. */
function groupLabel(g: QueryAnswerGroup, columns: readonly QueryColumn[]): string {
  const column = columns.find((c) => c.id === g.column)
  if (!cells(g.value).length) return 'No value'
  return typeof g.value === 'number' && column?.kind === 'number' ? numberText(g.value, column.format) : cellText(g.value)
}

/** One value as the grid writes it: a status with its lamp, a time in the reader's own, a number with its separators, a list joined, and long words held to a few lines (the cell's menu and its row say the rest). */
export function Cell({ value, column }: { value: unknown; column: QueryColumn }) {
  const all = cells(value)
  if (!all.length) return null
  if (column.id === '$status' && typeof value === 'string' && LEVELS.has(value)) {
    return (
      <span className="oui-with-lamp">
        <Lamp level={value as StatusLevel} /> {value}
      </span>
    )
  }
  if (column.kind === 'number') return <>{all.map((v) => (typeof v === 'number' ? numberText(v, column.format) : cellText(v))).join(', ')}</>
  if (column.kind === 'datetime') return <>{all.map((v) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? when(v) : cellText(v))).join(', ')}</>
  return <span className="oui-clamp">{cellText(value)}</span>
}

/** What can be done with a column: its order, its groups, how it adds up, its width and place, and narrowing by it. */
function HeaderMenu({ anchor, column, first, last, view, onView, onNarrow, onRemove, onMove, onEdit, onClose }: { anchor: HTMLElement; column: QueryColumn; first: boolean; last: boolean; view: QueryView | undefined; onView: (v: QueryView | undefined) => void; onNarrow?: () => void; onRemove?: () => void; onMove?: (by: -1 | 1) => void; onEdit?: () => void; onClose: () => void }) {
  const kind = column.kind
  const sort = view?.sort?.[0]?.column === column.id ? (view.sort[0].desc ? 'desc' : 'asc') : null
  const grouped = !!view?.group?.includes(column.id)
  const total = view?.totals?.[column.id]
  const act = (f: () => void) => () => (f(), onClose())
  const low = kind === 'number' ? '1 → 9' : kind === 'datetime' ? 'Oldest first' : 'A → Z'
  const high = kind === 'number' ? '9 → 1' : kind === 'datetime' ? 'Newest first' : 'Z → A'
  return (
    <Popover anchor={anchor} menu label={`${column.title} column`} onClose={onClose} width={240}>
      <MenuSection title={column.title} />
      <MenuItem check="radio" active={sort === 'asc'} autoFocus onClick={act(() => onView(sortedBy(view, column.id, sort === 'asc' ? null : false)))}>
        Sort {low}
      </MenuItem>
      <MenuItem check="radio" active={sort === 'desc'} onClick={act(() => onView(sortedBy(view, column.id, sort === 'desc' ? null : true)))}>
        Sort {high}
      </MenuItem>
      <MenuItem check="checkbox" active={grouped} onClick={act(() => onView(groupedBy(view, column.id, !grouped)))}>
        Group by {column.title}
      </MenuItem>
      {onNarrow && <MenuItem onClick={act(onNarrow)}>Narrow by its values…</MenuItem>}
      <MenuSection title="Add up" />
      {totalsFor(kind).map((t) => (
        <MenuItem key={t} check="radio" active={total === t} onClick={act(() => onView(totalled(view, column.id, total === t ? null : t)))}>
          {TOTAL_WORDS[t]}
        </MenuItem>
      ))}
      <MenuSection title="Column" />
      {onMove && !first && <MenuItem onClick={act(() => onMove(-1))}>Move left</MenuItem>}
      {onMove && !last && <MenuItem onClick={act(() => onMove(1))}>Move right</MenuItem>}
      {view?.widths?.[column.id] !== undefined && <MenuItem onClick={act(() => onView(widened(view, column.id, null)))}>Fit its width again</MenuItem>}
      {onEdit && <MenuItem onClick={act(onEdit)}>Rename, or change what fills it…</MenuItem>}
      {onRemove && (
        <MenuItem danger onClick={act(onRemove)}>
          Remove the column
        </MenuItem>
      )}
    </Popover>
  )
}

/** What can be done with a cell's value: keep only the rows holding it, leave them out, group by its column, or copy it. A list offers each of its values. */
function CellMenu({ anchor, column, value, view, onView, onClose }: { anchor: HTMLElement; column: QueryColumn; value: unknown; view: QueryView | undefined; onView: (v: QueryView | undefined) => void; onClose: () => void }) {
  const all = cells(value)
  const values: unknown[] = all.length ? all.slice(0, 6) : [null]
  const keep = (v: unknown, not: boolean) => () => (onView(pickedIn(view, column.id, v, not)), onClose())
  const words = (v: unknown) => (v === null ? 'no value' : cellText(v))
  return (
    <Popover anchor={anchor} menu label={`${column.title}: ${cellText(value) || 'no value'}`} onClose={onClose} width={288}>
      <MenuSection title={column.title} />
      {values.map((v, i) => (
        <div key={i}>
          <MenuItem autoFocus={i === 0} onClick={keep(v, false)}>
            <span className="oui-truncate">
              Keep only <b className="oui-strong">{words(v)}</b>
            </span>
          </MenuItem>
          <MenuItem onClick={keep(v, true)}>
            <span className="oui-truncate">
              Leave out <b className="oui-strong">{words(v)}</b>
            </span>
          </MenuItem>
        </div>
      ))}
      {!view?.group?.includes(column.id) && <MenuItem onClick={() => (onView(groupedBy(view, column.id, true)), onClose())}>Group by {column.title}</MenuItem>}
      {all.length > 0 && <MenuItem onClick={() => (void navigator.clipboard?.writeText(cellText(value)), onClose())}>Copy the value</MenuItem>}
    </Popover>
  )
}

/** How a column adds up at the foot and in each group. */
function TotalMenu({ anchor, column, view, onView, onClose }: { anchor: HTMLElement; column: QueryColumn; view: QueryView | undefined; onView: (v: QueryView | undefined) => void; onClose: () => void }) {
  const total = view?.totals?.[column.id]
  const pick = (t: Parameters<typeof totalled>[2]) => () => (onView(totalled(view, column.id, t)), onClose())
  return (
    <Popover anchor={anchor} menu label={`Add up ${column.title}`} onClose={onClose} width={224}>
      <MenuSection title={`Add up ${column.title}`} />
      {totalsFor(column.kind).map((t, i) => (
        <MenuItem key={t} check="radio" autoFocus={i === 0} active={total === t} onClick={pick(t)}>
          {TOTAL_WORDS[t]}
        </MenuItem>
      ))}
      {total && <MenuItem onClick={pick(null)}>Do not add it up</MenuItem>}
    </Popover>
  )
}
