# @orchard-suite/ui

The Orchard suite's shared React components: the data grid Orrery draws its
catalog listings and query answers with. A member that shows Orrery's data,
such as a dashboard widget, draws it with the same grid, so it reads the same
everywhere. It also holds the panel that puts Sprout, Vantage's agent, beside
any member's page: see "Sprout beside a page".

The grid has:

- A frozen title column, while the other columns scroll sideways.
- Virtual rows: a hundred thousand rows cost what a screenful does.
- Header menus: sort, group, add up, and width (drag an edge, or fit it again).
- Groups that fold, a totals foot, and, for a listing, the spread of each
  column's values as a bar of chips a click narrows by.
- One tab stop: the arrow keys move through the cells, Enter presses one,
  Space opens a row or folds a group.

It fetches nothing. Its props are a hub's answers as they come, plus
callbacks: the member reads, the grid draws, and every change comes back as
a callback with the new value.

## Install

It is installed from a release tag (the newest is on the releases page), with its built `dist` inside. React 19
is a peer.

```sh
npm install github:orchard-suite/ui#vX.Y.Z
bun add github:orchard-suite/ui#vX.Y.Z
```

Import the stylesheet once, where the app loads its own:

```ts
import '@orchard-suite/ui/grid.css'
```

## A query's answer

`QueryGrid` draws `POST /v1/query?shaped=true`'s answer: a `QueryAnswer`,
whose innermost groups name their rows by where they stand in `rows`.

```tsx
import { QueryGrid, type QueryAnswer, type QueryView } from '@orchard-suite/ui'

function Panel({ answer, view, setView }: { answer: QueryAnswer; view: QueryView | undefined; setView: (v: QueryView | undefined) => void }) {
  return (
    <QueryGrid
      answer={answer}
      view={view}
      onView={setView}
      rowHref={(row) => `https://catalog.example.com/entities/${row.blueprint}/${encodeURIComponent(row.key)}`}
    />
  )
}
```

| Prop | What it does |
| --- | --- |
| `answer` | The shaped answer. |
| `view` | The view it was shaped by: order, groups, totals, widths. |
| `onView` | A menu changed the view; read the answer again with it. Left out, the grid is read only: no menus, no width to drag. |
| `label` | What a screen reader calls the grid. `Answer` when left out. |
| `hues` | A CSS colour for each source, by its key in `answer.counts`: an edge on each of its rows, and a square in the header of each column it fills. |
| `fromWords` | What each source fills a column with, in words, for the header's hover. |
| `rowHref` | Where a row's page is. Its title links there; undefined leaves it text. |
| `onOpenRow` | A title followed, by a click or by Enter, with the click's event, so an app routes it itself. |
| `renderDetail` | What a row shows opened in place. Left out, rows do not open. |
| `renderCell` | Draw a cell yourself; call `fallback()` for the grid's own. |
| `onNarrow`, `onRemove`, `onMove`, `onEditColumn` | Column changes the header menu offers, when the reader may change the query. |

## A listing

`ListingGrid` draws `GET /v1/entities`: the entities a list matched, read a
block at a time, with `distribution` for the chips at the foot and `groups`
when it is grouped.

```tsx
import { ListingGrid, listingColumns, type ListingEntity } from '@orchard-suite/ui'

const columns = listingColumns(blueprint, ['title', 'tier', 'team', 'state'])

<ListingGrid
  label="Services"
  columns={columns}
  total={page.total}
  at={(i) => page.entities[i]}
  distribution={page.distribution}
  sort={sort}
  onSort={setSort}
  onPick={(column, value, not) => narrow(column.id, value, not)}
  href={(ref) => `https://catalog.example.com/entities/${ref.blueprint}/${encodeURIComponent(ref.key)}`}
