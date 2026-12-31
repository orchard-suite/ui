import type { FaceState, MemberMessage } from './contract.js';
/** The panel's narrowest and first width; a narrower panel is a closed one. */
export declare const PANEL_MIN_WIDTH = 400;
/** At this window width and below, the panel lays over the page and takes no room from it. */
export declare const PANEL_OVER_AT = 1099;
export interface SproutState {
    readonly open: boolean;
    /** The frame is there: the panel was opened, or is about to be. */
    readonly drawn: boolean;
    /** The width the person chose, as wide as the window lets it be. */
    readonly width: number;
    readonly face: FaceState;
    /** The person's chief of staff has news they have not read. */
    readonly news: boolean;
}
/**
 * Whether Sprout's panel is open, how wide it is, and what waits to be said to
 * it. A member keeps one for the whole app, so the panel stays as it was
 * while the person moves between pages; the tab remembers it across a
 * reload, and the browser its width.
 */
export declare class SproutStore {
    private readonly tab;
    private readonly browser;
    private state;
    private readonly heard;
    /** Said before the panel answered: it is said once it does. */
    private waiting;
    private send;
    constructor(tab?: Storage | undefined, browser?: Storage | undefined);
    get: () => SproutState;
    subscribe: (fn: () => void) => (() => void);
    private set;
    open(): void;
    close(): void;
    toggle(): void;
    /** The person is about to open it, such as when the pointer comes to its button: the frame loads now, out of sight. */
    warm(): void;
    /** Opens the panel on the person's chat about a thing, or with words in the message box. Nothing is sent for them. */
    ask(ask: {
        readonly about?: string;
        readonly words?: string;
    }): void;
    /** Goes to Sprout's own page, on the conversation the panel shows. */
    full(): void;
    widen(width: number): void;
    /** What the panel says of itself, or what the member read of it before the frame was there. */
    tell(said: Partial<Pick<SproutState, 'face' | 'news'>>): void;
    private say;
    /** The panel answered: what waited is said to it now, and the rest as it comes. Nothing means the panel is gone. */
    reach(send: ((m: MemberMessage) => void) | undefined): void;
}
export declare function useSprout(store: SproutStore): SproutState;
/** The widest the panel gets in this window: what is left past the member's own room. */
export declare const widest: (leave: number, viewport?: number) => number;
/** The room as it stands now, for what a page places by hand, such as a menu that must stay clear of the panel. */
export declare const sproutRoom: (store: SproutStore, leave: number) => number;
/**
 * The room the open panel takes from the page, in pixels: none while it is
 * shut, or while it lays over the page. `leave` is what the member keeps for
 * itself: its side bar, and its page at its narrowest.
 */
export declare function useSproutRoom(store: SproutStore, leave: number): number;
