# AGENTS.md

`@orchard-suite/ui` is the Orchard suite's shared React components: the data
grid Orrery draws its catalog listings and query answers with, so a member
that shows Orrery's data (Vantage's widgets) shows Orrery's grid (ORC-5013),
and the panel that puts Sprout beside a member's page (ORC-0063), in
`src/sprout/`.
`README.md` says what it exports and how a member wires it.

## Rules

- It draws only. It fetches nothing, imports nothing of any member, and
  keeps no state a member would need back (Sprout's panel keeps whether it
  is open and how wide, in the browser): a change is a callback with the
  new value, such as a new query view.
- Its props are a hub's answer shapes, copied in `src/types.ts` and kept to
  what a grid reads. A member passes its own types as they stand, so a
  copied type stays assignable both ways: a union is copied whole.
- Styling is `src/grid.css` and `src/sprout.css`, every colour and size a `--oui-*` custom
  property defaulted at no specificity. No Tailwind, no CSS-in-JS, no
  constant colour in a component. A new variable goes in the README's list.
- Every message between a member and Sprout's panel is in
  `src/sprout/contract.ts`, with its check. A member and Vantage release
  apart, so a message only gains fields and kinds: an end that does not know
  one leaves it.
- Dependencies: react and react-dom 19 as peers, `@tanstack/react-virtual`,
  nothing else. Icons are inline SVG in `src/icons.tsx`.
- Source imports name `.js`, so the emitted declarations resolve.
- `dist` is committed: a member installs from a tag
  (`github:orchard-suite/ui#vX.Y.Z`), and neither npm nor bun builds a git
  dependency for it. `make check` fails when `dist` is not what the source
  builds; run `make build` and commit it with the change.
- Every name in a test, an example, or a doc comes from the fixture world:
  https://github.com/orchard-suite/hedge/blob/main/docs/fixtures.md.
- No em dashes or en dashes in text a person reads.

## Check

`make check` typechecks, runs `bun test src`, builds `dist` and checks it is
committed, then runs `hedge audit` where hedge is installed. First it runs
`make scan`, which fails on a security flaw the change adds, where code-scan
is installed.

## Delivery

Agents push to main. Land with `make land` (`make land BRANCH=<branch>`
from a worktree). Commit as `<type>(ui): <description>`. A landed `feat` or
`fix` cuts a version and tags it; never version or tag by hand. A member
moves to a release by changing its pin to the new tag.
