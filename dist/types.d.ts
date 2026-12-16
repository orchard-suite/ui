export type FieldType = 'string' | 'number' | 'boolean' | 'datetime' | 'enum' | 'url' | 'markdown' | 'object' | 'array' | 'email' | 'user' | 'healthcheck' | 'secretRef' | 'openapi' | 'trend';
/** What a column's cells hold: a field type, a relation's targets, or nothing one can say. */
export type ColumnKind = FieldType | 'relation' | undefined;
export declare const VALUE_COLORS: readonly ['blue', 'turquoise', 'green', 'lime', 'yellow', 'orange', 'red', 'pink', 'purple', 'brown', 'grey'];
/** A categorical colour: drawn from `--oui-v-<color>`. */
export type ValueColor = (typeof VALUE_COLORS)[number];
export declare const STATUS_LEVELS: readonly ['red', 'amber', 'green', 'grey'];
export type StatusLevel = (typeof STATUS_LEVELS)[number];
/** A number shown as money. `minor` stores a whole count of the currency's smallest unit. */
export interface CurrencyFormat {
    kind: 'currency';
    currency: string;
    minor?: boolean;
}
export type FieldFormat = CurrencyFormat;
export declare const FILTER_OPS: readonly ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'contains', 'prefix', 'exists', 'within', 'older'];
export type FilterOp = (typeof FILTER_OPS)[number];
export type RelationMatch = 'any' | 'all' | 'none';
/** A condition on a column of an answer. */
export interface GridClause {
    field: string;
    op: FilterOp;
    value: string;
    not?: boolean;
    where?: GridClause[];
    match?: RelationMatch;
}
export declare const QUERY_TOTALS: readonly ['count', 'filled', 'distinct', 'sum', 'avg', 'min', 'max'];
export type QueryTotal = (typeof QUERY_TOTALS)[number];
export type ChartTotal = 'count' | 'sum' | 'avg' | 'min' | 'max';
/** The most columns an answer is grouped by at once. */
export declare const QUERY_GROUPS_MAX = 3;
export interface QuerySort {
    column: string;
    desc?: boolean;
}
export interface QueryChart {
    by?: string;
    total?: ChartTotal;
    column?: string;
    split?: string | null;
}
/** How a query's answer is shown: its conditions, order, groups, totals, and the widths a person gave its columns. */
export interface QueryView {
    where?: GridClause[];
    sort?: QuerySort[];
    group?: string[];
    totals?: Record<string, QueryTotal>;
    widths?: Record<string, number>;
    chart?: QueryChart;
}
/** One column of a query's answer, with what its cells hold and how its numbers are shown. */
export interface QueryColumn {
    id: string;
    title: string;
    /** For each source read, what fills the column there. */
    from: Record<string, string>;
    estimated?: true;
    kind?: FieldType | 'relation';
    format?: FieldFormat;
    link?: {
        icon?: string | false;
    };
}
/** One row of an answer: what it is, and a value for each column, in the columns' order. */
export interface QueryRow {
    blueprint: string;
    key: string;
    values: unknown[];
    noHistory?: string[];
    estimated?: string[];
}
/** One group of a shaped answer. A group with none inside it names its rows by where they stand in the answer's `rows`. */
export interface QueryAnswerGroup {
    column: string;
    value: unknown;
    count: number;
    totals: Record<string, number | string | null>;
    groups?: QueryAnswerGroup[];
    rows?: number[];
}
/** A query's answer as its view shapes it (`POST /v1/query?shaped=true`). */
export interface QueryAnswer {
    counts: Record<string, number>;
    columns: QueryColumn[];
    kept: number;
    rows: QueryRow[];
    shown?: number;
    truncated?: boolean;
    groups?: QueryAnswerGroup[];
    totals?: Record<string, number | string | null>;
}
/** How every row that matched shares out one column's values, the most common first. */
export interface ColumnDistribution {
    buckets: {
        value: string | null;
        label: string;
        count: number;
    }[];
    other: number;
}
/** A group of a listing: its key, where its rows start among all that matched, and how many. */
export interface ListingGroup {
    key: string;
    start: number;
    count: number;
}
/** What a listing column needs of its field's definition. */
export interface ListingFieldDef {
    type: FieldType;
    title?: string;
    description?: string;
    values?: string[];
    colors?: Record<string, ValueColor>;
    chip?: boolean;
    format?: FieldFormat;
}
/** An entity another points at, as a listing carries it. */
export interface ListingRef {
    blueprint: string;
    key: string;
    title?: string;
}
/** An entity as a listing row (`GET /v1/entities`). */
export interface ListingEntity {
    id: string;
    blueprint: string;
    key: string;
    title: string;
    state: string;
    hidden?: boolean;
    owner: string;
    updatedAt: string;
    lastSeenAt: string | null;
    fields: Record<string, unknown>;
    relations: Record<string, ListingRef[]>;
    status: {
        level: StatusLevel;
        reasons: string[];
    };
    incomingRefs?: Record<string, ListingRef[]>;
    incomingCount?: Record<string, number>;
    people?: Record<string, ListingRef>;
}
/** What a listing grid needs of a blueprint, to make its columns. */
export interface ListingBlueprint {
    fields: Record<string, ListingFieldDef>;
    relations: Record<string, {
        title?: string;
        target: string;
    }>;
}