/>
```

| Prop | What it does |
| --- | --- |
| `columns` | What to show and how wide. `listingColumns(blueprint, only?)` makes them from a blueprint: `title`, a field's name, `r:<relation>`, and `status`, `key`, `state`, `owner`, `lastSeenAt`, `updatedAt`. |
| `total`, `at` | How many matched, and the row at a position; undefined while its block is read. |
| `onDrawn` | The first and last positions drawn, so you read the blocks they sit in. |
| `groups`, `folded`, `onFold` | The groups among all that matched, and which are folded, when you keep that yourself. |
| `distribution`, `onPick` | The spread of each column, by column id, and a share picked: keep its rows, or with Control held (`not`), leave them out. |
| `sort`, `onSort`, `groupBy`, `onGroup` | The listing's `sort` and `group`, and a header menu changing them. `sortKeyOf(column)` is a column's `sort`. |
| `onHeader`, `renderHead`, `headProps`, `onResize` | Your own header menu, header, attributes (such as a drag), and a column's new width once its edge is let go. |
| `href`, `onOpen` | Where an entity's page is, for its title and every chip pointing at one, and a title followed. |
| `renderCell`, `onPress`, `pressable`, `cellTitle` | Draw a cell yourself, and what a press on one does, such as opening an editor. |
| `lead`, `trail`, `selected`, `onSpace` | A column at the left (a box to tick) and the right (a row's actions), and which rows are ticked. |

## The engine

`DataGrid` is what both are built on: columns, lines (`group`, `row`,
`pending`, `detail`), pinned columns, a lead and a trail column, feet, and
the keyboard. A member's own grid of other data uses it directly.

`DistributionBar`, `Chip`, `Lamp`, `Popover`, and `MenuItem` are exported
too, with the view helpers the menus use (`sortedBy`, `groupedBy`,
`totalled`, `pickedIn`, `widened`) and the formatting (`numberText`, `when`,
`ago`).

## Sprout beside a page

`SproutPanel` puts a person's own Sprout chats beside a member's page. The
chat is a page of Vantage's in a frame, so it is the same chat everywhere;
this draws the panel, tells the chat what page is beside it, and runs what
Sprout asks of that page. Vantage must name the member's address before it
lets its page be framed there.

```tsx
import { SproutFace, SproutPanel, SproutStore, useSprout, useSproutRoom, useTwoPress } from '@orchard-suite/ui/sprout'
import '@orchard-suite/ui/sprout.css'

const sprout = new SproutStore()

function App() {
  const { open, face } = useSprout(sprout)
  const press = useTwoPress(() => sprout.toggle(), () => sprout.full())
  return (
    <div style={{ paddingRight: useSproutRoom(sprout, 616) }}>
      <button {...press} aria-pressed={open}><SproutFace state={open ? 'opened' : face} label="Sprout" /></button>
      <main id="main">...</main>
      <SproutPanel
        store={sprout}
        src="https://vantage.example.com/beside"
        app="Catalog"
        look="dark"
        page={{ href: '/things/12', title: 'Checkout', decl: { things: [{ kind: 'service', title: 'Checkout', address: 'catalog/service/checkout' }], acts: ['go', 'mark', 'panel'] } }}
        go={(href) => navigate(href)}
      />
    </div>
  )
}
```

- The page's body is `main#main`. A panel Sprout may open there carries
  `data-sprout-panel="<its name>"`: a `details`, or a button that opens it.
- The declaration's `things` are what the page is about, its `acts` what
  Sprout may do on it, its `filters` each filter's words and address, and its
  `opens` which of the member's addresses Sprout may open, in words. An act
  moves only what the person sees. It never presses, sends, or saves.
- `store.ask({ about, words })` opens the person's chat on a thing, or puts
  words in the message box. `store.full()` goes to Sprout's own page.
- `useSproutRoom(store, leave)` is the room the open panel takes: none while
  it is shut, or on a window narrower than 1100 pixels, where it lies over the
  page. At 640 pixels and less it is a sheet, `--oui-sprout-foot` above the
  foot of the window.
