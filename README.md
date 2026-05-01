# MapVX POI Editor

Angular + TypeScript + MapLibre challenge implementation for editing points of interest on a map.

## Features

- Display an OpenStreetMap base map using MapLibre
- Import GeoJSON `FeatureCollection` files
- Accept only valid `Point` features with valid coordinates and required `name` / `category`
- Show a summary of discarded invalid records
- Render imported points on the map
- Add new points by clicking the map
- Select, edit, and delete points
- Enforce a maximum of `50` stored points
- Save the current state to `localStorage`
- Auto-restore the saved state on startup
- Export the current state as a downloadable `.geojson` file
- Clear saved local state and reset the editor

## Environment Requirements

- Node.js `22.x` or newer
- npm `10.x` or newer
- Angular CLI `21.2.9`

You can check your environment with:

```bash
node -v
npm -v
npx ng version
```

## Install, Start, Build

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm start
```

The app runs at [http://localhost:4200](http://localhost:4200).

Create a production build:

```bash
npm run build
```

Run unit tests:

```bash
npm run test -- --run
```

## Architecture Decisions

### 1. Angular standalone components

The app uses Angular standalone components instead of NgModules to keep the structure smaller and easier to follow for a focused coding challenge.

### 2. Service-based state instead of NgRx

`PoiEditorStateService` holds the canonical `FeatureCollection`, current selection, and import summary. A lightweight service + signals approach was chosen over NgRx because the app is small and does not need reducer/action boilerplate.

### 3. Direct MapLibre integration

Map rendering is handled directly with `maplibre-gl` instead of an Angular wrapper. This keeps the map behavior explicit and makes source/layer updates easier to control.

### 4. Canonical GeoJSON state

All flows operate on the same in-memory `FeatureCollection`:

- import updates it
- map rendering reads from it
- add/edit/delete mutate it
- save/export serialize it

This avoids multiple competing data models.

### 5. Dedicated validation/import service

`GeoJsonImportService` is responsible for parsing and validating imported files. This keeps validation rules separate from UI concerns and makes them easy to test.

### 6. Dedicated storage/export services

- `PoiStorageService` handles `localStorage`
- `GeoJsonExportService` handles file download

This keeps browser-specific persistence/export logic out of the component layer.

## Trade-Offs

- A custom service-based store was preferred over a full state-management library for speed and clarity.
- Map points are rendered as MapLibre layers instead of DOM markers for simpler synchronization and better scalability.
- Point creation is implemented by map click, but point dragging was intentionally skipped because it was not required by the MVP.
- The UI is intentionally simple and functional; time was prioritized toward validation, editor behavior, and persistence.

## Project Structure

```text
src/app/
  core/
    export/
    geojson/
    state/
    storage/
  features/
    poi-editor/
      components/
        map-view/
  shared/
    models/
```

## Known Limitations

- The app currently supports only `Point` features, as required by the challenge.
- The editor enforces a maximum of `50` points. Imports above that limit keep the first 50 valid records and discard the rest.
- Search/filter and clustering are not implemented.
- Saved state restore assumes the saved payload is still valid GeoJSON.
- There is no drag-to-move point interaction.
- UI accessibility is basic and could be improved further for keyboard-only workflows.
- There is no backend; persistence is local to the browser only.

## Possible Improvements

- Add search and filtering by `name` and `category`
- Add point clustering for denser datasets
- Improve keyboard navigation and accessibility semantics
- Add toast notifications instead of inline status text
- Add end-to-end tests for import/edit/save/export flows
- Support lines and polygons through a more generic feature editor
- Add drag-to-move point editing

## Notes

- Local persistence key: `poi_editor_state`
- The exported file name is `pois.geojson`
- Maximum stored points: `50`
- Map tiles use OpenStreetMap with attribution kept visible in the UI
