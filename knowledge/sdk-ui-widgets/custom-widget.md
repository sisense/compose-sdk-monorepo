---
type: Component
title: CustomWidget
description: The host component that renders a custom (plugin or legacy-registered) widget type, resolves its body from the widget definition registry, maps widget props to the plugin visualization contract, and adds CSV and Excel download to its header.
resource: packages/sdk-ui/src/domains/widgets/components/custom-widget
tags: [sdk-ui, widgets, component, custom-widget, plugins]
---

## Purpose

`CustomWidget` is the host for every widget whose `widgetType` is `'custom'`: it looks up the body component registered for `customWidgetType`, wraps it in the standard widget container and header, and feeds it props shaped as `CustomVisualizationProps`. Callers reach it through `Widget`; plugin authors see only the body contract.

## Entry point

Paths are relative to `packages/sdk-ui/src/domains/widgets/components/custom-widget/`.

| What           | Where                                                                                                                                                                                                                 |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component      | `CustomWidget` — `custom-widget.tsx#CustomWidget` (not exported from the package; rendered by `CommonWidget` as the `custom` family host, `../common-widget/common-widget.tsx#FAMILY_HOSTS`)                          |
| Props          | `CustomWidgetProps` (`@public`, `public-api/public.ts#CustomWidgetProps`) — `types.ts#CustomWidgetProps`; `onChange` is `@internal` (`types.ts#onChange`)                                                             |
| Body props     | `CustomBodyProps` `custom-body-props.ts#CustomBodyProps`, `#CustomBodyHostState`, `#toCustomBodyProps`, `#neutralCustomBodyHostState` — `custom-body-props.ts` (not exported)                                         |
| CSV download   | `useCustomWidgetCsvDownload` — `use-custom-widget-csv-download.ts#useCustomWidgetCsvDownload` (not exported)                                                                                                          |
| Excel download | `useCustomWidgetExcelDownload` — `use-custom-widget-excel-download.ts#useCustomWidgetExcelDownload` (not exported)                                                                                                    |
| Body contract  | `CustomVisualizationProps` `widget-plugins/types.ts#CustomVisualizationProps`, `#VisualizationStateUpdate` (`@beta`, `public-api/beta.ts#WidgetPlugin`) — `packages/sdk-ui/src/infra/plugins/widget-plugins/types.ts` |
| Type guard     | `isCustomWidgetProps` (`@internal` and `@sisenseInternal`, `internal.ts#isCustomWidgetProps`, `sisense-internal.ts#isCustomWidgetProps`) — `../widget-by-id/utils.ts#isCustomWidgetProps`                             |

## Contract

### Type to body resolution

```text
customWidgetType: 'histogramwidget'
  → customWidgetKey(...)            = 'custom:histogramwidget'      widget-identity/widget-key.ts#customWidgetKey
  → useCustomWidgetDefinition(key)  = ErasedWidgetDefinition | undefined
                                                widget-definitions/use-custom-widget-definition.ts#useCustomWidgetDefinition
  → definition.visualization.Component          custom-widget.tsx#bodyComponent
  → withErrorBoundary({ componentName: 'CustomVisualization' })(widgetBodyAs<CustomBodyProps>(body))
                                                custom-widget.tsx#CustomVisualizationWithErrorBoundary
```

Definitions reach the registry from three sources (`WidgetDefinitionSource`, `widget-definitions/widget-definition-registry.ts#WidgetDefinitionSource`); at runtime `'plugin'` shadows `'legacy'` (`#RUNTIME_TIERS_BY_PRECEDENCE`):

| Source       | Writer                                                                                                                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `'internal'` | static SDK-shipped definitions, the tabber (`custom:tabber-buttons`) included — `widget-definitions/built-in-definitions.ts#BUILT_IN_WIDGET_DEFINITIONS`                                                                                                                                    |
| `'plugin'`   | `toWidgetDefinition` — `packages/sdk-ui/src/infra/plugins/widget-plugins/to-widget-definition.ts#toWidgetDefinition`; `widgetType: 'custom'` and `customWidgetType` from the name; abilities from `resolvePluginAbilities`                                                                  |
| `'legacy'`   | `useCustomWidgets().registerCustomWidget` (`@public`) → `toLegacyWidgetDefinition` — `infra/plugins/widget-plugins/to-legacy-widget-definition.ts#toLegacyWidgetDefinition`; `PLUGIN_ABILITY_DEFAULTS`, display name = type name, `widgetType: 'custom'` and `customWidgetType` = type name |

