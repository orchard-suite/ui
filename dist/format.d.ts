import type { FieldFormat, QueryTotal } from './types.js';
/** The values a cell holds: none for an empty one, each of a list, or the one. */
export declare function cells(value: unknown): unknown[];
/** A value as one line of text. */
export declare function textOf(value: unknown): string;
/** A cell as text, the way the grid writes it and a copy takes it. */
export declare function cellText(value: unknown): string;
/** A stored number as money: 123456 in USD minor units is $1,234.56. */
export declare function moneyText(value: number, format: FieldFormat, locale?: string): string;
/** A number as a person reads it: as its format says, or grouped with at most two decimals. */
export declare function numberText(value: number, format?: FieldFormat, locale?: string): string;
/** A moment in the reader's own time: the day and the minute. A day with no time is that day, in no zone: midnight UTC read in Chicago would be the evening before. */
export declare function when(iso: string): string;
/** How long ago a moment was, or how far ahead, in its largest whole unit. */
export declare function ago(iso: string | null | undefined, now?: number): string;
/** A total as the foot and a group write it: a sum, a mean, or a bound of money as money; a count as a count. */
export declare function totalText(t: number | string, kind: string | undefined, format: FieldFormat | undefined, total: QueryTotal | undefined): string;
