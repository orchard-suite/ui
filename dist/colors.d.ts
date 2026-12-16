import { type ListingFieldDef, type ValueColor } from './types.js';
/**
 * The colour a value is shown in. What the field declares wins. A value that
 * names a colour wears it. An enum value takes the colour at its place in
 * the list; a boolean is green or grey; anything else a colour from its text.
 */
export declare function valueColor(def: Pick<ListingFieldDef, 'type' | 'values' | 'colors'> | undefined, value: string): ValueColor;
/** A value colour as CSS: the member's own shade of it. */
export declare const swatch: (color: ValueColor) => string;
