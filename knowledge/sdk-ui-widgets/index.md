# sdk-ui widgets

Descriptive map of `packages/sdk-ui/src/domains/widgets` — the widget layer of `@sisense/sdk-ui`:
the `Widget` component and its per-family components, the Fusion widget model and its
translation to props, the widget type system (keys, abilities, definitions, metadata, built-in
manifests), and the shared header. One concept doc per subsystem; start with the overview.

## Orientation

- [Widgets overview](overview.md) - Domain purpose, module map, public-API levels, cross-cutting invariants.

## Components

- [Widget, CommonWidget and change events](widget-component.md) - `WidgetProps` union, dispatch by widget type, `onChange` event union, the small text, narrative and tabber widgets.
- [ChartWidget](chart-widget.md) - Chart body props, drilldown wrapper, narrative, CSV/Excel downloads.
- [PivotTableWidget](pivot-table-widget.md) - Pivot body props, pivot drilldown, downloads.
- [FilterWidget](filter-widget.md) - Setup, dropdown and chips controls, time frame, dimension restriction, theme.
- [CustomWidget](custom-widget.md) - Custom body props, definition lookup, downloads.
- [Widget header, menu and header features](widget-header.md) - Header targets and slots, item resolution, menu, download menu items, chart-table toggle, shared hooks and helpers.

## Model and Fusion translation

- [WidgetById and Fusion widget translation](widget-by-id.md) - Fetch path, the `translate-*` functions from widget DTO to props, scroller-location save.
- [WidgetModel and translator](widget-model.md) - `WidgetModel`, `getWidgetModel`, `widgetModelTranslator`, tabber processing, DTO panels.

## Widget type system

- [Widget keys, abilities and descriptors](widget-identity.md) - `WidgetKey` families, abilities and defaults, Fusion-type mapping, official plugin descriptors.
- [Widget definition registry](widget-definitions.md) - `WidgetDefinition`, the registry and its root and view contexts, definition erasure.
- [Widget metadata schema](widget-metadata.md) - `WidgetMetadata`, data-panel config, conditions, settings, slot presets.
- [Built-in widget manifests](built-in-widgets.md) - The static manifest table, per-type layout, how to add a built-in widget.
- [Widget JSON Schemas](widget-schemas.md) - The `widget-schemas` entry: generated style option schemas, composed data options schemas, the build-time generator and its drift check.
