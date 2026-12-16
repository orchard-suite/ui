// The colour a categorical value wears, the same wherever it appears.

import { VALUE_COLORS, type ListingFieldDef, type ValueColor } from './types.js'

/** Values that name a colour wear it unless the field says otherwise. */
const NAMED: Record<string, ValueColor> = { amber: 'yellow', gray: 'grey', ...Object.fromEntries(VALUE_COLORS.map((c) => [c, c])) }
const CYCLE = VALUE_COLORS.filter((c) => c !== 'grey')
/** The colours a value is given from its text: none that reads as a status, so a plain value never looks like a warning. */
const HASHED: ValueColor[] = ['blue', 'turquoise', 'purple', 'pink']

/**
 * The colour a value is shown in. What the field declares wins. A value that
 * names a colour wears it. An enum value takes the colour at its place in
 * the list; a boolean is green or grey; anything else a colour from its text.
 */
export function valueColor(def: Pick<ListingFieldDef, 'type' | 'values' | 'colors'> | undefined, value: string): ValueColor {
  const declared = def?.colors?.[value]
  if (declared) return declared
  const named = NAMED[value.toLowerCase()]
  if (named) return named
  if (def?.type === 'boolean') return value === 'true' ? 'green' : 'grey'
  const at = def?.type === 'enum' ? (def.values ?? []).indexOf(value) : -1
  if (at >= 0) return CYCLE[at % CYCLE.length]!
  let h = 0
  for (const ch of value) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return HASHED[h % HASHED.length]!
}

/** A value colour as CSS: the member's own shade of it. */
export const swatch = (color: ValueColor): string => `var(--oui-v-${color})`
