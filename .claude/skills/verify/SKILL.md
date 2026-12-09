---
name: verify
description: Drive the Navigator float planner (Vite/React + MapLibre web UI) in a real headless Chrome and capture screenshots as proof. Use after changing anything under src/, navigator_core/ or the region graphs, or when asked to verify, screenshot or reproduce behaviour in the app.
---

# Verify Navigator

The surface is one page: a map plus the "Float Plan" panel. There is no backend, auth or seed data.
The app calls live NOAA, NWS and OpenFreeMap services, so you need network access.

All commands run from the repo root. Needs Node, Google Chrome and `lsof`.

## Launch

```sh
.claude/skills/verify/app.sh start      # Vite dev server on :5273; installs missing npm deps
.claude/skills/verify/app.sh doctor
```

Ready means `start` printed `ready:` and `doctor` has no `FAIL` line.

Two instances can run side by side: prefix every command with `PORT=5274`. `start` refuses a port
that is in use, so it never touches the user's own `npm run dev` (5173). Each drive gets a fresh browser.

If you changed Rust under `navigator_core/` or `navigator_common/`, rebuild first with
`wasm-pack build navigator_core` (this step has not been exercised by this skill).

## Doctor

`app.sh doctor` is read-only. It checks that our pid owns the port, source and both graphs are served,
no uncommitted Rust edit is newer than the wasm, and NOAA, NWS and the map style answer.
Run it first whenever a drive fails. A NOAA or NWS `FAIL` is an outage, not a bug in your change.

## Drive

```sh
node .claude/skills/verify/drive.mjs .claude/skills/verify/journeys/route-planning.mjs
```

Exit code 0 and `PASSED` mean every check held. `HEADED=1` shows the browser.

| Journey | Feature notes |
| --- | --- |
| `route-planning` | [features/route-planning.md](features/route-planning.md) |
| `trip-inputs` | [features/trip-inputs.md](features/trip-inputs.md) |
| `best-departure` | [features/best-departure.md](features/best-departure.md) |
| `round-trip-stops` | [features/round-trip-stops.md](features/round-trip-stops.md) |
| `regions` | [features/regions.md](features/regions.md) |

To prove a new behaviour, add `journeys/<name>.mjs` exporting `default async function (ui)`.
The page is already open and loaded. `ui` (defined in `drive.mjs`) provides:

- `addWaypoint(lat, lng)`, `waitForTides()`, `settle()`
- `value("Distance" | "Duration" | "Est. Arrival" | "Est. Return" | "Tide Effect" | "Wind Effect")`
- `panel`, `date`, `time`, `vessel`, `region`, `speed`, `status`, `markers`, and `page` (raw Playwright)
- `check(bool, text)`, `note(text)`, `shot(label)`, `requests` (NOAA, NWS and graph responses)

**Map clicks.** `addWaypoint` converts lat/lng to pixels from `ui.view`, which starts at the NYC
default (40.7292, -74.0117, zoom 15). It does not read the real camera. If the map moves, update
`ui.view` (see `journeys/regions.mjs`). Avoid dragging or scrolling the map. A point must be on water,
inside the 1440x900 viewport, and clear of the Float Plan panel (left ~360px, top ~620px once a route
exists) and the dev "Water Graph" card (top right).

## Evidence

Each drive writes `.claude/skills/verify/evidence/<timestamp>-<journey>/` (gitignored):
numbered `.png` screenshots with matching panel `.txt`, `log.txt` (checks, console errors) and
`network.txt`.

Proof standards:

- Act through the UI (clicks, inputs, keys). Don't call services or set React state directly.
- Shoot before and after the action, and open the screenshots. A passing text check does not show
  that the route line is drawn on water.
- Check `network.txt` for the side effect (graph download, NOAA refetch or no refetch).
- Don't mock NOAA or NWS. Values change with date and tide, so assert relations, not exact numbers.
- Grep `log.txt` for `pageerror`. MapLibre "image could not be loaded" and "Expected value to be of
  type number" warnings come from the basemap style and are expected.

## Cleanup

```sh
.claude/skills/verify/app.sh stop       # same PORT= as start
```

Kills only the server `start` launched and removes `.run/<port>`. Evidence is kept.
The browser closes itself after each drive. Don't `pkill` vite or Chrome.

## Helpers

- `app.sh start|doctor|stop`: server lifecycle.
- `drive.mjs <journey.mjs>`: browser harness, using the skill's own `playwright-core` (`npm ci` here).
