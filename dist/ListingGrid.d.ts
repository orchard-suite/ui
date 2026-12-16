import { type HTMLAttributes, type MouseEvent, type ReactNode, type Ref, type UIEvent } from 'react';
import { type ListingColumn, type RefHref } from './cells.js';
import { type GridLine, type GridSide } from './DataGrid.js';
import type { ColumnDistribution, ListingBlueprint, ListingEntity, ListingGroup } from './types.js';
/** The lines of a listing, by position among all that matched: each group's heading, then a place for each of its rows unless it is folded. */
export type ListingLine = GridLine<number, ListingGroup>;
/** The columns a listing of a blueprint shows: its status and title, then its fields and relations, or only those `only` names, then its key, state, and when it changed. */
export declare function listingColumns(bp: ListingBlueprint, only?: readonly string[]): ListingColumn[];
/** What a listing is sorted by when a column is: the `sort` a hub's listing takes. */
export declare function sortKeyOf(column: Pick<ListingColumn, 'id'>): string;
/** The lines of the whole listing, top to bottom. A folded group keeps its heading and none of its rows. */
export declare function listingLines(total: number, groups: readonly ListingGroup[] | null | undefined, folded: ReadonlySet<string>): ListingLine[];
export interface ListingGridProps<E extends ListingEntity> {
    label: string;
    columns: readonly ListingColumn[];
    /** How many matched, whatever has been read of them. */
    total: number;
    /** The row at a position among all that matched; undefined while it is read. */
    at: (index: number) => E | undefined;
    /** The groups among all that matched, when the listing is grouped. */
    groups?: readonly ListingGroup[] | null;
    /** How every row that matched shares out each column's values, by column id: the bars at the foot. */
    distribution?: Record<string, ColumnDistribution>;
    /** The listing's order, as its `sort` (`-` before it for high to low). */
    sort?: string;
    /** A header menu sorted it. With `onGroup`, the menu the grid opens on a header; left out with it, headers open nothing unless `onHeader` does. */
    onSort?: (sort: string) => void;
    /** The column the listing is grouped by, and a header menu grouping by another, or by none. */
    groupBy?: string | null;
    onGroup?: (column: string | null) => void;
    /** The caller's own menu for a header, in place of the grid's. */
    onHeader?: (column: ListingColumn, anchor: HTMLElement) => void;
    /** A header drawn by the caller; `fallback` draws it as the grid would. */
    renderHead?: (column: ListingColumn, fallback: () => ReactNode) => ReactNode;
    headProps?: (column: ListingColumn) => HTMLAttributes<HTMLDivElement>;
    /** A column's edge dragged to a new width, once it is let go. */
    onResize?: (column: string, width: number) => void;
    /** A share of a column picked from the bar under it: keep its rows, or, `not`, leave them out. */
    onPick?: (column: ListingColumn, value: string | null, not: boolean) => void;
    /** Where an entity's page is, for its title and every chip that points at one. */
    href?: RefHref;
    /** A title followed, with the click's event to take over the navigation. */
    onOpen?: (entity: E, event: MouseEvent<HTMLAnchorElement>) => void;
    /** A cell drawn by the caller; `fallback` draws it as the grid would. */
    renderCell?: (entity: E, column: ListingColumn, fallback: () => ReactNode) => ReactNode;
    onPress?: (entity: E, column: ListingColumn, anchor: HTMLElement) => void;
    pressable?: (entity: E, column: ListingColumn) => boolean;
    cellTitle?: (entity: E, column: ListingColumn) => string | undefined;
    /** A column at the left, such as a box to tick, and one at the right, such as a row's actions. Their cells get the line; a row's is its position. */
    lead?: GridSide<number, ListingGroup>;
    trail?: GridSide<number, ListingGroup>;
    selected?: (entity: E) => boolean;
    onSpace?: (entity: E) => void;
    /** The groups folded, and a group folded or opened, when the caller keeps them. */
    folded?: ReadonlySet<string>;
    onFold?: (key: string) => void;
    /** The first and last positions drawn, so the caller reads the blocks they sit in. */
    onDrawn?: (from: number, to: number) => void;
    rowHeight?: number;
    scrollRef?: Ref<HTMLDivElement>;
    onScroll?: (event: UIEvent<HTMLDivElement>) => void;
    resetKey?: string;
    empty?: ReactNode;
    className?: string;
}
export declare function ListingGrid<E extends ListingEntity>(props: ListingGridProps<E>): import("react").JSX.Element;
