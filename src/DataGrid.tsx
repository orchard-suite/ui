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

import { useVirtualizer } from '@tanstack/react-virtual'
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref, type UIEvent } from 'react'

/** A column as the grid lays it out. */
export interface GridColumn {
  id: string
  width: number
  /** Its values sit at the right, as numbers do. */
  end?: boolean
  /** It stays put at the left while the rest scroll, after the pinned columns before it. */
  pinned?: boolean
}

/** One line the grid draws: a group's heading, a row, a row not read yet, or a row opened to show more. */
export type GridLine<R, G> =
  | { kind: 'group'; key: string; depth: number; folded: boolean; group: G }
  | { kind: 'row'; key: string; depth: number; row: R; open?: boolean }
  | { kind: 'pending'; key: string; depth: number }
  | { kind: 'detail'; key: string; depth: number; row: R }

/** A column outside the caller's columns, pinned at one side: what it holds in the header, on each line, and in each foot. */
export interface GridSide<R, G> {
  width: number
  head?: ReactNode
  cell: (line: Extract<GridLine<R, G>, { kind: 'row' | 'group' }>) => ReactNode
}

/** A row at the foot: totals, or the spread of each column's values. */
export interface GridFoot {
  label: string
  /** What sits under the lead column. */
  lead?: ReactNode
  cell: (column: GridColumn, index: number) => ReactNode
}

export interface DataGridProps<R, G> {
  /** What the grid is called to a screen reader. */
  label: string
  columns: readonly GridColumn[]
  lines: readonly GridLine<R, G>[]
  /** What a column's header holds. The grid adds the edge its width is dragged by. */
  head: (column: GridColumn, index: number) => ReactNode
  /** What a row's cell holds. */
  cell: (row: R, column: GridColumn, index: number) => ReactNode
  /** What a group's heading holds under each column. */
  group?: (group: G, line: Extract<GridLine<R, G>, { kind: 'group' }>, column: GridColumn, index: number) => ReactNode
  /** What an opened row shows, in the room the grid has. */
  detail?: (row: R, room: number) => ReactNode
  lead?: GridSide<R, G>
  trail?: GridSide<R, G>
  feet?: readonly GridFoot[]
  /** Rows open and groups fold: a tree of rows, not a flat grid. */
  tree?: boolean
  /** How each column is sorted, for the header to say. */
  sort?: (column: GridColumn) => 'ascending' | 'descending' | undefined
  selected?: (row: R) => boolean
  /** A row drawn quieter, such as a hidden one. */
  quiet?: (row: R) => boolean
  /** Whether a press on a cell does something, so it looks pressable. */
  pressable?: (row: R, column: GridColumn, index: number) => boolean
  cellTitle?: (row: R, column: GridColumn, index: number) => string | undefined
  /** A cell pressed, by the pointer or Enter. A press on a link or a button inside it is that link's or button's. */
  onPress?: (row: R, column: GridColumn, index: number, anchor: HTMLElement) => void
  /** Space on a row. Left out, Space presses what the lead holds. */
  onSpace?: (row: R) => void
  onFold?: (line: Extract<GridLine<R, G>, { kind: 'group' }>) => void
  /** A column's edge dragged: while it moves, then once more when it is let go. A double click asks for its fitted width, as 0. */
  onResize?: (column: GridColumn, width: number, done: boolean) => void
  /** The first and last lines drawn, so a caller reads the rows they need. */
  onDrawn?: (first: number, last: number) => void
  /** How wide the grid is, as it changes. */
  onRoom?: (width: number) => void
  /** More for a column's header, such as what a drag to move it needs. */
  headProps?: (column: GridColumn, index: number) => HTMLAttributes<HTMLDivElement>
  rowHeight?: number
  groupHeight?: number
  detailHeight?: number
  scrollRef?: Ref<HTMLDivElement>
  onScroll?: (event: UIEvent<HTMLDivElement>) => void
  /** A new value scrolls back to the top: a different question was asked. */
  resetKey?: string
  /** What shows when there are no lines. */
  empty?: ReactNode
  className?: string
}

/** Where the keyboard is: a line, and a column; -1 is the lead and `columns.length` the trail. */
interface Cursor {
  line: number
  col: number
}

const INSIDE = 'a[href], button, input, select, textarea'

