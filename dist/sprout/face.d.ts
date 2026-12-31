import type { FaceState } from './contract.js';
export declare const FACE_SAYS: Readonly<Record<FaceState, string>>;
/**
 * Sprout's face: two leaves on a stem, in one color, clear at the size of a
 * letter. Each state is its own drawing. It moves once when its state changes
 * and is then still; a person who asks their system for less motion sees it
 * change with no motion. Small, the same drawing is Sprout's mark.
 */
export declare function SproutFace({ state, size, label }: {
    readonly state: FaceState;
    readonly size?: number;
    readonly label?: string;
}): import("react").JSX.Element;
