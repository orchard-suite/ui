// The shapes the grids draw: a hub's answers, as Orrery's API returns them.
// They are copied here, not imported, so the package fetches and imports
// nothing of any member; each is kept to what a grid reads, and a member's
// own type, which holds more, is passed as it stands.
export const VALUE_COLORS = ['blue', 'turquoise', 'green', 'lime', 'yellow', 'orange', 'red', 'pink', 'purple', 'brown', 'grey'];
export const STATUS_LEVELS = ['red', 'amber', 'green', 'grey'];
export const FILTER_OPS = ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'contains', 'prefix', 'exists', 'within', 'older'];
export const QUERY_TOTALS = ['count', 'filled', 'distinct', 'sum', 'avg', 'min', 'max'];
/** The most columns an answer is grouped by at once. */
export const QUERY_GROUPS_MAX = 3;