export function DataGrid<R, G>(props: DataGridProps<R, G>) {
  const { label, columns, lines, head, cell, group, detail, lead, trail, feet = [], tree = false, sort, selected, quiet, pressable, cellTitle, onPress, onSpace, onFold, onResize, onDrawn, onRoom, headProps, rowHeight = 33, groupHeight = 35, detailHeight = 240, scrollRef, onScroll, resetKey, empty, className = '' } = props
  const id = useId()
  const scroller = useRef<HTMLDivElement | null>(null)
  const body = useRef<HTMLDivElement>(null)
  const virtual = useVirtualizer({ count: lines.length, getScrollElement: () => scroller.current, getItemKey: (i) => lines[i]?.key ?? i, estimateSize: (i) => (lines[i]?.kind === 'group' ? groupHeight : lines[i]?.kind === 'detail' ? detailHeight : rowHeight), overscan: 16 })
  const [room, setRoom] = useState(1200)
  const [more, setMore] = useState(false)
  const [cursor, setCursor] = useState<Cursor | null>(null)
  // The cursor is drawn while the keyboard moves it, not after a press of the pointer.
  const [keyed, setKeyed] = useState(false)
  const leadWidth = lead?.width ?? 0
  const lefts = pinnedLefts(columns, leadWidth)
  const lastPinned = lefts.findLastIndex((l) => l !== undefined)
  const total = leadWidth + columns.reduce((a, c) => a + c.width, 0) + (trail?.width ?? 0)
  const first = lead ? -1 : 0
  const last = trail ? columns.length : columns.length - 1

  const measure = () => {
    const el = scroller.current
    if (!el) return
    setMore(!trail && el.scrollLeft + el.clientWidth < el.scrollWidth - 2)
    const width = Math.max(320, Math.round(el.clientWidth / 40) * 40)
    setRoom(width)
    onRoom?.(width)
  }
  useLayoutEffect(() => {
    measure()
    const el = scroller.current
    if (!el) return
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [total]) // eslint-disable-line react-hooks/exhaustive-deps
  // What sits inside a cell is reached through the cell, so Tab leaves the grid in one step.
  useLayoutEffect(() => {
    body.current?.querySelectorAll<HTMLElement>(INSIDE).forEach((el) => (el.tabIndex = -1))
  })
  // A cursor past the end, after the rows narrowed, comes back to the last line.
  useEffect(() => setCursor((c) => (c && c.line >= lines.length ? (lines.length ? { line: lines.length - 1, col: c.col } : null) : c)), [lines.length])
  const drawn = virtual.getVirtualItems()
  const from = drawn[0]?.index ?? 0
  const to = drawn.at(-1)?.index ?? 0
  useEffect(() => onDrawn?.(from, to), [from, to]) // eslint-disable-line react-hooks/exhaustive-deps
  const asked = useRef(resetKey)
  useEffect(() => {
    if (asked.current === resetKey) return
    asked.current = resetKey
    virtual.scrollToIndex(0)
  }, [resetKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const cellId = (line: number, col: number) => `${id}-${line}-${col}`
  const move = (at: Cursor) => {
    setCursor(at)
    virtual.scrollToIndex(at.line, { align: 'auto' })
    requestAnimationFrame(() => document.getElementById(cellId(at.line, at.col))?.scrollIntoView({ block: 'nearest', inline: 'nearest' }))
  }
  // A cell's link first, then whatever else it holds to press.
  const pressInside = (at: Cursor) => {
    const el = document.getElementById(cellId(at.line, at.col))
    ;(el?.querySelector<HTMLElement>('a[href]') ?? el?.querySelector<HTMLElement>(INSIDE))?.click()
  }
  const startCol = lastPinned >= 0 ? 0 : first

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!lines.length || e.target !== e.currentTarget) return
    setKeyed(true)
    const at = cursor ?? { line: 0, col: startCol }
    const step: Record<string, () => Cursor> = {
      ArrowDown: () => ({ line: Math.min(lines.length - 1, at.line + 1), col: at.col }),
      ArrowUp: () => ({ line: Math.max(0, at.line - 1), col: at.col }),
      ArrowRight: () => ({ line: at.line, col: Math.min(last, at.col + 1) }),
      ArrowLeft: () => ({ line: at.line, col: Math.max(first, at.col - 1) }),
      Home: () => ({ line: e.ctrlKey || e.metaKey ? 0 : at.line, col: first }),
      End: () => ({ line: e.ctrlKey || e.metaKey ? lines.length - 1 : at.line, col: last }),
      PageDown: () => ({ line: Math.min(lines.length - 1, at.line + 20), col: at.col }),
      PageUp: () => ({ line: Math.max(0, at.line - 20), col: at.col }),
    }
    if (step[e.key]) {
      e.preventDefault()
      move(step[e.key]!())
      return
    }
    const line = cursor && lines[cursor.line]
    if (!cursor || !line) return
    if (e.key === ' ') {
      e.preventDefault()
      if (line.kind === 'group') onFold?.(line)
      else if (line.kind === 'row' && onSpace) onSpace(line.row)
      else if (lead) pressInside({ line: cursor.line, col: -1 })
    } else if (e.key === 'Enter' || e.key === 'F2') {
      e.preventDefault()
      if (line.kind === 'group') onFold?.(line)
      // A cell that does nothing of its own when pressed presses what it holds, such as its link.
      else if (line.kind === 'row' && onPress && cursor.col >= 0 && cursor.col < columns.length && (pressable ? pressable(line.row, columns[cursor.col]!, cursor.col) : true)) {
        const el = document.getElementById(cellId(cursor.line, cursor.col))
        if (el) onPress(line.row, columns[cursor.col]!, cursor.col, el)
      } else pressInside(cursor)
    }
  }

  const on = (line: number, col: number) => keyed && cursor?.line === line && cursor.col === col
  const place = (i: number): CSSProperties => ({ width: columns[i]!.width, flex: 'none', ...(lefts[i] !== undefined ? { left: lefts[i] } : {}) })
  const pin = (i: number) => (lefts[i] !== undefined ? ` oui-pin${i === lastPinned ? ' oui-pin-last' : ''}` : '')
  const end = (i: number) => (columns[i]!.end ? ' oui-end' : '')
  const side = (where: 'lead' | 'trail', width: number, content: ReactNode, extra = '', at?: Cursor) => (
    <div id={at ? cellId(at.line, at.col) : undefined} role={at ? 'gridcell' : undefined} aria-hidden={at ? undefined : true} className={`oui-${where}${extra}${at && on(at.line, at.col) ? ' oui-on' : ''}`} style={{ width, flex: 'none' }}>
      {content}
    </div>
  )
  const active = cursor ? cellId(cursor.line, cursor.col) : undefined

  return (
    <div className={`oui-grid ${className}`}>
      <div
        ref={(el) => {
          scroller.current = el
          if (typeof scrollRef === 'function') scrollRef(el)
          else if (scrollRef) scrollRef.current = el
        }}
        onScroll={(e) => {
          measure()
          onScroll?.(e)
        }}
        tabIndex={0}
        onKeyDown={onKey}
        onPointerDown={() => setKeyed(false)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setKeyed(false)}
        onFocus={(e) => e.target === e.currentTarget && !cursor && lines.length > 0 && setCursor({ line: 0, col: startCol })}
        role={tree ? 'treegrid' : 'grid'}
        aria-label={label}
        aria-rowcount={lines.length + 1}
        aria-colcount={columns.length}
        aria-activedescendant={active}
        className="oui-scroll"
        style={{ scrollPaddingLeft: lastPinned >= 0 ? (lefts[lastPinned] ?? 0) + columns[lastPinned]!.width : leadWidth, scrollPaddingRight: trail?.width ?? 0 }}
      >
        <div className="oui-sheet" style={{ width: total, minWidth: '100%' }}>
          <div role="row" aria-rowindex={1} className="oui-head">
            {lead && side('lead', lead.width, lead.head, ' oui-side-head')}
            {columns.map((c, i) => (
              <div key={c.id} role="columnheader" aria-sort={sort?.(c)} {...headProps?.(c, i)} className={`oui-th${pin(i)}${end(i)}${headProps?.(c, i).className ? ` ${headProps(c, i).className}` : ''}`} style={place(i)}>
                {head(c, i)}
                {onResize && <Resizer width={c.width} onResize={(w, done) => onResize(c, w, done)} />}
              </div>
            ))}
            <div className="oui-fill" aria-hidden />
            {trail && side('trail', trail.width, trail.head, ' oui-side-head')}
          </div>
          <div ref={body} className="oui-body" style={{ height: virtual.getTotalSize() }}>
            {drawn.map((v) => {
              const line = lines[v.index]!
              const index = v.index
              return (
                <div key={line.key} ref={virtual.measureElement} data-index={index} className="oui-line" style={{ transform: `translateY(${v.start}px)` }}>
                  {line.kind === 'group' ? (
                    <div role="row" aria-rowindex={index + 2} aria-expanded={!line.folded} aria-level={line.depth + 1} className="oui-row oui-group" style={{ minHeight: groupHeight }}>
                      {lead && side('lead', lead.width, lead.cell(line), '', { line: index, col: -1 })}
                      {columns.map((c, i) => (
                        <div key={c.id} id={cellId(index, i)} role="gridcell" className={`oui-td${pin(i)}${end(i)}${on(index, i) ? ' oui-on' : ''}`} style={place(i)} onClick={i === 0 ? () => (setCursor({ line: index, col: i }), onFold?.(line)) : undefined}>
                          {group?.(line.group, line, c, i)}
                        </div>
                      ))}
                      <div className="oui-fill" aria-hidden />
                      {trail && side('trail', trail.width, trail.cell(line), '', { line: index, col: columns.length })}
                    </div>
                  ) : line.kind === 'detail' ? (
                    <div className="oui-detail">
                      <div className="oui-detail-in" style={{ width: Math.max(300, room - 4), paddingLeft: leadWidth + 16 }}>
                        {detail?.(line.row, room)}
                      </div>
                    </div>
                  ) : line.kind === 'pending' ? (
                    <div role="row" aria-rowindex={index + 2} aria-busy className="oui-row" style={{ minHeight: rowHeight }}>
                      {lead && side('lead', lead.width, null)}
                      {columns.map((c, i) => (
                        <div key={c.id} role="gridcell" className={`oui-td${pin(i)}`} style={place(i)}>
                          <span className="oui-pending" />
                        </div>
                      ))}
                      <div className="oui-fill" aria-hidden />
                      {trail && side('trail', trail.width, null)}
                    </div>
                  ) : (
                    <div role="row" aria-rowindex={index + 2} aria-expanded={tree ? !!line.open : undefined} aria-selected={selected ? selected(line.row) : undefined} className={`oui-row${selected?.(line.row) ? ' oui-selected' : ''}${quiet?.(line.row) ? ' oui-quiet' : ''}`} style={{ minHeight: rowHeight }}>
                      {lead && side('lead', lead.width, lead.cell(line), '', { line: index, col: -1 })}
                      {columns.map((c, i) => {
                        const presses = !!onPress && (pressable ? pressable(line.row, c, i) : true)
                        return (
                          <div
                            key={c.id}
                            id={cellId(index, i)}
                            role="gridcell"
                            aria-colindex={i + 1}
                            title={cellTitle?.(line.row, c, i)}
                            className={`oui-td${pin(i)}${end(i)}${presses ? ' oui-press' : ''}${on(index, i) ? ' oui-on' : ''}`}
                            style={place(i)}
                            onClick={(e) => {
                              setCursor({ line: index, col: i })
                              if (presses && !(e.target as HTMLElement).closest(INSIDE)) onPress!(line.row, c, i, e.currentTarget)
                            }}
                          >
                            {cell(line.row, c, i)}
                          </div>
                        )
                      })}
                      <div className="oui-fill" aria-hidden />
                      {trail && side('trail', trail.width, trail.cell(line), '', { line: index, col: columns.length })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          {feet.length > 0 && lines.length > 0 && (
            <div className="oui-feet">
              {feet.map((f) => (
                <div key={f.label} role="row" aria-label={f.label} className="oui-foot">
                  {lead && side('lead', lead.width, f.lead ?? null, ' oui-side-head')}
                  {columns.map((c, i) => (
                    <div key={c.id} role="gridcell" className={`oui-tf${pin(i)}${end(i)}`} style={place(i)}>
                      {f.cell(c, i)}
                    </div>
                  ))}
                  <div className="oui-fill" aria-hidden />
                  {trail && side('trail', trail.width, null, ' oui-side-head')}
                </div>
              ))}
            </div>
          )}
        </div>
        {lines.length === 0 && empty && <div className="oui-empty">{empty}</div>}
      </div>
      {more && <div aria-hidden className="oui-more" />}
    </div>
  )
}

/** Where each pinned column sits from the left edge, after the lead and the pinned columns before it; undefined for one that scrolls. */
function pinnedLefts(columns: readonly GridColumn[], lead: number): (number | undefined)[] {
  let left = lead
  return columns.map((c) => {
    if (!c.pinned) return undefined
    const at = left
    left += c.width
    return at
  })
}

/** The edge a column's width is dragged by. */
function Resizer({ width, onResize }: { width: number; onResize: (width: number, done: boolean) => void }) {
  const start = (e: ReactPointerEvent<HTMLSpanElement>) => {
    e.preventDefault()
    e.stopPropagation()
    const from = e.clientX
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    let now = width
    const moved = (m: PointerEvent) => {
      now = Math.max(40, Math.round(width + m.clientX - from))
      onResize(now, false)
    }
    const up = () => {
      el.removeEventListener('pointermove', moved)
      el.removeEventListener('pointerup', up)
      onResize(now, true)
    }
    el.addEventListener('pointermove', moved)
    el.addEventListener('pointerup', up)
  }
  // The mouse's own press is kept back too, so a header that drags to move its column does not start a drag from its edge.
  return <span aria-hidden className="oui-resize" onPointerDown={start} onMouseDown={(e) => e.preventDefault()} onClick={(e) => e.stopPropagation()} onDoubleClick={() => onResize(0, true)} />
}
