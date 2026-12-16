import { type ColumnKind, type GridClause, type QueryColumn, type QueryRow, type QueryTotal, type QueryView } from './types.js';
/** What a total is called. */
export declare const TOTAL_WORDS: Readonly<Record<QueryTotal, string>>;
/** The ways a column of this kind adds up. */
export declare function totalsFor(kind: ColumnKind): QueryTotal[];
/** The view with one column's order set: the column alone, low to high or high to low; or none. */
export declare function sortedBy(view: QueryView | undefined, column: string, desc: boolean | null): QueryView;
/** The view grouped by one more column, or by one fewer. */
export declare function groupedBy(view: QueryView | undefined, column: string, on: boolean): QueryView;
/** The view with a column adding up one way, or not at all. */
export declare function totalled(view: QueryView | undefined, column: string, total: QueryTotal | null): QueryView;
/** The view with a column's width set by hand, or, with null, fitted again. */
export declare function widened(view: QueryView | undefined, column: string, width: number | null): QueryView;
/**
 * The conditions after a share of a column is picked: picking the same again
 * takes it away, its opposite goes, and a value kept of a field replaces the
 * value kept before, since a field holds one.
 */
export declare function withShare(clauses: readonly GridClause[], picked: GridClause): GridClause[];
/** The conditions after a value of a column is picked: keep the rows holding it, or, `not`, leave them out. No value is picked as the column not being set. */
export declare function pickValue(where: readonly GridClause[], column: string, value: unknown, not: boolean): GridClause[];
/** The view after a value of a column is picked, as `pickValue` says. */
export declare function pickedIn(view: QueryView | undefined, column: string, value: unknown, not: boolean): QueryView;
/** How wide each column is drawn, unless a person set it: wide enough for its header and its longest value among the first rows, within bounds the room sets. */
export declare function widthsOf(columns: readonly QueryColumn[], rows: readonly QueryRow[], room: number, set?: Readonly<Record<string, number>>): number[];
/** A group's name among all the groups of an answer: the keys of it and every group round it. */
export declare function groupKey(path: readonly unknown[]): string;
