// What a member and Sprout's panel say to each other. Sprout's chat is a page
// of Vantage's, drawn in a frame beside the member's page. The two pages
// share nothing, so each fact and each ask is one message, checked on both
// ends: who sent it, and its shape. The page's own shape is Vantage's, copied
// and kept assignable both ways.

/** The acts a page may offer Sprout: go to a spot, mark a passage, open a panel, set a filter, open another page of the same app. */
export const PAGE_ACTS = ['go', 'mark', 'panel', 'filter', 'open'] as const
export type PageActKind = (typeof PAGE_ACTS)[number]

/** The most a page may say, so one message never carries a page's whole body. */
export const PAGE_LIMITS = { things: 12, acts: 5, targets: 24, selected: 1000, words: 200, kind: 40 } as const

/** A thing on the page: what it is, its name, and its address when it has one. */
export interface PageThing {
  readonly kind: string
  readonly title: string
  readonly address?: string | undefined
}

/** An act the page offers, what it does in words, and where it can go. */
export interface PageAct {
  readonly act: PageActKind
  readonly says: string
  readonly targets?: readonly string[] | undefined
}

/** The page a person is on, as Sprout reads it. */
export interface PageRef {
  readonly href: string
  readonly title: string
  readonly things?: readonly PageThing[] | undefined
  /** The words the person has selected on the page. */
  readonly selected?: string | undefined
  readonly acts?: readonly PageAct[] | undefined
}

/** A page's declaration: its things and its acts, each filter's words and where it goes, which addresses `open` may take the person to, in words, and the app's own pages by their address, which any page may open. */
export interface PageDecl {
  readonly things: readonly PageThing[]
  readonly acts: readonly PageActKind[]
  readonly filters?: Readonly<Record<string, string>>
  readonly opens?: string
  readonly places?: readonly string[]
}

export type Look = 'light' | 'dark'

/** What Sprout is doing, as its face shows it. */
export type FaceState = 'resting' | 'opened' | 'turned' | 'working' | 'done' | 'failed'
const FACES: readonly unknown[] = ['resting', 'opened', 'turned', 'working', 'done', 'failed'] satisfies FaceState[]

/** What the member tells the panel. */
export type MemberMessage =
  /** Said each time the frame loads, and first: who the member is, and how things stand. */
  | { readonly kind: 'hello'; readonly app: string; readonly look: Look; readonly width: number; readonly page: PageRef | null; readonly shown: boolean }
  | { readonly kind: 'page'; readonly page: PageRef | null }
  | { readonly kind: 'look'; readonly look: Look }
  /** How wide the person's window is. The frame is a narrow strip of it, and cannot tell a desk's window from a phone's. */
  | { readonly kind: 'width'; readonly width: number }
  | { readonly kind: 'shown'; readonly shown: boolean }
  /** Opens the person's chat on a thing, or puts words in the message box. Nothing is ever sent for the person. */
  | { readonly kind: 'ask'; readonly about?: string | undefined; readonly words?: string | undefined }
  /** The person asked for the full screen. */
  | { readonly kind: 'full' }

/** What the panel tells the member. */
export type PanelMessage =
  | { readonly kind: 'ready' }
  | { readonly kind: 'act'; readonly act: PageActKind; readonly target: string }
  /** The person followed a link to a page of the member's. */
  | { readonly kind: 'go'; readonly href: string }
  | { readonly kind: 'close' }
  /** The tab goes to this page of the panel's own app. */
  | { readonly kind: 'full'; readonly href: string }
  | { readonly kind: 'state'; readonly face: FaceState; readonly news: boolean }
  /** The selected words went with a message. */
  | { readonly kind: 'took' }

/** What marks a message as one of these, and the form it is in. */
const MARK = 'sprout'
const FORM = 1

/** A message as it goes over the wire. */
export const wrap = (m: MemberMessage | PanelMessage): Readonly<Record<string, unknown>> => ({ [MARK]: FORM, ...m })

type Fields = Readonly<Record<string, unknown>>
const isObject = (v: unknown): v is Fields => typeof v === 'object' && v !== null && !Array.isArray(v)
const text = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max
const maybeText = (v: unknown, max: number): boolean => v === undefined || text(v, max)
const listOf = (v: unknown, max: number, each: (x: unknown) => boolean): boolean => v === undefined || (Array.isArray(v) && v.length <= max && v.every(each))

const HREF = 2000
const TITLE = 300
const WORDS = 4000

const isThing = (v: unknown): boolean => isObject(v) && text(v.kind, PAGE_LIMITS.kind) && text(v.title, PAGE_LIMITS.words) && maybeText(v.address, PAGE_LIMITS.words)
const isAct = (v: unknown): boolean => isObject(v) && (PAGE_ACTS as readonly unknown[]).includes(v.act) && text(v.says, PAGE_LIMITS.words) && listOf(v.targets, PAGE_LIMITS.targets, (t) => text(t, PAGE_LIMITS.words))

export const isPageRef = (v: unknown): v is PageRef =>
  isObject(v) && text(v.href, HREF) && text(v.title, TITLE) && listOf(v.things, PAGE_LIMITS.things, isThing) && maybeText(v.selected, PAGE_LIMITS.selected) && listOf(v.acts, PAGE_LIMITS.acts, isAct)

const isLook = (v: unknown): boolean => v === 'light' || v === 'dark'
const isWidth = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v) && v > 0
const isPage = (v: unknown): boolean => v === null || isPageRef(v)

const MEMBER: { readonly [K in MemberMessage['kind']]: (m: Fields) => boolean } = {
  hello: (m) => text(m.app, 40) && isLook(m.look) && isWidth(m.width) && isPage(m.page) && typeof m.shown === 'boolean',
  page: (m) => isPage(m.page),
  look: (m) => isLook(m.look),
  width: (m) => isWidth(m.width),
  shown: (m) => typeof m.shown === 'boolean',
  ask: (m) => maybeText(m.about, 600) && maybeText(m.words, WORDS),
  full: () => true,
}

const PANEL: { readonly [K in PanelMessage['kind']]: (m: Fields) => boolean } = {
  ready: () => true,
  act: (m) => (PAGE_ACTS as readonly unknown[]).includes(m.act) && text(m.target, HREF),
  go: (m) => text(m.href, HREF),
  close: () => true,
  full: (m) => text(m.href, HREF),
  state: (m) => FACES.includes(m.face) && typeof m.news === 'boolean',
  took: () => true,
}

function read<M extends { readonly kind: string }>(data: unknown, of: { readonly [K in M['kind']]: (m: Fields) => boolean }): M | undefined {
  if (!isObject(data) || data[MARK] !== FORM || typeof data.kind !== 'string' || !Object.hasOwn(of, data.kind)) return undefined
  return of[data.kind as M['kind']](data) ? (data as unknown as M) : undefined
}

/** A member's message, or nothing for anything else, one of a kind this release does not know among them. */
export const readMember = (data: unknown): MemberMessage | undefined => read<MemberMessage>(data, MEMBER)
/** The panel's message, or nothing for anything else. */
export const readPanel = (data: unknown): PanelMessage | undefined => read<PanelMessage>(data, PANEL)
