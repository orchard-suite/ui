import { describe, expect, test } from 'bun:test'
import { readMember, readPanel, wrap, type PageRef } from './contract.js'
import { PanelEnd } from './panel-end.js'
import { SproutStore } from './store.js'

const PAGE: PageRef = { href: '/things/12', title: 'Checkout', things: [{ kind: 'service', title: 'Checkout' }] }
const HELLO = wrap({ kind: 'hello', app: 'Catalog', look: 'dark', width: 1440, page: PAGE, shown: true })

describe('a message', () => {
  test('is read only in the shape it was made in', () => {
    expect(readMember(HELLO)?.kind).toBe('hello')
    expect(readMember({ ...HELLO, page: { href: '/x' } })).toBeUndefined()
    expect(readMember({ kind: 'full' })).toBeUndefined()
    expect(readMember(wrap({ kind: 'close' }))).toBeUndefined()
    expect(readPanel(wrap({ kind: 'act', act: 'open', target: '/actions/restart' }))).toMatchObject({ act: 'open' })
    expect(readPanel({ ...wrap({ kind: 'ready' }), kind: 'constructor' })).toBeUndefined()
  })
})

describe("the panel's end", () => {
  const stage = () => {
    const sent: [unknown, string][] = []
    const parent = { postMessage: (m: unknown, to: string) => sent.push([m, to]) }
    let on: ((e: unknown) => void) | undefined
    const win = { parent, addEventListener: (_: string, fn: (e: unknown) => void) => (on = fn), removeEventListener: () => undefined }
    const end = new PanelEnd(['https://catalog.example.com'], win as unknown as Window)
    const heard: string[] = []
    end.hear((m) => heard.push(m.kind))
    return { sent, heard, end, say: (data: unknown, origin = 'https://catalog.example.com', source: unknown = parent) => on?.({ data, origin, source }) }
  }

  test('answers the page that frames it, when the hub names that page', () => {
    const s = stage()
    s.say(wrap({ kind: 'page', page: PAGE }))
    expect(s.heard).toEqual([])
    s.say(HELLO)
    s.say(wrap({ kind: 'page', page: PAGE }))
    expect(s.heard).toEqual(['hello', 'page'])
    expect(s.sent).toEqual([[wrap({ kind: 'ready' }), 'https://catalog.example.com']])
  })

  test('says nothing to a page the hub does not name, or to a window that is not its frame', () => {
    const s = stage()
    s.say(HELLO, 'https://elsewhere.example.net')
    s.say(HELLO, 'https://catalog.example.com', {})
    s.end.tell({ kind: 'close' })
    expect(s.heard).toEqual([])
    expect(s.sent).toEqual([])
  })
})

test('what is asked before the panel answers is said once it does', () => {
  const store = new SproutStore(undefined, undefined)
  store.ask({ about: 'catalog/service/checkout' })
  expect(store.get()).toMatchObject({ open: true, drawn: true })
  const said: string[] = []
  store.reach((m) => said.push(m.kind))
  store.full()
  expect(said).toEqual(['ask', 'full'])
})
