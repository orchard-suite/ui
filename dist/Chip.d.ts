import type { CSSProperties } from 'react';
import type { ListingFieldDef, StatusLevel } from './types.js';
/** A colour's chip: a tint of it behind its text, pulled toward the brightest ink so it reads in either theme. */
export declare const chipStyle: (c: string) => CSSProperties;
/** A short categorical value in the colour `valueColor` gives it. `label` is what shows when it is not the value itself. */
export declare function Chip({ value, label, def }: {
    value: string;
    label?: string;
    def?: Pick<ListingFieldDef, 'type' | 'values' | 'colors'>;
}): import("react").JSX.Element;
/** A status as a lamp: a shape and a colour for each level, so it reads without colour too. */
export declare function Lamp({ level, title }: {
    level: StatusLevel;
    title?: string;
}): import("react").JSX.Element;
