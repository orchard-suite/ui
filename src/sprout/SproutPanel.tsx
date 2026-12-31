import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { readPanel, wrap, type Look, type MemberMessage, type PageDecl, type PageRef } from './contract.js'
import { SproutFace } from './face.js'
import { leavePage, ownAddress, pageRefOf, pageRoot, runAct, selection, takeSelection, watchSelection } from './page.js'
import { PANEL_MIN_WIDTH, useSprout, useSproutRoom, widest, type SproutStore } from './store.js'

/** How long the panel has to answer after it opens, and after its page has loaded, before the person is told it did not. */
const ANSWERS_MS = 12_000
const ANSWERS_LOADED_MS = 5_000
/** The page is read again once it has been still this long. */
const STILL_MS = 400

/** The page beside the panel: where it is, its title, and what it declares to Sprout. */
export interface SproutPage {
  readonly href: string
  readonly title: string
  readonly decl: PageDecl
}

export interface SproutPanelProps {
  readonly store: SproutStore
  /** The address of Sprout's page, on the hub that serves it. */
  readonly src: string
  /** The member's name, as a person says it. */
  readonly app: string
  readonly look: Look
  /** None on a page Sprout may not be told about. */
  readonly page: SproutPage | undefined
  /** Moves the member to an address of its own. */
  readonly go: (href: string) => void
  /** What the member keeps for itself on a wide screen: its side bar, and its page at its narrowest. */
  readonly leave?: number
}

/**
 * Sprout beside a member's page. The chat is Vantage's own page in a frame,
 * so it is the same chat a person has there. This draws the panel around it:
 * a column at the right, over the page on a narrow window, and a sheet on a
 * phone. It tells the chat what page is beside it, and runs what Sprout asks
 * of that page. The frame stays once it is drawn, open or not, so an answer
 * goes on while the panel is shut.
 */
