import { type PageDecl, type PageRef } from './contract.js';
/** The highlight a marked passage is drawn with. */
export declare const MARK_HIGHLIGHT = "sprout-mark";
/** The page's own body, apart from the member's frame and the chat. */
export declare const pageRoot: () => HTMLElement | null;
/** The page as Sprout reads it: where it is, its things, the words selected, and the acts open on it. */
export declare function pageRefOf(href: string, title: string, decl: PageDecl, selected: string, root?: ParentNode | null): PageRef;
/** The range of the first place the words stand in the page's text, across the elements they span. */
export declare function findPassage(root: Node, passage: string): Range | null;
/** Lights the words in the range and brings them into view; the page's next move takes the light away. */
export declare function lightRange(range: Range): void;
/** An address of this same app, or nothing: Sprout never takes the person anywhere else. */
export declare function ownAddress(href: string): string | undefined;
/** Runs one act Sprout called, when the page offers it; says whether it did. */
export declare function runAct(input: unknown, decl: PageDecl, go: (href: string) => void, root?: HTMLElement | null): boolean;
/**
 * Keeps the words the person selects on the page while the chat is open;
 * returns the way to stop. A chat drawn in the same page takes the browser's
 * one selection when it is clicked, so there the words are kept (`keep`)
 * until others are selected; a chat in a frame leaves them lit, so there they
 * go when the person clears them. `heard` runs when what is kept changes.
 */
export declare function watchSelection({ keep, heard }: {
    readonly keep: boolean;
    readonly heard?: () => void;
}): () => void;
/** The words selected on the page that have gone with no message yet. */
export declare function selection(): string;
/** The words last selected on the page, which go with the next message and only that one. */
export declare function takeSelection(): string;
/** The page moved on: its selection and the passage Sprout marked go with it. */
export declare function leavePage(): void;
