# Meal Planner

Weekly meal planner built for the UE ISI project (subject P6, IMT Atlantique).
Plan your meals on a weekly calendar by dragging foods from a catalogue of
more than 200,000 products, and see at a glance how each day compares with
your nutritional goals.

Authors: Alexis (data and store) and Nathan (interface).

## Features

- **Catalogue** of 218,828 foods from Open Food Facts, with search, food-group
  filters, Nutri-Score and nutrient details.
- **Weekly calendar**: drag foods or meals onto a time slot, move, duplicate,
  resize portions, copy and paste, select several entries.
- **Meals**: group foods into a named meal with an icon and a colour, reuse it.
- **Selection panel**: total of the selected entries against the daily goals,
  and a slider per food to adjust its portion, the calendar following live.
- **Goals**: daily targets per nutrient, entered by hand or computed from a
  body profile (Mifflin–St Jeor equation); days over a limit are highlighted.
- **Summary** of a day, a week, a month or a year.
- **Notes** attached to a day.
- **Undo / redo**, automatic save in the browser, import and export as JSON.

## Using the app

The calendar takes the full width. The toolbar holds undo/redo and zoom on the
left, week navigation in the middle, and Summary, Goals, Selection, History,
Help and import/export on the right. The catalogue is a collapsible palette.
Selection, History and Help open as a side panel on the right, one at a time.

The two secondary views are linked to the calendar:

- **Catalogue**: hovering a food or a meal highlights the entries that contain
  it; the foods and meals of the selected entries are highlighted in the list.
- **Selection panel** (S key or toolbar button, with the number of selected
  entries): total of the selection against the daily goals, then each selected
  entry with its foods. Hovering an entry here highlights it in the calendar,
  and the other way round. Dragging the slider of a food changes its portion
  (5 g steps): the entry grows or shrinks in the calendar and the day totals
  follow during the drag; Escape cancels.

Each entry is shown at its day (column) and time (row). Its size is
proportional to its energy (kcal), and its colour is the meal's colour, or the
food group's colour for a single food. Zoom is semantic: icons only below 80 %,
meal names from 80 to 150 %, and time and kcal from 150 %.

### Mouse gestures

| Gesture | Effect |
|---|---|
| Click an entry | select it |
| Double-click an entry | select it and open its details |
| Shift + click / Ctrl (Cmd) + click | add to the selection / toggle it |
| Press and drag an entry | move it (or the whole selection if it is part of it) |
| Alt + drag | duplicate instead of moving |
| Drag the round handle of an entry | change the portion (5 g steps) |
| Drag a portion slider in the selection panel | change the quantity of that food (5 g steps) |
| Drag on empty space | rubber-band selection (Shift adds, Ctrl inverts, Alt removes) |
| Drag a food or meal from the catalogue | add it at that day and time (or into the entry under the pointer) |
| Drag entries onto "Meals" | create a meal from their foods |
| Click a day header or a daily total | summary of that day ("Week" at the bottom left: the week) |
| Right-click | context menu (copy, paste, add a note...) |
| Ctrl + wheel, middle button or Space + drag | zoom around the pointer, pan |

Escape cancels the gesture in progress. Nothing reaches the store before the
mouse button is released.

### Keyboard shortcuts

| Keys | Effect |
|---|---|
| Ctrl Z / Ctrl Shift Z (Ctrl Y) | undo / redo |
| Delete | delete the selection |
| Enter | details of the selection |
| Ctrl C / X / V | copy / cut / paste |
| Ctrl D | duplicate to the next day |
| Ctrl G | create a meal from the selection |
| Ctrl A | select the whole week |
| Arrows (Shift: 1 h) | move the selection |
| N | add a note to the day |
| S | selection panel |
| + / − / 0 | zoom in / out / reset |
| / | search the catalogue |
| ? | help panel (the same list, inside the app) |

## Getting started

Requirements: Node.js (recent LTS) and npm. Python 3 only to regenerate the data.

```bash
npm install
npm run dev       # development server
npm run build     # type-check and production build in dist/
npm run preview   # serve the production build
npm run lint
```

The catalogue (`public/data/data.csv`) is already in the repository, so the app
runs without generating anything.

### Regenerating the data

