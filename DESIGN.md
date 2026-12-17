# Design system

LLM Observatory is a local instrument for inspecting prompt experiments. The interface prioritizes readable measurements and saved work over dashboard decoration.

## Visual direction

- Dark-first graphite surfaces with cool neutral text and quiet borders.
- One citrine accent indicates selection, offline status, and the primary action. Model families receive separate muted hues only for identification.
- IBM Plex Sans carries interface copy; IBM Plex Mono is reserved for IDs, rates, and numeric measurements.
- Compact rail navigation and open chart/table regions provide density without nesting panels.
- No gradients, glass effects, fake product proof, or motion that competes with data.

## Colors

- Page background `#111310`; navigation `#151713`; panels `#171a16`.
- Primary text `#e8ebe4`; secondary text `#92988f`; quiet text `#82897f`.
- Citrine `#c4f178` marks selection, offline status, and the primary action. Model dots use muted blue and rose only to distinguish profiles.
- Borders use `#2a2e28` and `#232720`; controls use full borders rather than decorative shadows.

## Typography

- IBM Plex Sans, self-hosted in WOFF2, carries interface copy and headings at weights 400–600.
- IBM Plex Mono is reserved for measurements, rates, and run identifiers.
- Numeric values use tabular figures where available; headings use modest size and tight tracking rather than a display face.

## Build contract

- **THESIS:** The interface makes provenance visible beside performance so a useful local instrument never mistakes synthetic runs for model evidence.
- **OWN-WORLD:** Graphite surfaces, cool neutrals, one citrine accent, compact navigation, open charts and tables, IBM Plex typography, and monospace measurements.
- **STORY:** Read the simulated dataset and its trends, then run a prompt, save it locally, and compare results.
- **FIRST VIEWPORT:** Offline status, page title and action, simulation disclosure, four summary values, then latency and estimated-cost charts.
- **FORM:** “Dark-first technical workspace, restrained neutral surfaces, one accent, excellent typography, precise spacing, fine borders, accessible controls, thoughtful data density, meaningful charts.”
- **FINISH:** “unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance”

## Components and behavior

- A fixed navigation rail collapses behind a menu on narrow screens.
- Overview metrics, trend charts, model summary, and recent history all derive from the SQLite records.
- Tables remain horizontally scrollable on small screens; prompt details open in a focused drawer.
- Buttons, selects, filters, form fields, and comparison checkboxes have visible focus states and disabled/loading feedback.
- Offline data carries a visible simulation label; estimated costs and text checks describe their limits.

## Tokens

- Background: `#111310`
- Navigation/surface: `#151713` / `#171a16`
- Border: `#2a2e28`
- Text: `#e8ebe4`; muted text: `#92988f`
- Accent: `#c4f178`
- Control radius: 4–6px
- Motion: short state transitions, disabled under reduced-motion preference
