# CLAUDE.md

## Project overview

Navigator is a serverless, tide-aware float planner for rowers and paddlers, currently scoped to NYC waters (Village Community Boathouse and other NYC boathouses). Live at https://navigator.seanc.how.

Users place waypoints on a MapLibre map, choose a departure date and time, vessel type, and average speed, and get a route with distance and duration adjusted for tidal currents (NOAA) and wind (NWS).

## Architecture

- **`navigator_offline/`** (Rust): builds the water graph offline from an OSM `.pbf` extract, clipped to `NYC_bounds.geojson`. It rasterizes water polygons and buffered waterway lines into a ~50m grid, computes shore distance per cell with a BFS distance transform, and writes 8-connected nodes and edges to `graph.bin` using bincode. The `filter` and `dump_graph` binaries are helpers.
- **`navigator_common/`** (Rust): shared `Node`, `Edge`, and `Graph` types.
- **`navigator_core/`** (Rust → WASM): `find_route` embeds `graph.bin`, snaps start and end to the nearest nodes, and runs A* with a haversine heuristic and a shore-proximity penalty. It's built with wasm-pack into `navigator_core/pkg`, which the frontend imports as a local package.
- **`src/workers/navigator.worker.ts`**: runs `find_route` off the main thread and smooths the grid path with a sliding-window average.
- **`src/services/`**:
  - `noaa.ts` fetches current stations and predictions.
  - `nws.ts` fetches wind forecasts.
  - `tidalRoute.ts` splits the fetch step (`fetchTidalData`, which caches results) from the pure recompute step (`recomputeTidalRoute`, which does per-segment current and wind math with no API calls).
- **`src/pages/MapView/`**: the map UI and `RouteInfo` panel.

## Commands

- `npm run dev` starts the dev server, and `npm run build` type-checks and builds.
- `npm run lint` runs ESLint.
- `cargo run -p navigator_offline -- <file.osm.pbf> <graph.bin>` rebuilds the graph. It reads `NYC_bounds.geojson` from the working directory.
- After changing `navigator_core`, rebuild the WASM package into `navigator_core/pkg` with wasm-pack.

## Planned changes

Work through these in order.


### 1. Smaller accuracy improvements

- **Current interpolation:** interpolate currents between the nearest few stations (for example inverse-distance weighting) instead of snapping each segment to the single nearest station. Currents change quickly around places like Hell Gate.
- **Route simplification:** `simplifyRoute` steps by index, so long straight runs and tight turns get equal weight. Simplify by distance or use Douglas-Peucker instead.

### Later: float plan filing

Let a crew submit its planned route, departure, and expected return to the club, and send overdue alerts if the crew doesn't check back in. This needs a backend, so it's out of scope for the serverless version.

## Out of scope

Non-tidal rivers (for example the Chattahoochee). These are driven by gauge flow and dam releases, not harmonic current predictions, so they'd need a different model with little code reuse.