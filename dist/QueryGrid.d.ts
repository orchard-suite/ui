import { type MouseEvent, type ReactNode } from 'react';
import { type GridLine } from './DataGrid.js';
import { type QueryAnswer, type QueryAnswerGroup, type QueryColumn, type QueryRow, type QueryView } from './types.js';
export interface QueryGridProps {
    /** The answer, as `POST /v1/query?shaped=true` returns it: its innermost groups name their rows. */
    answer: QueryAnswer;
    /** The view the answer was shaped by: its order, groups, totals, and widths. */
    view?: QueryView;
    /** A menu changed the view. Left out, the grid is read only: no menus, no width to drag. */
    onView?: (view: QueryView | undefined) => void;
    /** What the grid is called to a screen reader. */
    label?: string;
    /** The colour of each source's rows, as CSS, by source (`answer.counts`' keys): an edge on each row, and a square in the header of each column it fills. */
    hues?: Readonly<Record<string, string>>;
    /** What each source fills a column with, in words, when the answer reads several. */
    fromWords?: (column: QueryColumn) => string | undefined;
    /** Where a row's page is; its title links there. Left out, or undefined for a row, its title is text. */
    rowHref?: (row: QueryRow) => string | undefined;
    /** A row's title followed, by a click or by Enter, with the click's event to take over the navigation. Left out, the link goes to `rowHref`. */
    onOpenRow?: (row: QueryRow, event: MouseEvent<HTMLAnchorElement>) => void;
    /** What a row shows opened in place. Left out, rows do not open. */
    renderDetail?: (row: QueryRow, room: number) => ReactNode;
    /** A cell drawn by the caller; `fallback` draws it as the grid would. */
    renderCell?: (value: unknown, row: QueryRow, column: QueryColumn, fallback: () => ReactNode) => ReactNode;
    /** Opens the caller's own way to narrow by a column's values. */
    onNarrow?: (column: string) => void;
    /** Column changes, when the reader may change the query. */
    onRemove?: (column: string) => void;
    onMove?: (column: string, by: -1 | 1) => void;
    onEditColumn?: (column: string) => void;
    /** A class on the grid's frame, for its size where it stands. */
    className?: string;
}
type Line = GridLine<QueryRow, QueryAnswerGroup>;
export declare const rowId: (row: Pick<QueryRow, 'blueprint' | 'key'>) => string;
/** The lines an answer draws, top to bottom: each group's heading, then what it holds unless it is folded, and an opened row followed by its detail. */
export declare function queryLines(answer: Pick<QueryAnswer, 'rows' | 'groups'>, folded: ReadonlySet<string>, open: ReadonlySet<string>): Line[];
export declare function QueryGrid({ answer, view, onView, label, hues, fromWords, rowHref, onOpenRow, renderDetail, renderCell, onNarrow, onRemove, onMove, onEditColumn, className }: QueryGridProps): import("react").JSX.Element;
/** One value as the grid writes it: a status with its lamp, a time in the reader's own, a number with its separators, a list joined, and long words held to a few lines (the cell's menu and its row say the rest). */
export declare function Cell({ value, column }: {
    value: unknown;
    column: QueryColumn;
}): import("react").JSX.Element | null;
export {};
