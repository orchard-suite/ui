import { type Look, type PageDecl } from './contract.js';
import { type SproutStore } from './store.js';
/** The page beside the panel: where it is, its title, and what it declares to Sprout. */
export interface SproutPage {
    readonly href: string;
    readonly title: string;
    readonly decl: PageDecl;
}
export interface SproutPanelProps {
    readonly store: SproutStore;
    /** The address of Sprout's page, on the hub that serves it. */
    readonly src: string;
    /** The member's name, as a person says it. */
    readonly app: string;
    readonly look: Look;
    /** None on a page Sprout may not be told about. */
    readonly page: SproutPage | undefined;
    /** Moves the member to an address of its own. */
    readonly go: (href: string) => void;
    /** What the member keeps for itself on a wide screen: its side bar, and its page at its narrowest. */
    readonly leave?: number;
}
/**
 * Sprout beside a member's page. The chat is Vantage's own page in a frame,
 * so it is the same chat a person has there. This draws the panel around it:
 * a column at the right, over the page on a narrow window, and a sheet on a
 * phone. It tells the chat what page is beside it, and runs what Sprout asks
 * of that page. The frame stays once it is drawn, open or not, so an answer
 * goes on while the panel is shut.
 */
export declare function SproutPanel({ store, src, app, look, page, go, leave }: SproutPanelProps): import("react").JSX.Element | null;
