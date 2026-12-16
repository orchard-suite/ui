// The few marks the grids draw, inline, so the package carries no icon set.

import type { SVGProps } from 'react'

type Mark = SVGProps<SVGSVGElement>

function Svg({ children, ...props }: Mark) {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...props}>
      {children}
    </svg>
  )
}

export const ChevronDown = (p: Mark) => <Svg {...p}><path d="m6 9 6 6 6-6" /></Svg>
export const ChevronRight = (p: Mark) => <Svg {...p}><path d="m9 18 6-6-6-6" /></Svg>
export const ArrowUp = (p: Mark) => <Svg {...p}><path d="m5 12 7-7 7 7" /><path d="M12 19V5" /></Svg>
export const ArrowDown = (p: Mark) => <Svg {...p}><path d="M12 5v14" /><path d="m19 12-7 7-7-7" /></Svg>
export const Plus = (p: Mark) => <Svg {...p}><path d="M5 12h14" /><path d="M12 5v14" /></Svg>
