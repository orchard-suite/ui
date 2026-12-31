/** The acts a page may offer Sprout: go to a spot, mark a passage, open a panel, set a filter, open another page of the same app. */
export declare const PAGE_ACTS: readonly ['go', 'mark', 'panel', 'filter', 'open'];
export type PageActKind = (typeof PAGE_ACTS)[number];
/** The most a page may say, so one message never carries a page's whole body. */
export declare const PAGE_LIMITS: {
    readonly things: 12;
    readonly acts: 5;
    readonly targets: 24;
    readonly selected: 1000;
    readonly words: 200;
    readonly kind: 40;
};
/** A thing on the page: what it is, its name, and its address when it has one. */
export interface PageThing {
    readonly kind: string;
    readonly title: string;
    readonly address?: string | undefined;
}
/** An act the page offers, what it does in words, and where it can go. */
export interface PageAct {
    readonly act: PageActKind;
    readonly says: string;
    readonly targets?: readonly string[] | undefined;
}
/** The page a person is on, as Sprout reads it. */
export interface PageRef {
    readonly href: string;
    readonly title: string;
    readonly things?: readonly PageThing[] | undefined;
    /** The words the person has selected on the page. */
    readonly selected?: string | undefined;
    readonly acts?: readonly PageAct[] | undefined;
}
/** A page's declaration: its things and its acts, each filter's words and where it goes, which addresses `open` may take the person to, in words, and the app's own pages by their address, which any page may open. */
export interface PageDecl {
    readonly things: readonly PageThing[];
    readonly acts: readonly PageActKind[];
    readonly filters?: Readonly<Record<string, string>>;
    readonly opens?: string;
    readonly places?: readonly string[];
}
export type Look = 'light' | 'dark';
/** What Sprout is doing, as its face shows it. */
export type FaceState = 'resting' | 'opened' | 'turned' | 'working' | 'done' | 'failed';
/** What the member tells the panel. */
export type MemberMessage = 
/** Said each time the frame loads, and first: who the member is, and how things stand. */
{
    readonly kind: 'hello';
    readonly app: string;
    readonly look: Look;
    readonly width: number;
    readonly page: PageRef | null;
    readonly shown: boolean;
} | {
    readonly kind: 'page';
    readonly page: PageRef | null;
} | {
    readonly kind: 'look';
    readonly look: Look;
}
/** How wide the person's window is. The frame is a narrow strip of it, and cannot tell a desk's window from a phone's. */
 | {
    readonly kind: 'width';
    readonly width: number;
} | {
    readonly kind: 'shown';
    readonly shown: boolean;
}
/** Opens the person's chat on a thing, or puts words in the message box. Nothing is ever sent for the person. */
 | {
    readonly kind: 'ask';
    readonly about?: string | undefined;
    readonly words?: string | undefined;
}
/** The person asked for the full screen. */
 | {
    readonly kind: 'full';
};
/** What the panel tells the member. */
export type PanelMessage = {
    readonly kind: 'ready';
} | {
    readonly kind: 'act';
    readonly act: PageActKind;
    readonly target: string;
}
/** The person followed a link to a page of the member's. */
 | {
    readonly kind: 'go';
    readonly href: string;
} | {
    readonly kind: 'close';
}
/** The tab goes to this page of the panel's own app. */
 | {
    readonly kind: 'full';
    readonly href: string;
} | {
    readonly kind: 'state';
    readonly face: FaceState;
    readonly news: boolean;
}
/** The selected words went with a message. */
 | {
    readonly kind: 'took';
};
/** A message as it goes over the wire. */
export declare const wrap: (m: MemberMessage | PanelMessage) => Readonly<Record<string, unknown>>;
export declare const isPageRef: (v: unknown) => v is PageRef;
/** A member's message, or nothing for anything else, one of a kind this release does not know among them. */
export declare const readMember: (data: unknown) => MemberMessage | undefined;
/** The panel's message, or nothing for anything else. */
export declare const readPanel: (data: unknown) => PanelMessage | undefined;