Registry tiers, shadowing and the provider are documented in [Widget definitions](./widget-definitions.md).

No definition under the key renders an `ErrorBoundaryBox` with:

```text
customWidgets.registerPrompt
'Unknown custom widget type: {{customWidgetType}}. Please register this custom widget.'
```

### Body props (`toCustomBodyProps`, `custom-body-props.ts#toCustomBodyProps`)

| Body prop                                                            | Value                                                                                     |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| every widget prop except `description`, `onChange`                   | passed through as is (`customWidgetType`, `title`, `id`, `config`, `customOptions`, …)    |
| `dataSource`                                                         | `widgetProps.dataSource ?? app.defaultDataSource` (`custom-widget.tsx#dataSource`)        |
| `styleOptions.width` / `.height`                                     | the measured body size from `DynamicSizeContainer`; overrides the widget's own values     |
| `onChange`                                                           | present only when the widget has an `onChange`; the host adapter, not the widget callback |
| `onDataPointClick`, `onDataPointContextMenu`, `onDataPointsSelected` | present only when defined on the widget                                                   |
| `description`                                                        | present only when truthy; kept for legacy-registered widgets                              |

The adapter turns the plugin's `VisualizationStateUpdate` (`{ styleOptions?, customOptions? }`, deep-partial) into a widget change event (`custom-widget.tsx#handleVisualizationStateChange`):

```text
{ type: 'visualizationState/changed'; payload: VisualizationStateUpdate }
{ type: 'title/changed'; payload: { title: string } }       from the header title editor
```

`CustomWidgetChangeEvent` is declared at `packages/sdk-ui/src/domains/widgets/change-events.ts#CustomWidgetChangeEvent` and is not exported from the package.

### Downloads

| Aspect       | CSV (`use-custom-widget-csv-download.ts`)                                                                                                               | Excel (`use-custom-widget-excel-download.ts`)                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Gate         | `config.actions.downloadCsv.enabled` and ≥ 1 dimension or measure (`use-custom-widget-csv-download.ts#isCsvDownloadEnabled`)                            | `config.actions.downloadExcel.enabled` and ≥ 1 dimension or measure (`use-custom-widget-excel-download.ts#isExcelDownloadEnabled`)    |
| Columns from | `extractDimensionsAndMeasures(dataOptions)` (`infra/contexts/custom-widgets-provider/use-execute-custom-widget-query.tsx#extractDimensionsAndMeasures`) | local `extractDimensionsAndMeasuresForExcelExport` (`use-custom-widget-excel-download.ts#extractDimensionsAndMeasuresForExcelExport`) |
| Query        | `useCsvQueryFileLoader().execute` with `filters`, `highlights`                                                                                          | `useExcelQueryFileLoader().execute` with `filters`, `ungroup: false`, `mergeRows`, `widgetType`, `widgetId`, `widgetTitle`            |
| File name    | `${title}.csv`                                                                                                                                          | `${title}.xlsx`                                                                                                                       |
| Menu hook    | `useWithCsvDownloadMenuItem`                                                                                                                            | `useWithExcelDownloadMenuItem`                                                                                                        |

Header menu ids (`WidgetHeaderMenuTargets`, `shared/widget-header/widget-header-menu-targets.ts#WidgetHeaderMenuTargets`):

```text
widget-header-menu-download
widget-header-menu-download-csv
widget-header-menu-download-excel
widget-header-menu-download-excel-repeat-rows   → mergeRows: false
widget-header-menu-download-excel-merge-rows    → mergeRows: true
```

## How it connects