export function SproutPanel({ store, src, app, look, page, go, leave = 616 }: SproutPanelProps) {
  const { open, drawn } = useSprout(store)
  const width = useSproutRoom(store, leave)
  const [line, setLine] = useState<'waiting' | 'up' | 'down'>('waiting')
  /** Each try is a new frame. */
  const [tries, setTries] = useState(0)
  const frame = useRef<HTMLIFrameElement>(null)
  const aside = useRef<HTMLElement>(null)
  const opener = useRef<Element | null>(null)
  const hub = new URL(src, location.href).origin
  const now = useRef({ page, go, look, open, app })
  now.current = { page, go, look, open, app }

  const say = useCallback((m: MemberMessage) => frame.current?.contentWindow?.postMessage(wrap(m), hub), [hub])

  /** The page as it was last told, so a page that did not change is not told again. */
  const told = useRef('')
  const read = useCallback((): PageRef | null => {
    const p = now.current.page
    return p ? pageRefOf(p.href, p.title, p.decl, selection()) : null
  }, [])
  const tellPage = useCallback(() => {
    const ref = read()
    const as = JSON.stringify(ref)
    if (as === told.current) return
    told.current = as
    say({ kind: 'page', page: ref })
  }, [read, say])

  const hello = (): void => {
    const ref = read()
    told.current = JSON.stringify(ref)
    say({ kind: 'hello', app, look, width: innerWidth, page: ref, shown: open })
  }

  useEffect(() => {
    const on = (e: MessageEvent): void => {
      if (!frame.current || e.source !== frame.current.contentWindow || e.origin !== hub) return
      const m = readPanel(e.data)
      const { page, go } = now.current
      switch (m?.kind) {
        case 'ready':
          setLine('up')
          store.reach(say)
          return
        case 'act':
          if (page) runAct(m, page.decl, go)
          return
        case 'go': {
          const to = ownAddress(m.href)
          if (to) go(to)
          return
        }
        case 'close':
          return store.close()
        case 'full':
          if (new URL(m.href, hub).origin === hub) location.assign(new URL(m.href, hub).href)
          return
        case 'state':
          return store.tell({ face: m.face, news: m.news })
        case 'took':
          takeSelection()
          return tellPage()
      }
    }
    addEventListener('message', on)
    return () => {
      removeEventListener('message', on)
      store.reach(undefined)
    }
  }, [hub, store, say, tellPage])

  // A panel that never answers says so, and one that answers late is still let in.
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    if (!open || line !== 'waiting') return
    const t = setTimeout(() => setLine('down'), loaded ? ANSWERS_LOADED_MS : ANSWERS_MS)
    return () => clearTimeout(t)
  }, [open, line, loaded])
  const again = (): void => {
    store.reach(undefined)
    setLoaded(false)
    setLine('waiting')
    setTries((n) => n + 1)
  }

  const up = line === 'up'
  useEffect(() => {
    if (up) say({ kind: 'look', look })
  }, [up, look, say])
  useEffect(() => {
    if (!up) return
    const tell = (): void => say({ kind: 'width', width: innerWidth })
    tell()
    addEventListener('resize', tell)
    return () => removeEventListener('resize', tell)
  }, [up, say])
  useEffect(() => {
    if (up) say({ kind: 'shown', shown: open })
  }, [up, open, say])

  // While the panel is open it knows the page as it stands: where the person goes, what they select, and what the page draws as it fills.
  const href = page?.href
  useEffect(() => leavePage, [href])
  useEffect(() => {
    if (!up || !open) return
    tellPage()
    let still: ReturnType<typeof setTimeout> | undefined
    const later = (): void => {
      clearTimeout(still)
      still = setTimeout(tellPage, STILL_MS)
    }
    const stop = watchSelection({ keep: false, heard: later })
    const root = pageRoot()
    const drawn = new MutationObserver(later)
    if (root) drawn.observe(root, { childList: true, subtree: true, characterData: true })
    return () => {
      clearTimeout(still)
      stop()
      drawn.disconnect()
    }
  }, [up, open, href, page?.title, tellPage])

  // Opening moves the person's keys into the chat; closing gives them back where they were. A panel that was open when the page loaded takes no keys.
  const stood = useRef(open)
  useEffect(() => {
    if (open) {
      if (stood.current) return
      if (!opener.current) opener.current = document.activeElement
      if (up) frame.current?.focus()
    } else {
      stood.current = false
      if (opener.current instanceof HTMLElement && opener.current.isConnected && (document.activeElement === frame.current || document.activeElement === document.body)) opener.current.focus({ preventScroll: true })
      opener.current = null
    }
  }, [open, up])

  const [dragging, setDragging] = useState<{ readonly x: number; readonly from: number } | null>(null)
  const drag = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      setDragging({ x: e.clientX, from: width })
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (dragging) store.widen(Math.round(Math.max(PANEL_MIN_WIDTH, Math.min(widest(leave), dragging.from + dragging.x - e.clientX))))
    },
    onPointerUp: () => setDragging(null),
    onPointerCancel: () => setDragging(null),
  }

  if (!drawn) return null
  return (
    <>
      {open ? <div className="osp-dim" aria-hidden onClick={() => store.close()} /> : null}
      <aside
        ref={aside}
        className="osp"
        aria-label="Sprout"
        hidden={!open}
        data-line={line}
        data-dragging={dragging ? '' : undefined}
        style={width ? ({ '--osp-w': `${width}px` } as CSSProperties) : undefined}
        onKeyDown={(e: KeyboardEvent) => {
          if (e.key !== 'Escape' || e.defaultPrevented) return
          e.preventDefault()
          store.close()
        }}
      >
        <div role="separator" aria-orientation="vertical" aria-label="Resize Sprout" aria-valuenow={width} aria-valuemin={PANEL_MIN_WIDTH} className="osp-grip" {...drag} />
        <iframe
          key={tries}
          ref={frame}
          title="Sprout"
          src={src}
          allow="clipboard-read; clipboard-write; microphone; fullscreen"
          onLoad={() => {
            setLoaded(true)
            hello()
          }}
        />
        {up ? null : (
          <div className="osp-out" role={line === 'down' ? 'alert' : undefined}>
            <SproutFace state={line === 'down' ? 'failed' : 'resting'} size={40} />
            {line === 'down' ? (
              <>
                <h2>Sprout did not answer</h2>
                <p>Sprout lives in Vantage, and Vantage may be down. {app} works without it.</p>
                <span>
                  <button type="button" onClick={again}>
                    Try again
                  </button>
                  <button type="button" onClick={() => store.close()}>
                    Close
                  </button>
                </span>
              </>
            ) : null}
          </div>
        )}
      </aside>
    </>
  )
}
