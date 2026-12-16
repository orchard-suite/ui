import { describe, expect, test } from 'bun:test'
import { listingLines } from './ListingGrid.js'
import { queryLines } from './QueryGrid.js'
import type { QueryAnswer } from './types.js'
import { groupKey, pickedIn } from './view.js'

const row = (key: string) => ({ blueprint: 'service', key, values: [key] })

describe('the lines a grid draws', () => {
  test('a shaped answer places each innermost group\'s rows by their indexes, and a folded group hides what it holds', () => {
    const answer: Pick<QueryAnswer, 'rows' | 'groups'> = {
      rows: [row('a'), row('b'), row('c')],
      groups: [
        { column: 'team', value: 'payments', count: 2, totals: {}, groups: [{ column: 'tier', value: 'gold', count: 2, totals: {}, rows: [2, 0] }] },
        { column: 'team', value: null, count: 1, totals: {}, rows: [1] },
      ],
    }
    const open = queryLines(answer, new Set(), new Set(['service:c']))
    expect(open.map((l) => (l.kind === 'group' ? `g:${String(l.group.value)}` : `${l.kind}:${l.kind === 'pending' ? '' : l.row.key}`))).toEqual(['g:payments', 'g:gold', 'row:c', 'detail:c', 'row:a', 'g:null', 'row:b'])
    const folded = queryLines(answer, new Set([groupKey(['payments'])]), new Set())
    expect(folded.map((l) => l.kind)).toEqual(['group', 'group', 'row'])
  })

  test('a grouped listing holds a place for each row of an open group, by its position among all that matched', () => {
    const lines = listingLines(5, [{ key: 'a', start: 0, count: 2 }, { key: 'b', start: 2, count: 3 }], new Set(['b']))
    expect(lines.map((l) => (l.kind === 'row' ? l.row : l.kind))).toEqual(['group', 0, 1, 'group'])
  })

  test('picking a value a second time takes the condition away, and leaving it out replaces keeping it', () => {
    const kept = pickedIn(undefined, 'team', 'payments', false)
    expect(kept.where).toEqual([{ field: 'team', op: 'eq', value: 'payments' }])
    expect(pickedIn(kept, 'team', 'payments', true).where).toEqual([{ field: 'team', op: 'neq', value: 'payments' }])
    expect(pickedIn(kept, 'team', 'payments', false).where).toBeUndefined()
  })
})