- Header chain, in order (`custom-widget.tsx#CustomWidget`): CSV (seeds from `config.header`) → Excel → `useWidgetHeaderTitle` → `useWidgetHeaderInfoButton` → `useWidgetHeaderMenu`. The menu hooks and loaders are shared with chart and pivot widgets; see [Widget header](./widget-header.md).
- Default size is the definition's `abilities.layout.defaultSize` through `abilitiesOfKey(widgetKey, registry)` (`widget-identity/abilities.ts#abilitiesOfKey`); an unregistered type gets `UNKNOWN_WIDGET_ABILITIES` (`widget-identity/ability-defaults.ts#UNKNOWN_WIDGET_ABILITIES`). See [Widget identity](./widget-identity.md).
- In a dashboard, the dashboard's download flags are copied into `config.actions.download*`, and the custom persistence strategy wraps `onChange` to persist `visualizationState/changed`; see [Widget actions](../sdk-ui-dashboarding/widget-actions.md).
- Common filters connect a custom widget by its declared abilities; see [Common filters](../sdk-ui-dashboarding/common-filters.md).
- Readiness: the widget's `onReady` (`@internal`, `types.ts#onReady`) reaches the body as `CustomVisualizationProps.onReady` (`@sisenseInternal`, `infra/plugins/widget-plugins/types.ts#onReady`) only when the registered definition declares `abilities.signalsReady` (`custom-widget.tsx#onReady`). A plugin that declares it calls back after its first completed render and again after each change that produces a new completed state — not on every render — its no-data state and the error states it renders itself included; an error it throws reaches this host's boundary and becomes `onError` instead; see [Widget identity](./widget-identity.md).
- A plugin body runs its own query with `useExecuteCustomWidgetQuery` (`@public`, `public-api/public.ts#useExecuteCustomWidgetQuery`); the host runs none.
- Fusion DTO ↔ `CustomWidgetProps`, the tabber's `'WidgetsTabber'` ↔ `'tabber-buttons'` mapping included: [WidgetModel](./widget-model.md) and [WidgetById and Fusion widget translation](./widget-by-id.md).

## Invariants and traps

1. `useCustomWidgetDefinition` and `useWidgetDefinitionRegistry` throw without a `WidgetDefinitionRegistryProvider` ancestor (`widget-definitions/use-custom-widget-definition.ts#useCustomWidgetDefinition`); `CustomWidget` cannot render outside `SisenseContextProvider` or `CustomPluginContextProvider`.
2. The error-boundary wrapper is memoized on the body component, not on the definition or the registry (`custom-widget.tsx#CustomVisualizationWithErrorBoundary`). A re-registration of the same component must not remount the body or reset its boundary; keep that memo key.
3. The body's `onChange` is absent in standalone use (`custom-body-props.ts#toCustomBodyProps`). A plugin treats `onChange` as optional and keeps its state locally when it is missing.
4. The body's `onChange` never is the widget's `onChange`: the widget channel carries change events, the plugin channel carries `VisualizationStateUpdate`. Passing the widget callback straight through breaks the dashboard's persistence strategy and title persistence.
5. A definition registered after first render still gets its body: the registry view changes with its contents and `useCustomWidgetDefinition` is a plain lookup on every render. Do not memoize the lookup on the registry.
6. A download item needs both the flag and data: a custom widget whose `dataOptions` hold no dimension and no measure offers neither item even when the flag is on.
7. Excel ignores `highlights`; CSV sends them. `filters` enter the Excel query at click time and stay out of the memoized params (`use-custom-widget-excel-download.ts#excelQueryParams`).
8. Deviation: the Excel hook duplicates the dimension/measure extraction that the CSV hook imports from `infra/contexts/custom-widgets-provider`; a change to one walker needs the other.
9. The widget's `onReady` never reaches the body through the props spread: `toCustomBodyProps` destructures it out and takes it from the host state instead (`custom-body-props.ts#toCustomBodyProps`), which is where the ability gate is applied. A body outside a host gets none (`neutralCustomBodyHostState`, `#neutralCustomBodyHostState`).
10. `neutralCustomBodyHostState` exists for rendering a body outside a host (previews): no-op handlers and no app default data source. Its only caller is the metadata inspector demo (`packages/sdk-ui/src/__demo__/pages/widgets/widget-metadata-inspector-demo/body-props.ts#neutralCustomBodyHostState`).

## Related

- [Widget definitions](./widget-definitions.md) - registry tiers and the definition shape
- [Widget identity](./widget-identity.md) - `customWidgetKey`, abilities, official plugin widgets
- [Widget](./widget-component.md) - dispatcher and the change-event union
- [Widget header](./widget-header.md) - download menu items and shared loaders
- [Built-in widgets](./built-in-widgets.md) - the SDK-shipped tabber rendered through this host
- [Widget actions](../sdk-ui-dashboarding/widget-actions.md) - download flags, custom persistence strategy
