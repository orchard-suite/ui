import { type MouseEvent, type PointerEvent } from 'react';
/**
 * Sprout's button takes a click and a double-click. The first click of a
 * double acts at once, so no single click ever waits; the second then
 * finishes from where the first one left things.
 */
export declare function useTwoPress(first: () => void, second: () => void): {
    readonly onPointerDown: (e: PointerEvent) => void;
    readonly onKeyDown: () => void;
    readonly onClick: (e: MouseEvent) => void;
};
