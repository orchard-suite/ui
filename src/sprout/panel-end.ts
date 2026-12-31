// The panel's end of the line to the member it stands beside. It answers no
// one but the page that frames it, and that page only while its address is
// one the hub names, so a page nobody named learns nothing, not even that
// the panel is there.

import { readMember, wrap, type MemberMessage, type PanelMessage } from './contract.js'

export class PanelEnd {
  private member: string | undefined
  constructor(
    /** The addresses of the members the panel may stand beside. */
    private readonly allowed: readonly string[],
    private readonly win: Window = window,
  ) {}

  /** The member's address, once it has said hello. */
  get origin(): string | undefined {
    return this.member
  }

  /** Hears the member's messages; returns the way to stop. The first is always its hello. */
  hear(heard: (m: MemberMessage) => void): () => void {
    const on = (e: MessageEvent): void => {
      if (this.win.parent === this.win || e.source !== this.win.parent || !this.allowed.includes(e.origin)) return
      const m = readMember(e.data)
      if (!m) return
      if (m.kind === 'hello') {
        this.member = e.origin
        this.tell({ kind: 'ready' })
      } else if (e.origin !== this.member) return
      heard(m)
    }
    this.win.addEventListener('message', on)
    return () => this.win.removeEventListener('message', on)
  }

  tell(m: PanelMessage): void {
    if (this.member !== undefined) this.win.parent.postMessage(wrap(m), this.member)
  }
}
