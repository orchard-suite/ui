import { type MemberMessage, type PanelMessage } from './contract.js';
export declare class PanelEnd {
    /** The addresses of the members the panel may stand beside. */
    private readonly allowed;
    private readonly win;
    private member;
    constructor(
    /** The addresses of the members the panel may stand beside. */
    allowed: readonly string[], win?: Window);
    /** The member's address, once it has said hello. */
    get origin(): string | undefined;
    /** Hears the member's messages; returns the way to stop. The first is always its hello. */
    hear(heard: (m: MemberMessage) => void): () => void;
    tell(m: PanelMessage): void;
}
