import { useSyncExternalStore } from 'react'
import type { FaceState, MemberMessage } from './contract.js'

/** The panel's narrowest and first width; a narrower panel is a closed one. */
export const PANEL_MIN_WIDTH = 400
/** At this window width and below, the panel lays over the page and takes no room from it. */
export const PANEL_OVER_AT = 1099

export interface SproutState {
  readonly open: boolean
  /** The frame is there: the panel was opened, or is about to be. */
  readonly drawn: boolean
  /** The width the person chose, as wide as the window lets it be. */
  readonly width: number
  readonly face: FaceState
  /** The person's chief of staff has news they have not read. */
  readonly news: boolean
}

const OPEN = 'sprout.open'
const WIDTH = 'sprout.panel-beside-width'

function keep(storage: Storage | undefined, key: string, value: string): void {
  try {
    storage?.setItem(key, value)
  } catch {
    // A browser that keeps nothing still has the panel while the page lives.
  }
}
function kept(storage: Storage | undefined, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null
  } catch {
    return null
  }
}

/**
 * Whether Sprout's panel is open, how wide it is, and what waits to be said to
 * it. A member keeps one for the whole app, so the panel stays as it was
 * while the person moves between pages; the tab remembers it across a
 * reload, and the browser its width.
 */
export class SproutStore {
  private state: SproutState
  private readonly heard = new Set<() => void>()
  /** Said before the panel answered: it is said once it does. */
  private waiting: MemberMessage[] = []
  private send: ((m: MemberMessage) => void) | undefined

  constructor(
    private readonly tab: Storage | undefined = typeof sessionStorage === 'undefined' ? undefined : sessionStorage,
    private readonly browser: Storage | undefined = typeof localStorage === 'undefined' ? undefined : localStorage,
  ) {
    const open = kept(tab, OPEN) === 'yes'
    this.state = { open, drawn: open, width: Math.max(PANEL_MIN_WIDTH, Number(kept(browser, WIDTH)) || 0), face: 'resting', news: false }
  }

  get = (): SproutState => this.state
  subscribe = (fn: () => void): (() => void) => {
    this.heard.add(fn)
    return () => this.heard.delete(fn)
  }
  private set(next: Partial<SproutState>): void {
    const was = this.state
    const now = { ...was, ...next }
    if ((Object.keys(now) as (keyof SproutState)[]).every((k) => now[k] === was[k])) return
    this.state = now
    for (const fn of this.heard) fn()
  }

  open(): void {
    keep(this.tab, OPEN, 'yes')
    this.set({ open: true, drawn: true })
  }
  close(): void {
    keep(this.tab, OPEN, 'no')
    this.set({ open: false })
  }
  toggle(): void {
    if (this.state.open) this.close()
    else this.open()
  }
  /** The person is about to open it, such as when the pointer comes to its button: the frame loads now, out of sight. */
  warm(): void {
    this.set({ drawn: true })
  }
  /** Opens the panel on the person's chat about a thing, or with words in the message box. Nothing is sent for them. */
  ask(ask: { readonly about?: string; readonly words?: string }): void {
    this.open()
    this.say({ kind: 'ask', ...ask })
  }
  /** Goes to Sprout's own page, on the conversation the panel shows. */
  full(): void {
    this.open()
    this.say({ kind: 'full' })
  }
  widen(width: number): void {
    keep(this.browser, WIDTH, String(width))
    this.set({ width })
  }
  /** What the panel says of itself, or what the member read of it before the frame was there. */
  tell(said: Partial<Pick<SproutState, 'face' | 'news'>>): void {
    this.set(said)
  }

  private say(m: MemberMessage): void {
    if (this.send) this.send(m)
    else this.waiting.push(m)
  }
  /** The panel answered: what waited is said to it now, and the rest as it comes. Nothing means the panel is gone. */
  reach(send: ((m: MemberMessage) => void) | undefined): void {
    this.send = send
    if (!send) return
    const said = this.waiting
    this.waiting = []
    for (const m of said) send(m)
  }
}

export function useSprout(store: SproutStore): SproutState {
  return useSyncExternalStore(store.subscribe, store.get, store.get)
}

const OVER = `(max-width: ${PANEL_OVER_AT}px)`
const hearOver = (fn: () => void): (() => void) => {
  const m = matchMedia(OVER)
  m.addEventListener('change', fn)
  addEventListener('resize', fn)
  return () => {
    m.removeEventListener('change', fn)
    removeEventListener('resize', fn)
  }
}

/** The widest the panel gets in this window: what is left past the member's own room. */
export const widest = (leave: number, viewport = innerWidth): number => Math.max(PANEL_MIN_WIDTH, viewport - leave)

const roomOf = (s: SproutState, leave: number, viewport: number): number => (s.open && viewport ? Math.min(s.width, widest(leave, viewport)) : 0)
/** The window's width, or none where the panel lays over the page. */
const viewportNow = (): number => (matchMedia(OVER).matches ? 0 : innerWidth)

/** The room as it stands now, for what a page places by hand, such as a menu that must stay clear of the panel. */
export const sproutRoom = (store: SproutStore, leave: number): number => roomOf(store.get(), leave, viewportNow())

/**
 * The room the open panel takes from the page, in pixels: none while it is
 * shut, or while it lays over the page. `leave` is what the member keeps for
 * itself: its side bar, and its page at its narrowest.
 */
export function useSproutRoom(store: SproutStore, leave: number): number {
  return roomOf(useSprout(store), leave, useSyncExternalStore(hearOver, viewportNow, () => 0))
}
