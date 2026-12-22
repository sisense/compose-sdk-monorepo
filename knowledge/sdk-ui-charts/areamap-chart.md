---
type: Module
title: Areamap chart
description: The areamap ChartBuilder, which colours countries or US states by a measure on a Leaflet map whose GeoJSON shapes it loads from the Sisense server and caches.
resource: packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/areamap-chart
tags: [sdk-ui, charts, areamap, map, leaflet, builder]
---

## Purpose

Fills each country (`mapType: 'world'`) or US state (`'usa'`) with a colour derived from a
measure. The query is the regular single query; the area shapes are a second, separate load the
renderer makes from the server's GeoJSON endpoints. Drawn with Leaflet, not Highcharts.

## Entry point

Paths are relative to the `resource` directory.

| What           | Where                                                                                                                                                                   |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Builder        | `areamap-chart-builder.ts#areamapChartBuilder` (on no entry)                                                                                                            |
| Data options   | `data-options/data-options.ts#dataOptionsTranslators`, filed as `areamap` in `CHART_DATA_OPTIONS` ([registry](chart-type-registry.md))                                  |
| Chart data     | `data/areamap-data.ts#getAreamapData`, colouring `data/geo-data-coloring-function.ts#geoDataColoringFunction`; shape `types.ts#AreamapData`                             |
| Design options | `design-options/design-options.ts#areamapDesignOptionsTranslators`                                                                                                      |
| Renderer       | `renderer/areamap.tsx#Areamap`, `#isAreamapProps`; map `renderer/areamap-map.tsx#AreamapMap`                                                                            |
| GeoJSON        | `renderer/use-geo-json.ts#useGeoJson`, `#clearGeoJsonMemoryCache`                                                                                                       |
| Area matching  | `renderer/feature-styles-dictionary.ts#createFeatureStylesDictionary`, synonyms `renderer/alternative-country-names-dictionary.ts#ALTERNATIVE_COUNTRY_NAMES_DICTIONARY` |
| Body           | `packages/sdk-ui/src/domains/widgets/built-in-widgets/areamap/definition.tsx#AreamapChartBody`                                                                          |
| Public         | `AreamapChart` (@public, `packages/sdk-ui/src/public-api/public.ts#AreamapChart`); `AreamapChartDataOptions`, `AreamapStyleOptions`, `AreamapType` @public              |

## Contract

### Builder parts

| Part       | Value                                                                                                                |
| ---------- | -------------------------------------------------------------------------------------------------------------------- |
| `loadData` | `loadDataBySingleQuery` — no override; GeoJSON is loaded by the renderer, not by `loadData`                          |
| `isReady`  | `isRendererDataReady` — data alone; the renderer never reports paint (`../helpers/readiness.ts#isRendererDataReady`) |
| Design     | `{ ...BaseDesignOptions, mapType: styleOptions.mapType \|\| 'world' }`; no `getDefaultStyleOptions`                  |

### Data options

```text
public    { geo: [Column | CalculatedColumn | StyledColumn];  color?: [MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn] }
internal  { geo: StyledColumn;  color?: StyledMeasureColumn }
```

Both slots are one-item tuples; the translator reads index `0`. `isCorrectDataOptions` checks only
that `geo` is an array. Widget slots (`packages/sdk-ui/src/domains/widgets/built-in-widgets/areamap/manifest.ts#areamap`,
Fusion type `map/area`, click-only interactions):

```text
geo     dimension  minItems: 1, maxItems: 1
color   measure    maxItems: 1, cardinality 'optional-tuple', coloringModes single | range | condition
```

### Chart data (`data/areamap-data.ts#getAreamapData`)

One `{ geoName, originalValue, formattedOriginalValue, color? }` per row. Without `color` the
value column falls back to `geo`, and the renderer paints every area with data in palette colour 0. With `color` but no colour format, the default is a 5-step automatic range
(`#defaultAreamapColorOptions`). A missing column throws `errors.requiredColumnMissing`.

### GeoJSON source (`renderer/use-geo-json.ts#getServerLoader`, `packages/sdk-ui/src/infra/api/rest-api.ts#getCountriesGeoJson`, `#getUsaStatesGeoJson`)

```text
world  GET api/v1/geo/geojson/world
usa    GET api/v1/geo/geojson/usa
cache  in-memory Map per key, then localStorage key  geoJson_${mapType}_${serverVersion}
```

On a localStorage miss every `geoJson_${mapType}*` entry is removed first (outdated versions).
The world GeoJSON gets unique ids for features sharing id `'-99'` (`renderer/use-geo-json.ts#fixFeatureIdsForUnrecognizedStates`).

### Errors (i18n keys)

```text
errors.requiredColumnMissing   errors.unsupportedMapType   errors.mapLoadingFailed
```

### Map

Leaflet (`leaflet`, `proj4leaflet`): `world` uses the default projection, `usa` the Albers
equal-area CRS (EPSG code 5070) (`renderer/areamap-map.tsx#createMap`). No tile layer; the container background
is the sea colour. Areas match data by name, case- and space-insensitive, plus country synonyms
on the world map. Antarctica is dropped when it has no data.

### `__mocks__`

`renderer/__mocks__/countries-geo-json.ts` (a world `FeatureCollection`) and
`countries-geo-data.ts` (coloured `GeoDataElement`s) are test fixtures, not Vitest automocks:
`renderer/areamap.test.tsx`, `renderer/areamap-map.test.tsx` and
`packages/sdk-ui/src/domains/widgets/widget-definitions/built-in-definitions.render.test.tsx` import them to stand in
for the server GeoJSON.

## Areamap vs the legacy `scattermap`

| Chart type   | Drawn by                                                                                                                                                             | Geography                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `areamap`    | `Areamap` through `areamapChartBuilder` (restructured)                                                                                                               | server GeoJSON polygons, no tiles                                                                |
| `scattermap` | `Scattermap`, chosen by chart type in `RegularChart` (`packages/sdk-ui/src/domains/visualizations/components/chart/components/scattermap/scattermap.tsx#Scattermap`) | circle markers on tiles from the instance's geo settings; geocodes locations without coordinates |

Both are Leaflet maps and share `map-charts.scss` and `prepareFitBoundsAnimationOptions` from the
scattermap folder; neither converts into the other.

## Invariants and traps

1. `useGeoJson` returns an `error`, but `Areamap` reads only `geoJson`: a failed or unsupported
   load renders an empty fragment and throws nothing (`renderer/areamap.tsx#Areamap`).
2. GeoJSON waits for `app.settings.serverVersion` and a ready REST API; without a Sisense context
   the map never draws.
3. Only `onDataPointClick` is wired; no context menu, no selection
   (`renderer/areamap.tsx#AreamapProps`). `areamap-map.tsx` exports a different type also named
   `AreamapProps`; import from `renderer/index.ts` to get the renderer's.
4. A failed load is dropped from the memory cache so the next mount retries; storage failures
   only warn (`renderer/use-geo-json.ts#loadGeoJson`). Blocked, full and corrupt storage and concurrent mounts are pinned by `renderer/use-geo-json.test.ts`.
5. The chart-data step imports a colour helper from the widgets domain
   (`data/areamap-data.ts#createValueColorOptions`), an upward import from visualizations.

## Related

- [ChartBuilder contract](chart-builder.md) - the four builder parts
- [Render pipeline](render-pipeline.md) - readiness without a paint signal
- [Chart component and chart bodies](chart-component.md) - the legacy renderers' branch
- [Built-in widgets](../sdk-ui-widgets/built-in-widgets.md) - the `areamap` manifest