- `sproutRoom(store, leave)` is the same room read once, for a menu a page
  places by hand.
- The panel tells the chat how wide the whole window is, so a chat in a
  narrow frame on a wide window keeps the sizes it has in Vantage.
- Each message is checked on both ends: who sent it, and its shape.

`PanelEnd` is Vantage's end of the line, and `pageRefOf`, `runAct`, and the
rest are what both ends read a page with.

## Styling

Every colour and size is a CSS custom property, defaulted at no specificity,
so a member sets its own on `:root` (or any element above a grid) and its
values win. Map them to your own tokens, so a theme change follows:

```css
:root {
  --oui-bg: var(--surface);
  --oui-head-bg: var(--surface-raised);
  --oui-text: var(--text);
  --oui-accent: var(--brand);
}
```

| Variable | What it colours or sizes |
| --- | --- |
| `--oui-font`, `--oui-mono` | The text, and keys and counts. |
| `--oui-font-size`, `--oui-small` | A cell's text, and a header's, a note's, and a chip's. |
| `--oui-radius` | The grid's corners, a menu's, and a chip of a link. |
| `--oui-bg` | The rows, and the pinned columns over them. |
| `--oui-head-bg` | The header, the feet, and a group's heading. |
| `--oui-hover`, `--oui-selected` | A row under the pointer, and a ticked row. |
| `--oui-line` | The rule under each row. |
| `--oui-cell-lines` | How many lines a query's cell shows before its words stop (3). |
| `--oui-rule` | The rule under the header, over the feet, and beside a pinned column. |
| `--oui-border` | The grid's frame. |
| `--oui-text`, `--oui-text-strong` | A cell, and a title, a group's value, a sorted header. |
| `--oui-text-head`, `--oui-text-muted`, `--oui-text-faint` | A header, and quieter words: counts, notes, an empty value. |
| `--oui-accent` | The keyboard's cell, a link, and a width being dragged. |
| `--oui-danger` | A menu's item that removes something. |
| `--oui-shade` | The shadow under a menu and beside the trail column. |
| `--oui-pop-bg`, `--oui-pop-border`, `--oui-pop-hover`, `--oui-pop-on` | A menu, and its item under the pointer or chosen. |
| `--oui-chip-ink` | How far a chip's text is pulled from its colour toward `--oui-text-strong`. |
| `--oui-share-none`, `--oui-share-rest` | The share of a bar for rows with no value, and for everything else. |
| `--oui-signal-red`, `--oui-signal-amber`, `--oui-signal-green`, `--oui-signal-grey` | A status lamp. |
| `--oui-v-blue`, `--oui-v-turquoise`, `--oui-v-green`, `--oui-v-lime`, `--oui-v-yellow`, `--oui-v-orange`, `--oui-v-red`, `--oui-v-pink`, `--oui-v-purple`, `--oui-v-brown`, `--oui-v-grey` | The colours a value wears as a chip and a share. |
| `--oui-sprout-bg`, `--oui-sprout-line`, `--oui-sprout-ink`, `--oui-sprout-muted`, `--oui-sprout-hover`, `--oui-sprout-accent` | Sprout's panel around its frame: its ground, its edges, its words, a button under the pointer, and the width being dragged. |
| `--oui-sprout-leaf`, `--oui-sprout-ok`, `--oui-sprout-bad` | Sprout's face at work, done, and stopped. |
| `--oui-sprout-mark`, `--oui-sprout-mark-ink` | A passage Sprout marks on the page. |
| `--oui-sprout-dim`, `--oui-sprout-shade` | The page behind the phone's sheet, and the shadow of a panel over the page. |
| `--oui-sprout-foot`, `--oui-sprout-z` | How far above the window's foot the panel ends when it lies over the page, and its place in the stack. |

## Working on it

`make check` typechecks, runs the tests, builds `dist`, and fails when the
built `dist` is not the one committed. `make land` lands. `AGENTS.md` has the
rules.
