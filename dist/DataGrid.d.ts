import { type HTMLAttributes, type ReactNode, type Ref, type UIEvent } from 'react';
/** A column as the grid lays it out. */
export interface GridColumn {
    id: string;
    width: number;
    /** Its values sit at the right, as numbers do. */
    end?: boolean;
    /** It stays put at the left while the rest scroll, after the pinned columns before it. */
    pinned?: boolean;
}
/** One line the grid draws: a group's heading, a row, a row not read yet, or a row opened to show more. */
export type GridLine<R, G> = {
    kind: 'group';
    key: string;
    depth: number;
    folded: boolean;
    group: G;
} | {
    kind: 'row';
    key: string;
    depth: number;
    row: R;
    open?: boolean;
} | {
    kind: 'pending';
    key: string;
    depth: number;
} | {
    kind: 'detail';
    key: string;
    depth: number;
    row: R;
};
/** A column outside the caller's columns, pinned at one side: what it holds in the header, on each line, and in each foot. */
export interface GridSide<R, G> {
    width: number;
    head?: ReactNode;
    cell: (line: Extract<GridLine<R, G>, {
        kind: 'row' | 'group';
    }>) => ReactNode;
}
/** A row at the foot: totals, or the spread of each column's values. */
export interface GridFoot {
    label: string;
    /** What sits under the lead column. */
    lead?: ReactNode;
    cell: (column: GridColumn, index: number) => ReactNode;
}
export interface DataGridProps<R, G> {
    /** What the grid is called to a screen reader. */
    label: string;
    columns: readonly GridColumn[];
    lines: readonly GridLine<R, G>[];
    /** What a column's header holds. The grid adds the edge its width is dragged by. */
    head: (column: GridColumn, index: number) => ReactNode;
    /** What a row's cell holds. */
    cell: (row: R, column: GridColumn, index: number) => ReactNode;
    /** What a group's heading holds under each column. */
    group?: (group: G, line: Extract<GridLine<R, G>, {
        kind: 'group';
    }>, column: GridColumn, index: number) => ReactNode;
    /** What an opened row shows, in the room the grid has. */
    detail?: (row: R, room: number) => ReactNode;
    lead?: GridSide<R, G>;
    trail?: GridSide<R, G>;
    feet?: readonly GridFoot[];
    /** Rows open and groups fold: a tree of rows, not a flat grid. */
    tree?: boolean;
    /** How each column is sorted, for the header to say. */
    sort?: (column: GridColumn) => 'ascending' | 'descending' | undefined;
    selected?: (row: R) => boolean;
    /** A row drawn quieter, such as a hidden one. */
    quiet?: (row: R) => boolean;
    /** Whether a press on a cell does something, so it looks pressable. */
    pressable?: (row: R, column: GridColumn, index: number) => boolean;
    cellTitle?: (row: R, column: GridColumn, index: number) => string | undefined;
    /** A cell pressed, by the pointer or Enter. A press on a link or a button inside it is that link's or button's. */
    onPress?: (row: R, column: GridColumn, index: number, anchor: HTMLElement) => void;
    /** Space on a row. Left out, Space presses what the lead holds. */
    onSpace?: (row: R) => void;
    onFold?: (line: Extract<GridLine<R, G>, {
        kind: 'group';
    }>) => void;
    /** A column's edge dragged: while it moves, then once more when it is let go. A double click asks for its fitted width, as 0. */
    onResize?: (column: GridColumn, width: number, done: boolean) => void;
    /** The first and last lines drawn, so a caller reads the rows they need. */
    onDrawn?: (first: number, last: number) => void;
    /** How wide the grid is, as it changes. */
    onRoom?: (width: number) => void;
    /** More for a column's header, such as what a drag to move it needs. */
    headProps?: (column: GridColumn, index: number) => HTMLAttributes<HTMLDivElement>;
    rowHeight?: number;
    groupHeight?: number;
    detailHeight?: number;
    scrollRef?: Ref<HTMLDivElement>;
    onScroll?: (event: UIEvent<HTMLDivElement>) => void;
    /** A new value scrolls back to the top: a different question was asked. */
    resetKey?: string;
    /** What shows when there are no lines. */
    empty?: ReactNode;
    className?: string;
}
export declare function DataGrid<R, G>(props: DataGridProps<R, G>): import("react").JSX.Element;
