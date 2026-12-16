import type { ColumnDistribution, ValueColor } from './types.js';
/**
 * One bar for a column, each share in its value's colour so it matches the
 * chips above it. Hovering a share raises it and names it with its count.
 * Given `onPick`, a share is a button: a click keeps only its rows, and a
 * click with Control, Command, or Option held (or a right click) leaves them
 * out. The rest, which no one value names, is never picked.
 */
export declare function DistributionBar({ dist, total, colorOf, onPick }: {
    dist: ColumnDistribution;
    total: number;
    colorOf: (value: string) => ValueColor;
    onPick?: (value: string | null, not: boolean) => void;
}): import("react").JSX.Element | null;
