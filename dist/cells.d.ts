import type { ListingEntity, ListingFieldDef, ListingRef } from './types.js';
/** A column of a listing. Its id says what fills it: `status`, `title`, `key`, `state`, `owner`, `lastSeenAt`, `updatedAt`, a field as `f:<name>`, a relation as `r:<name>`, what points here as `i:<blueprint>.<relation>`, or a member's own. */
export interface ListingColumn {
    id: string;
    title: string;
    width: number;
    def?: ListingFieldDef;
}
/** What the state of an entity looks like as a chip. */
export declare const STATE_DEF: ListingFieldDef;
/** How a listing cell links to an entity: its page, or none. */
export type RefHref = (ref: ListingRef) => string | undefined;
/** An entity another points at, as a small chip, linked to its page when the caller says where that is. */
export declare function RefChip({ target, hint, href }: {
    target: ListingRef;
    hint?: string;
    href?: RefHref;
}): import("react").JSX.Element;
/** One cell of a listing as the catalog grid draws it. A column it does not know is empty. */
export declare function ListingCell({ e, column, href }: {
    e: ListingEntity;
    column: ListingColumn;
    href?: RefHref;
}): import("react").JSX.Element | null;
/** A field's value: a person as a chip of who they are, a choice as its chip, a link as its address, a time as how long ago, money as money. */
export declare function FieldValue({ v, def, people, href }: {
    v: unknown;
    def: ListingFieldDef | undefined;
    people?: ListingEntity['people'];
    href?: RefHref;
}): import("react").JSX.Element;
