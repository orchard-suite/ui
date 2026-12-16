import { type ReactNode } from 'react';
/**
 * A panel under its anchor, or above it when there is no room below. Escape
 * and a press outside close it. Focus moves into it as it opens and back to
 * what had it as it closes. A `menu` holds `MenuItem`s the arrow keys walk.
 */
export declare function Popover({ anchor, onClose, menu, label, width, children }: {
    anchor: HTMLElement;
    onClose: () => void;
    menu?: boolean;
    label?: string;
    width?: number;
    children: ReactNode;
}): import("react").ReactPortal;
/** One row of a menu. `check` makes it a choice that is `active` when chosen: one of many, or one of a set. */
export declare function MenuItem({ children, onClick, active, check, danger, autoFocus }: {
    children: ReactNode;
    onClick: () => void;
    active?: boolean;
    check?: 'radio' | 'checkbox';
    danger?: boolean;
    autoFocus?: boolean;
}): import("react").JSX.Element;
/** A heading over a part of a menu. */
export declare function MenuSection({ title }: {
    title: string;
}): import("react").JSX.Element;
