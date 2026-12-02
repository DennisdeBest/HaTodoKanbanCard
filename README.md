# Todo Kanban Card

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=DennisdeBest&repository=HaTodoKanbanCard&category=plugin)

[![HACS custom](https://img.shields.io/badge/HACS-custom-41BDF5.svg)](https://hacs.xyz)
[![Latest release](https://img.shields.io/github/v/release/DennisdeBest/HaTodoKanbanCard)](https://github.com/DennisdeBest/HaTodoKanbanCard/releases)
[![Licence](https://img.shields.io/github/license/DennisdeBest/HaTodoKanbanCard)](LICENSE)

A kanban board over Home Assistant's `todo` entities. Several lists side by side, and
**you can drag an item from one list to another** — which is the part Home Assistant
cannot do on its own.

There is no service for moving a todo item between lists, and the built-in todo-list
card has no control for it. So an item that landed on the wrong list stays there, or
gets deleted and retyped. This card fixes that, and arranges any number of lists as
lanes while it is at it.

![The shopping board](https://raw.githubusercontent.com/DennisdeBest/HaTodoKanbanCard/master/docs/shopping.png)

**Moving an item between lists is the whole point.** Drag by the handle on the right of
a row — to another position, or to another lane:

![Dragging an item from one list to another](https://raw.githubusercontent.com/DennisdeBest/HaTodoKanbanCard/master/docs/drag.gif)

## What it does

- **Move an item to another list** by dragging it there — or from the item's editor,
  which is the same thing without a drag.
- **Reorder within a list** by dragging (a real `todo/item/move`, so the order sticks).
- **Edit an item in place**: rename, due date, note, delete.
- Tick items off, add new ones, and fold away the completed ones per lane.
- **Fold a lane** by clicking its header. A lane with nothing left in it starts folded,
  which keeps a five-lane board readable.
- **Sort by due date**, on the whole board or one lane: soonest first, undated last. An
  item whose date changes moves by itself; your own order is kept for the rest.
- **Priorities**, as tags: list `urgent`, `high`, `low`… and a tagged item gets a bar of
  its colour and can sort ahead of the rest — urgency without a lane of its own.
- **Tags**, written straight into the item: `Milk #dairy` shows as *Milk* with a `dairy`
  chip. Every tag gets a colour, chosen for it or by it.
- **Live**: one `todo/item/subscribe` per lane, so the board follows changes from the
  companion app, another tablet or an automation without a refresh.

Tap a row to edit it in place — rename, due date, note, delete, and a **Move to** row
that does the same job as a drag for when a drag is not practical:

![The item editor](https://raw.githubusercontent.com/DennisdeBest/HaTodoKanbanCard/master/docs/editor.png)

It works with any `todo` provider — Local To-do, CalDAV, Google Tasks, Shopping List —
though moving an item needs the source list to support deleting and the target to
support adding. Local To-do supports everything.

## Install

### HACS (custom repository)

1. HACS → three dots, top right → **Custom repositories**
2. URL `https://github.com/DennisdeBest/HaTodoKanbanCard`, type **Dashboard**
3. Install **Todo Kanban Card**, then reload the page.

### Manually

Copy `todo-kanban-card.js` into `config/www/lovelace/`, then add the resource under
**Settings → Dashboards → three dots → Resources**:

```
URL:  /local/lovelace/todo-kanban-card.js?v=1.0.0
Type: JavaScript module
```

Bump the `?v=` whenever you replace the file, or browsers will keep the old copy.

## Configure

**There is a visual editor.** Add the card from the picker and you get a form: which
lists, what each is called, an icon and a colour for each, and the card-wide options.
Lists can be reordered and removed there too — no YAML needed.

![The visual editor](https://raw.githubusercontent.com/DennisdeBest/HaTodoKanbanCard/master/docs/editor-visual.png)

The pickers are Home Assistant's own, so the entity list is filtered to your `todo`
entities, the icon field previews as you type, and the colours are the theme palette.
A list can also be given its own order there. The other per-list overrides (`hide_add`,
`hide_completed`, `default_collapsed`) are YAML-only,
and the editor leaves them alone if you have set them.

The YAML underneath, for anyone who prefers it:

```yaml
type: custom:todo-kanban-card
title: Shopping
lanes:
  - entity: todo.shopping_urgent
    title: Urgent
    icon: mdi:alert-octagon
    color: var(--error-color)
  - entity: todo.shopping
    title: Normal
    icon: mdi:cart
    color: var(--primary-color)
  - entity: todo.shopping_long_haul
    title: Long haul
    icon: mdi:calendar-clock
    color: "#9c27b0"
```

### Card options

| Option | Type | Default | |
|---|---|---|---|
| `lanes` | list | **required** | One entry per list. At least one. |
| `title` | string | – | Shown above the board. Leave it out if a heading card already says it. |
| `default_collapsed` | `auto` \| `true` \| `false` | `auto` | `auto` folds a lane that is empty and opens one that is not. `true` / `false` pin it. |
| `hide_completed` | boolean | `false` | Drop the "done" section entirely. |
| `hide_add` | boolean | `false` | Drop the "add an item" box. |
| `enable_tags` | boolean | `false` | Treat `#words` in an item as tags. Off by default. |
| `tags` | map | – | Tag name to colour, e.g. `dairy: blue`. Palette names or CSS. |
| `min_lane_width` | number | `270` | Pixels. Lanes wrap to a new row below this width. |
| `sort` | `manual` \| `due_date` \| `priority` | `manual` | Order of the open items. See [Sorting](#sorting). |
| `priorities` | list | – | Tags that mean a priority, most urgent first. See [Priorities](#priorities). |

### Tags

**Off by default** — a `#` in an item may well be there for another reason, and a card
update should not start eating it. Switch it on with `enable_tags: true`, on the card or
one lane.

Home Assistant's to-do items have four fields — summary, status, due date and
description — and no notion of a tag. So a tag lives in the item's own text:

```
Milk #dairy
#frozen Peas #veg
Flour #"weekend baking"
```

A tag with a space in it goes in quotes, straight after the `#`. Without them it would
read back as several one-word tags.

The card lifts the `#tags` out and shows them as chips next to the item, leaving *Milk*
and *Peas* as the text. Give them colours if you want to:

```yaml
type: custom:todo-kanban-card
enable_tags: true
tags:
  dairy: blue
  spices: orange
  urgent: red
lanes: [...]
```

Any tag you have not given a colour still gets one, and no two tags on a board share a
colour while there are colours left — past twelve tags it starts reusing them rather
than running out. It is derived from the tag's name, so it is the same
on every device and after every reload. Tagging something never requires a trip to the
editor first — what is there is for overriding what it picked.

The editor lists **every tag in play**, including ones you have only ever typed into an
item, each marked *auto* until you choose a colour for it.

![Completing a tag while typing](https://raw.githubusercontent.com/DennisdeBest/HaTodoKanbanCard/master/docs/tags.png)

**You do not have to type them in full, either.** Start typing `#dai` and the box
suggests matching tags — click one, or press <kbd>Tab</kbd> for the first, and the word
completes. <kbd>Enter</kbd> is left alone: it adds the item, as it always did. The `#`
button beside the box lists every tag in use if you would rather browse than type, and
the same chips appear in an item's editor, lit for the tags it already carries. The card
takes them from the lists it already subscribes to, so suggestions cost nothing.

The **visual editor** has a matching section for giving tags their colours, which
suggests the tags already written on your items.

Keeping tags in the summary rather than the description is deliberate: they survive being
edited from the companion app or the core to-do card, anyone not using this card still
sees them, and uninstalling it leaves `Milk #dairy` rather than a field of stray
metadata.

### Sorting

By default each lane shows its list in the list's own order — the one you arrange by
dragging, and the one every other Home Assistant client shows. `sort: due_date` shows
the soonest due first instead:

```yaml
type: custom:todo-kanban-card
sort: due_date
lanes:
  - entity: todo.chores
  - entity: todo.ideas
    sort: manual        # a lane can override the card
```

- **Items with no due date go last.**
- **Items due at the same time keep the list's order** between them. A date with no
  time counts as the start of that day, so it comes before anything timed that day.
- **It is only a view.** The list's own order in Home Assistant is never rewritten, so
  switching back to `manual` gives you your arrangement back. It also means an item
  whose due date changes — in the card, the companion app or an automation — moves to
  its new place on its own; nothing has to call `todo/item/move`, which only the
  WebSocket API offers.
- **Dragging still works.** Onto another lane, the item lands at its sorted place there.
  Within a lane, it can be moved among the items due at the same time as it, and that
  order is saved; anywhere else in the lane, it goes back to where it was.

### Priorities

A priority is a tag. List the ones that mean something, most urgent first:

```yaml
type: custom:todo-kanban-card
enable_tags: true
priorities: [urgent, high, normal, low]
sort: priority
tags:
  urgent: red
  high: orange
  low: grey
lanes: [...]
```

Then `Call the plumber #urgent` is urgent. Such an item gets a bar in the tag's colour
down its left edge, and its priority chip comes first and filled in, so it stands out
without reading anything. Priorities need tags switched on for the lane, since they are
tags; on a lane without them nothing is marked.

`sort: priority` puts the most urgent first, then sorts each priority by due date the
same way as `due_date`, then keeps the list's order. An item with several priority tags
takes the most urgent one.

**Where untagged items go** is up to you: wherever `normal` sits in the list. With
`[urgent, high, normal, low]` they come between `high` and `low`; leave `normal` out and
they come after every priority. `normal` is a tag like any other, so you may also write
it on an item.

The **visual editor** has a *Priorities* section: add a priority from the tags already
in use (or type a new one), move it up or down, remove it. `normal` is offered there as
*Items with no priority*, to place them. Colours come from the tag colours above it.

### Lane options

| Option | Type | Default | |
|---|---|---|---|
| `entity` | string | **required** | A `todo.*` entity. |
| `title` | string | friendly name | |
| `icon` | string | `mdi:format-list-checks` | |
| `color` | colour | `var(--primary-color)` | Accents the header, count, checkbox and add button. A Home Assistant palette name (`red`, `purple`, `deep-orange`, …), which follows the theme, or any CSS colour such as `#9c27b0` or `var(--error-color)`. |
| `hide_completed`, `hide_add`, `enable_tags`, `default_collapsed`, `sort` | | inherited | Override the card-wide setting for one lane. |

Anything set on a lane wins over the same option on the card.

## More boards than shopping

The lanes are just todo entities, so anything you would put on a board works. Five
worked examples are in [`examples/`](examples/):

| | |
|---|---|
| [`shopping.yaml`](examples/shopping.yaml) | Urgent / Normal / Long haul — the list this was written for. |
| [`tasks.yaml`](examples/tasks.yaml) | In progress / To do, with urgency as a priority tag instead of a lane. |
| [`project-board.yaml`](examples/project-board.yaml) | Backlog / Doing / Done. Dragging right is the whole interaction. |
| [`chores.yaml`](examples/chores.yaml) | One lane per room, completed items hidden, narrower lanes, soonest due first. |
| [`meal-plan.yaml`](examples/meal-plan.yaml) | A lane per day, so a meal can be dragged to another evening. |

A project board — lanes pinned open, and nothing typed straight into Done:

![Backlog, Doing and Done](https://raw.githubusercontent.com/DennisdeBest/HaTodoKanbanCard/master/docs/project-board.png)

Chores by room — completed items hidden, and `min_lane_width` turned down so five lanes
fit across:

![One lane per room](https://raw.githubusercontent.com/DennisdeBest/HaTodoKanbanCard/master/docs/chores.png)

### On a phone, and in the dark

Lanes are laid out with `auto-fit`, so they use as many columns as will fit and stack
into one when they will not. Nothing to configure, and no separate mobile layout:

<p>
  <img src="https://raw.githubusercontent.com/DennisdeBest/HaTodoKanbanCard/master/docs/mobile.png" alt="The same board stacked on a phone" width="290">
  <img src="https://raw.githubusercontent.com/DennisdeBest/HaTodoKanbanCard/master/docs/shopping-dark.png" alt="The board in a dark theme" width="560">
</p>

Every colour is a Home Assistant CSS variable, so the card follows whatever theme is
active rather than shipping a palette of its own.

### If the lanes stack when there is clearly room

The card is almost never what is constraining them — the **view** is, and in a
`sections` view three settings have to agree. The third is the one that catches people:

```yaml
type: sections
max_columns: 3            # 1. how many columns the view may use
sections:
  - type: grid
    column_span: 3        # 2. how many of them this section occupies
    cards:
      - type: custom:todo-kanban-card
        grid_options:
          columns: full   # 3. how much of the section the card takes
        lanes: [...]
```

**`columns: full` is the important one.** A section's internal grid is
`12 × column_span` columns wide, so on a three-span section it has 36 — and the
familiar "full width" value of `columns: 12` quietly spans exactly **one third** of it.
`full` compiles to `grid-column: 1 / -1` and is the only value that means full width
whatever the span.

The other two are bounded by the window. A sections view grants
`max(1, floor((width - padding + gap) / (column_min_width + gap)))` columns and then
clamps that to `max_columns`, with a stock 320 px minimum, a 32 px gap and each column
capped at 500 px — so three columns need roughly 1050 px of viewport. Two columns
(≈1030 px) is already enough room for three lanes.

If you would rather the board simply owned the screen, a `panel` view hands its first
card the entire view and none of the above applies. And `min_lane_width` is the card's
own knob: lower it to pack more lanes into whatever width the card ends up with.

## Try it without Home Assistant

The repo ships a demo page that runs the real card against an in-memory stand-in for
`hass` — no Home Assistant, no network. It is the quickest way to see what it does, and
the right place to check a change before it touches a live dashboard:

```bash
npm install     # jsdom, for the tests
npm run demo    # http://localhost:8099
```

Three boards, a light/dark toggle, and the YAML for each one underneath it.

## Develop

```bash
npm run build   # src/ -> todo-kanban-card.js
npm test        # builds first, then 143 assertions in jsdom
npm run demo    # the browser harness, for anything involving a pointer
npm run shots   # re-capture the README images (needs Chrome and ffmpeg)
npm run shots:editor   # the editor screenshot (needs a real HA: HA_URL, HA_TOKEN)
```

The card is a plain custom element — no framework, no lit, and nothing of the toolchain
ends up in what ships. The source lives in `src/`:

```
src/tags.js      the tag convention: written into item text, read back, completed
src/dom.js       el(), the whole of the "framework"
src/colors.js    Home Assistant's palette
src/card.js      the board
src/editor.js    the visual editor
src/*.css        styles, bundled in at build time
```

`npm run build` bundles those into the single `todo-kanban-card.js` at the repo root,
which is the file HACS installs and the file that is committed. **Do not edit it by
hand** — the next build overwrites it.

The single file is forced, not a preference: HACS downloads exactly the one file named
in `hacs.json`, so a sibling `styles.css` would never be installed on anyone's instance
and an `import` of one would 404 on every dashboard. The build is deliberately not
minified — the point of a one-file card is that someone can read what they are about to
run.

`npm test` covers rendering, folding, every control, the item editor, adding several
items in a row, the autoscroll decision and the drop arithmetic, plus the demo's mock
driven by the real card. What it cannot cover is the pointer half of dragging: jsdom has
no layout, so `getBoundingClientRect` is all zeros and `elementFromPoint` does not
exist. Use the demo page for that.

`npm run shots` drives the demo page in headless Chrome and rewrites everything in
`docs/`, animation included. Shooting the demo rather than a real dashboard keeps the
pictures deterministic and free of anyone's house data, while still being the real card.
Re-run it after a visual change and commit whatever moved.

The editor is the one thing the demo cannot show, since it is built from `ha-form`,
`ha-entity-picker` and friends, which only exist inside a dashboard. `npm run shots:editor`
therefore needs a real instance; it reads from it and changes nothing. Note that the
editor has to be mounted **inside `<home-assistant>`** to be photographed: the entity
picker takes its translations from a lit context provided on that element, so anywhere
else it throws and renders as an empty gap while the colour and icon fields carry on
looking fine.

## How it works, and what that costs

- **A move is `add_item` on the target, then `remove_item` on the source.** In that
  order deliberately: if the second call fails you have the item twice, which is
  annoying; the other order loses it, which is not.
- **The new item's position** is found by diffing the target's uids before and after
  the add — matching on the name would pick the wrong "Milk" when there are two. If
  that lookup fails the item simply stays at the bottom of the lane.
- **Folding is stored in `localStorage`**, so it is per browser rather than shared, and
  it is forgotten if site data is cleared. Under `default_collapsed: auto` a manual
  fold lasts until the lane next crosses empty.
- **`update_item` clears a field with `null`, never `""`** — an empty string is a 400
  from the todo integration.
- Dragging is pointer-events based and starts from the grip handle only, so the rest of
  the row keeps scrolling normally on a touchscreen. Every action a drag can perform is
  also in the item editor, for when a drag is not practical.
- **Completed items have no drag handle.** A move changes an item's position, not its
  status, so dragging a done item out of the "done" section only ever snapped back.
  Tick it first, then move it.
- **Holding a dragged item near the top or bottom of the screen scrolls the page**, so a
  lane below the fold is reachable on a phone. The grip sets `touch-action: none` — which
  is what stops the browser scrolling instead of dragging — so the card has to do that
  scrolling itself, and a finger held still fires no more pointer events, hence an
  animation-frame loop that re-runs the drop calculation as the page moves.
- **The board updates in place rather than being rebuilt.** That is what lets the "add an
  item" field keep focus and the caret across a change, so you can add five things
  without touching the field again — and on a phone the keyboard stays open, which a
  programmatic re-focus cannot achieve.

## Not there yet

- The visual editor covers the lists, their names, icons and colours, the tag colours,
  the priorities, the card-wide options and each list's order — but not the other
  per-list overrides. Those stay in YAML.
- No per-item due **time**, only dates.
- No filtering or grouping by tag. Tags are shown and edited, not yet used to narrow the
  board down.
- No horizontal autoscroll while dragging. Lanes wrap rather than overflow, so there is
  usually nothing to scroll sideways to.

## Found a problem?

**Please open an issue** — [bug report](https://github.com/DennisdeBest/HaTodoKanbanCard/issues/new?template=bug_report.yml)
or [an idea](https://github.com/DennisdeBest/HaTodoKanbanCard/issues/new?template=feature_request.yml).
The card version, your card YAML and whether it happened on a phone or a desktop are the
three things that make a report quickly actionable; dragging and the keyboard behave
differently on each.

Pull requests welcome too. `npm test` before opening one, and `npm run demo` for
anything involving a pointer.

## Licence

MIT.