1. Download the Open Food Facts CSV export
   (`en.openfoodfacts.org.products.csv`, about 14 GB) from
   <https://world.openfoodfacts.org/data> and put it in `data/`
   (ignored by git, and kept out of `public/` so that Vite does not copy it).
2. Run the script:

```bash
python3 utils/simplify_data.py                  # all valid products (France)
python3 utils/simplify_data.py --limit 3000     # balanced sample of 3000 products
python3 utils/simplify_data.py --help           # every option
```

It writes `public/data/data.csv` and `public/data/data.meta.json` (source,
licence, filters and statistics). Only products with all eight nutrients
(kcal, protein, fat, saturated fat, carbohydrates, sugars, fibre, sodium) and a
known food group are kept, and each one gets an OpenMoji icon
(`openmoji_file` column).

## Project structure

```
data/                    raw Open Food Facts export (not versioned)
public/data/             data.csv + data.meta.json, loaded at start-up
public/openmoji/         icons
utils/simplify_data.py   data extraction script
src/
  types/                 all the TypeScript types
  stores/
    slices/              one reducer per part of the state
    actions.ts           union of every action
    store.ts             root reducer and middlewares
    selectors.ts         derived data (totals, entries per day...)
    actionCreators.ts    user gestures -> actions (ids, dates, quantities)
  services/              catalogue loading and search (Web Worker)
  utils/                 dates, nutrition, goals, validation, colours, icons
  components/            Tile, Modal, ContextMenu, FoodIcon, NutrientBars, Icon
  views/
    Layout.tsx, Toolbar.tsx, StatusBar.tsx
    calendar/            main view and its gestures (CalendarView, EntryBlock, geometry)
    catalog/             virtualised catalogue + meal library
    dnd/                 drag from the catalogue to the calendar
    details/ goals/ meals/ notes/ summary/   pop-ups
    selection/           selection panel (side panel) + portionPreview.ts
    help/ history/       side panels
    nutrients/           7 days x 8 nutrients map (kept, not displayed)
  App.tsx                catalogue loading and global shortcuts
  styles.css             all the styles
prototypes/              earlier prototypes (not part of the app); the
                         interface comes from prototype v7
```

## Architecture

- **Flux with Zustand**: the state lives in a single store using the `redux`
  middleware. Components dispatch past-tense events (`calendar/created`,
  `meals/updated`...) through action creators, and pure reducers compute the
  new state. Totals are never stored: they are derived by selectors.
- **Middlewares**: `persist` saves the domain data (calendar, meals, goals,
  notes, profile) in `localStorage` and validates it when it is read back;
  `zundo` records the same data for undo/redo, one step per user gesture.
- **Catalogue in a Web Worker**: parsing the CSV, building the search index and
  running the searches happen off the main thread, so the interface never
  freezes even with the full catalogue.
- **Transient state outside the store**: a gesture in progress (move, resize,
  rubber-band, drag from the catalogue, portion slider) lives in local state,
  never in the store, so it does not create undo steps. Only one action is
  dispatched on release, and Escape cancels without dispatching anything. The
  portion dragged in the selection panel is shared with the calendar through
  `views/selection/portionPreview.ts`, read with `useSyncExternalStore`.

The architecture diagram is in `docs/architecture_diagram.pdf` (its source is
`docs/architecture_diagram.html`: open it in a browser and print it to PDF).

## Data and licences

- Food data: © Open Food Facts contributors, <https://world.openfoodfacts.org>,
  under the [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
  `public/data/data.csv` is an adapted version of that database and is
  distributed under the same licence.
- Icons: [OpenMoji](https://openmoji.org), the open-source emoji and icon
  project, under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Ressources

- Flux Pattern: https://16.reactjs.org/blog/2014/05/06/flux.html
- State, Actions, and Reducers: https://redux.js.org/tutorials/fundamentals/part-3-state-actions-reducers
- PapaParse: https://betterstack.com/community/guides/scaling-nodejs/parsing-csv-files-with-papa-parse/
- Redux: https://redux.js.org/
- Zustand `redux` middleware: https://zustand.docs.pmnd.rs/middlewares/redux
- zundo (undo/redo): https://github.com/charkoal/zundo
- Web Workers: https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers
