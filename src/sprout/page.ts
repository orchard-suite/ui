// Sprout's acts on the page beside its chat. The page's declaration and what
// it draws make the page Sprout reads with a message, and an act Sprout calls
// runs here. Go scrolls to a heading, mark lights a passage, panel opens one
// the page marks with `data-sprout-panel`, filter opens the address the
// declaration gives it, and open goes to another page of the same app. Each
// moves only what the person sees; an act the page does not offer does
// nothing.

import { PAGE_ACTS, PAGE_LIMITS, type PageAct, type PageActKind, type PageDecl, type PageRef, type PageThing } from './contract.js'

/** The highlight a marked passage is drawn with. */
export const MARK_HIGHLIGHT = 'sprout-mark'
const PANEL = 'data-sprout-panel'

const words = (s: string | null | undefined): string => (s ?? '').replace(/\s+/g, ' ').trim()
const unique = (list: readonly string[]): string[] => [...new Set(list.filter(Boolean))].slice(0, PAGE_LIMITS.targets).map((s) => s.slice(0, PAGE_LIMITS.words))

/** The page's own body, apart from the member's frame and the chat. */
export const pageRoot = (): HTMLElement | null => document.querySelector<HTMLElement>('main#main')

const headings = (root: ParentNode): HTMLElement[] => [...root.querySelectorAll<HTMLElement>('h1,h2,h3')]
const panels = (root: ParentNode): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(`[${PANEL}]`)]
/** The words a heading or a panel is asked for by. */
const nameOf = (s: string | null | undefined): string => words(s).slice(0, PAGE_LIMITS.words)

const SAYS: Record<PageActKind, string> = {
  go: 'scroll to a heading',
  mark: 'light a passage, by its exact words',
  panel: 'open a panel',
  filter: 'narrow the list',
  open: 'open another page of this app, by its address',
}

/** The acts the page offers, each with where it can go as drawn now. */
function actsOf(decl: PageDecl, root: ParentNode | null): PageAct[] {
  const targets: Record<PageActKind, string[] | undefined> = {
    go: root ? unique(headings(root).map((h) => words(h.textContent))) : [],
    mark: undefined,
    panel: root ? unique(panels(root).map((p) => p.getAttribute(PANEL) ?? '')) : [],
    filter: unique(Object.keys(decl.filters ?? {})),
    open: decl.places ? unique(decl.places) : undefined,
  }
  return decl.acts
    .filter((a) => targets[a] === undefined || targets[a].length > 0)
    .map((act) => ({ act, says: (act === 'open' && decl.opens ? decl.opens : SAYS[act]).slice(0, PAGE_LIMITS.words), ...(targets[act] ? { targets: targets[act] } : {}) }))
}

/** A thing with its name cut to what a page may say. An address is said whole or not at all: half of one names another thing. */
const clipped = (t: PageThing): PageThing => ({ kind: t.kind.slice(0, PAGE_LIMITS.kind), title: t.title.slice(0, PAGE_LIMITS.words), ...(t.address && t.address.length <= PAGE_LIMITS.words ? { address: t.address } : {}) })

/** The page as Sprout reads it: where it is, its things, the words selected, and the acts open on it. */
export function pageRefOf(href: string, title: string, decl: PageDecl, selected: string, root: ParentNode | null = pageRoot()): PageRef {
  const acts = actsOf(decl, root)
  const said = words(selected).slice(0, PAGE_LIMITS.selected)
  return { href, title: title.slice(0, PAGE_LIMITS.words), things: decl.things.slice(0, PAGE_LIMITS.things).map(clipped), ...(said ? { selected: said } : {}), ...(acts.length ? { acts: acts.slice(0, PAGE_LIMITS.acts) } : {}) }
}

/** The range of the first place the words stand in the page's text, across the elements they span. */
export function findPassage(root: Node, passage: string): Range | null {
  const want = words(passage).toLowerCase()
  if (!want) return null
  const nodes: Text[] = []
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let n = walk.nextNode(); n; n = walk.nextNode()) nodes.push(n as Text)
  // The page's text with runs of space as one, and where each of its letters came from.
  let flat = ''
  const from: { node: Text; at: number }[] = []
  for (const node of nodes) {
    const t = node.data
    for (let i = 0; i < t.length; i++) {
      const space = /\s/.test(t[i]!)
      if (space && (flat.endsWith(' ') || flat === '')) continue
      flat += space ? ' ' : t[i]!.toLowerCase()
      from.push({ node, at: i })
    }
  }
  const start = flat.indexOf(want)
  if (start < 0) return null
  const a = from[start]!
  const b = from[start + want.length - 1]!
  const range = document.createRange()
  range.setStart(a.node, a.at)
  range.setEnd(b.node, b.at + 1)
  return range
}

/** Lights the words in the range and brings them into view; the page's next move takes the light away. */
export function lightRange(range: Range): void {
  if (typeof Highlight === 'function' && CSS.highlights) CSS.highlights.set(MARK_HIGHLIGHT, new Highlight(range))
  range.startContainer.parentElement?.scrollIntoView({ block: 'center', behavior: 'smooth' })
}

/** Lights the passage and brings it into view; false when the page does not hold those words. */
function mark(root: HTMLElement, passage: string): boolean {
  const range = findPassage(root, passage)
  if (range) lightRange(range)
  return range !== null
}

/** An address of this same app, or nothing: Sprout never takes the person anywhere else. */
export function ownAddress(href: string): string | undefined {
  try {
    const to = new URL(href, location.href)
    return to.origin === location.origin ? `${to.pathname}${to.search}${to.hash}` : undefined
  } catch {
    return undefined
  }
}

/** Runs one act Sprout called, when the page offers it; says whether it did. */
export function runAct(input: unknown, decl: PageDecl, go: (href: string) => void, root: HTMLElement | null = pageRoot()): boolean {
  if (typeof input !== 'object' || input === null) return false
  const { act, target } = input as { act?: unknown; target?: unknown }
  if (typeof target !== 'string' || !(PAGE_ACTS as readonly unknown[]).includes(act) || !decl.acts.includes(act as PageActKind)) return false
  const want = words(target)
  switch (act as PageActKind) {
    case 'go': {
      const h = root && headings(root).find((x) => nameOf(x.textContent) === want)
      h?.scrollIntoView({ block: 'start', behavior: 'smooth' })
      return Boolean(h)
    }
    case 'mark':
      return root ? mark(root, want) : false
    case 'panel': {
      const p = root && panels(root).find((x) => nameOf(x.getAttribute(PANEL)) === want)
      if (!p) return false
      if (p instanceof HTMLDetailsElement) p.open = true
      else if (p.getAttribute('aria-expanded') !== 'true' && p.getAttribute('aria-selected') !== 'true') p.click()
      p.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      return true
    }
    case 'filter': {
      const href = decl.filters?.[want]
      if (href) go(href)
      return Boolean(href)
    }
    case 'open': {
      const href = /^(\/|https?:)/.test(want) ? ownAddress(want) : undefined
      if (href) go(href)
      return Boolean(href)
    }
  }
}

/** The words selected on the page, apart from the chat, as they stand now. */
function selectedNow(): string {
  const s = typeof getSelection === 'function' ? getSelection() : null
  const root = pageRoot()
  if (!s || s.isCollapsed || !root || !s.anchorNode || !root.contains(s.anchorNode)) return ''
  return words(s.toString())
}

let held = ''
/** Words still lit on the page that already went with a message: they go with no other. */
let spent = ''

/**
 * Keeps the words the person selects on the page while the chat is open;
 * returns the way to stop. A chat drawn in the same page takes the browser's
 * one selection when it is clicked, so there the words are kept (`keep`)
 * until others are selected; a chat in a frame leaves them lit, so there they
 * go when the person clears them. `heard` runs when what is kept changes.
 */
export function watchSelection({ keep, heard }: { readonly keep: boolean; readonly heard?: () => void }): () => void {
  const onSelection = (): void => {
    const now = selectedNow()
    if (now !== spent) spent = ''
    const next = now && now !== spent ? now : keep ? held : ''
    if (next === held) return
    held = next
    heard?.()
  }
  document.addEventListener('selectionchange', onSelection)
  return () => document.removeEventListener('selectionchange', onSelection)
}

/** The words selected on the page that have gone with no message yet. */
export function selection(): string {
  const now = selectedNow()
  return now && now !== spent ? now : held
}

/** The words last selected on the page, which go with the next message and only that one. */
export function takeSelection(): string {
  const said = selection()
  held = ''
  spent = selectedNow()
  return said
}

/** The page moved on: its selection and the passage Sprout marked go with it. */
export function leavePage(): void {
  held = ''
  spent = ''
  if (typeof CSS !== 'undefined') CSS.highlights?.delete(MARK_HIGHLIGHT)
}
