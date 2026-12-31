// The panel's end of the line to the member it stands beside. It answers no
// one but the page that frames it, and that page only while its address is
// one the hub names, so a page nobody named learns nothing, not even that
// the panel is there.
import { readMember, wrap } from './contract.js';
export class PanelEnd {
    allowed;
    win;
    member;
    constructor(
    /** The addresses of the members the panel may stand beside. */
    allowed, win = window) {
        this.allowed = allowed;
        this.win = win;
    }
    /** The member's address, once it has said hello. */
    get origin() {
        return this.member;
    }
    /** Hears the member's messages; returns the way to stop. The first is always its hello. */
    hear(heard) {
        const on = (e) => {
            if (this.win.parent === this.win || e.source !== this.win.parent || !this.allowed.includes(e.origin))
                return;
            const m = readMember(e.data);
            if (!m)
                return;
            if (m.kind === 'hello') {
                this.member = e.origin;
                this.tell({ kind: 'ready' });
            }
            else if (e.origin !== this.member)
                return;
            heard(m);
        };
        this.win.addEventListener('message', on);
        return () => this.win.removeEventListener('message', on);
    }
    tell(m) {
        if (this.member !== undefined)
            this.win.parent.postMessage(wrap(m), this.member);
    }
}
