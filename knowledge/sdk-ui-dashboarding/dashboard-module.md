---
type: Module
title: Dashboard module
description: The built-in `dashboard` module — a registry of `DashboardCustomization` middlewares that other modules contribute to and that `useComposedDashboard` applies to every dashboard's props, handing each the dashboard's DashboardController.
resource: packages/sdk-ui/src/domains/dashboarding/dashboard-module
tags: [sdk-ui, dashboarding, module]
---

## Purpose

`DashboardModule` declares one API field, `customizations`, so that independently shipped modules can rewrite `DashboardProps` (inject header items, change config, add widgets through the `DashboardController` they receive) without touching dashboard code. It is registered automatically by `SisenseContextProvider`; contributors only need to `require` it and list their middleware under `integrations.dashboard.customizations`.

## Entry point

| What                                      | Where                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Name                                      | `DASHBOARD_MODULE_NAME = 'dashboard'` (not exported) — `packages/sdk-ui/src/domains/dashboarding/dashboard-module/dashboard-module.ts#DASHBOARD_MODULE_NAME`                                                                                                                                                                                                                                                                                                                                                                                            |
| Module (@sisenseInternal)                 | `DashboardModule: Module<DashboardModuleApiDefinition>` — `dashboard-module.ts#DashboardModule`; `modules/sisense-internal/public-api/sisense-internal.ts#DashboardModule`                                                                                                                                                                                                                                                                                                                                                                              |
| API schema (not exported)                 | `DashboardModuleApiDefinition` — `dashboard-module.ts#DashboardModuleApiDefinition`                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Contributor contract (@sisenseInternal)   | `DashboardModuleApi = ApiContract<DashboardModuleApiDefinition>` — `dashboard-module.ts#DashboardModuleApi`; `sisense-internal.ts#DashboardModuleApi`                                                                                                                                                                                                                                                                                                                                                                                                   |
| Middleware type (@sisenseInternal)        | `DashboardCustomization` — `dashboard-module/types.ts#DashboardCustomization`; `sisense-internal.ts#DashboardCustomization`                                                                                                                                                                                                                                                                                                                                                                                                                             |
| State API (@sisenseInternal, @deprecated) | `DashboardStateApi` — `dashboard-module/types.ts#DashboardStateApi`; `sisense-internal.ts#DashboardStateApi`                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Apply site                                | `useModuleApiRegistry(DashboardModule, 'customizations')` → `reduce` — `packages/sdk-ui/src/domains/dashboarding/use-composed-dashboard.tsx#customizedDashboard`                                                                                                                                                                                                                                                                                                                                                                                        |
| Auto-registration                         | `[DashboardModule, QueryModule, ...(modules ?? [])]` — `packages/sdk-ui/src/infra/contexts/sisense-context/sisense-context-tree.tsx#modulesWithDefaults`, `<ModuleProvider>` `#ModuleProvider`, rendered by `SisenseContextProvider` with or without a `client`; the Angular/Vue bridge passes only an inline `[DashboardModule]`, so its registry holds `CoreModule` and `DashboardModule` (no `QueryModule`, no host modules) — `packages/sdk-ui/src/infra/contexts/sisense-context/custom-sisense-context-provider.tsx#CustomSisenseContextProvider` |
| Generic module system                     | `packages/sdk-ui/src/infra/modules` — `Module` (`infra/modules/types.ts#Module`, @beta), `ApiField` (`#ApiField`), `ApiContract` (`#ApiContract`, not exported), `buildModuleGraph` (`build-module-graph.ts#buildModuleGraph`), `buildModuleRegistry` (`build-module-registry.ts#buildModuleRegistry`), `useModuleApiRegistry` (`modules-context.tsx#useModuleApiRegistry`, @alpha), `ModuleProvider` (`module-provider.tsx#ModuleProvider`)                                                                                                            |

## Contract

### Registry (`dashboard-module.ts#DashboardModule`, verbatim)

```ts
export const DashboardModule: Module<DashboardModuleApiDefinition> = {
  name: DASHBOARD_MODULE_NAME,
  version: __PACKAGE_VERSION__,
  api: {
    customizations: {
      createRegistry: () => [],
      register: (newCustomizations, registry) => {
        registry.push(...newCustomizations);
      },
    },
  },
};
```

`customizations: ApiField<DashboardCustomization[], DashboardCustomization[]>` (`#customizations`) — the registry is a flat array, contributions are concatenated in topological module order (`build-module-registry.ts#applyIntegrations`).

### Middleware (`dashboard-module/types.ts`)

```ts
type DashboardCustomization = (
  dashboard: Readonly<DashboardProps>,
  controller: DashboardController,
) => DashboardProps;

/** @deprecated Use DashboardController; customizations receive it as their second argument. */
type DashboardStateApi = Pick<DashboardController, 'addWidget' | 'setFilters' | 'setWidgetsLayout'>;
```

The second argument is the dashboard's `DashboardController` — "stable for the dashboard's lifetime, for reading and changing its state" (`#DashboardCustomization`); see [Dashboard store and DashboardController](./dashboard-controller.md). Code typed against `DashboardStateApi` keeps compiling, but its methods now return promises: `addWidget` resolves `{ widgetId }` (the persisted id) and rejects with `DashboardControllerError` `code: 'persistenceFailed'` instead of logging, so callers add `.catch` (the demo modules do). Required properties: pure with respect to `dashboard` and idempotent, "since they are re-applied on every render" (`#DashboardCustomization`).

### Contributing module

```ts
const myModule: Module = {
  name: 'my-feature',
  version: '1.0.0',
  requires: ['dashboard'],                                      // mandatory, or boot throws
  integrations: { dashboard: { customizations: [myCustomization] } },
};
<SisenseContextProvider modules={[myModule]} … />              // DashboardModule is already there
```

Shape taken from the `Module` TSDoc example (`infra/modules/types.ts#Module`) and the demo modules under `packages/sdk-ui/src/__demo__/pages/dashboards/dashboard-module-demo/modules/`. The canonical header-item customization is `withHeaderItem(item)(dashboard)` (`dashboard-helpers.ts#withHeaderItem`) — see [Dashboard header](./dashboard-header.md).

### How `Dashboard` applies customizations

1. `useComposedDashboardInternal` assembles `composedDashboard` from the store document after the whole widget pipeline (`dashboarding/use-composed-dashboard.tsx#composedDashboard`).
2. `customizations.reduce((current, customize) => customize(current, controller), composedDashboard)`, each call in `try/catch`; a throw is `console.error`-ed and that middleware's output discarded (`#composedDashboard`).
3. `Dashboard` renders from the customized result: `config` and `styleOptions` → theme and container config (`dashboarding/dashboard.tsx#Dashboard`), `header` → `headerConfig` (`#headerConfig`), `title`, `widgets`, `layoutOptions`, `filters` (`#filters`).

## How it connects

- The controller comes from the dashboard runtime that [useComposedDashboard](./composed-dashboard.md) creates or reuses (`dashboarding/use-composed-dashboard.tsx#useComposedDashboardInternal`); the same instance is returned as `controller` and announced through `onControllerReady`. `controller.addWidget` resolves a missing data source with the widget registry (`getWidgetRegistry`, so `data: 'none'` widgets get none) and persists through the [persistence manager](./persistence-manager.md) when one is configured, before committing.
- `ModuleProvider` builds one registry per provider instance (`buildModuleRegistry`, fresh `createRegistry` each build, `build-module-registry.ts#createModulesApiRegistry`) and exposes it via `ModulesContext` (`module-provider.tsx#ModuleProvider`).
- Graph validation at boot (`build-module-graph.ts`): `includes` flattened and deduped by name (`#flattenModules`), hard `requires` must exist and satisfy `requiredVersion` (`#requiredVersion`), every `integrations` target must be in `requires` (`#requires`) and name a known `api` field (`#validateIntegrations`), topological sort rejects cycles (`#topologicallySort`).
- `CoreModule` (`infra/modules/core-module.ts#CoreModule`) is the sibling producer: its `providers` field mounts React providers; `DashboardModule` is the second built-in producer.

## Invariants and traps

1. Only `SisenseContextProvider` / `CustomSisenseContextProvider` register `DashboardModule`; under a bare `ModuleProvider` without it, `useModuleApiRegistry(DashboardModule, 'customizations')` throws `"dashboard" is not registered…` (`modules-context.tsx#useModuleApiRegistry`), which breaks every `Dashboard`.
2. `version` is `__PACKAGE_VERSION__` (`dashboard-module.ts#version`): two bundled copies of sdk-ui at different versions registering `'dashboard'` throw `Conflicting versions` at boot (`build-module-graph.ts#visit`).
3. The `modules` prop is memoized by reference (`sisense-context/sisense-context-tree.tsx#modulesWithDefaults`, `module-provider.tsx#ModuleProvider`); an inline array literal rebuilds the registry and re-runs every `register` on each render — hoist or memoize it. `CustomSisenseContextProvider` itself passes an inline `[DashboardModule]`, so under the Angular and Vue wrappers the registry is rebuilt on every render of the bridge (`packages/sdk-ui/src/infra/contexts/sisense-context/custom-sisense-context-provider.tsx#CustomSisenseContextProvider`).
4. Customizations run every render, un-memoized, after all other transforms (`dashboarding/use-composed-dashboard.tsx#customizedDashboard`): each render starts again from the composed dashboard, so a pure customization appends its header item once per render; it duplicates only when its input already holds the item (the host's own config, or another customization that adds it), so append with an id check; mutating `dashboard` in place leaks into the host's props because `composedDashboard` spreads `initialDashboard` shallowly (`#composedDashboard`).
5. Config changes made by a customization do not feed back into the hook's own gating (duplicate/rename/download/convert-filter-to-widget read `initialDashboard.config`, `#config`); they affect only what `Dashboard` renders.
6. Both `controller.setWidgetsLayout` and `addWidget` work on the pre-tabber layout of the store, so tabbers keep deriving from it; a customization must not call controller methods during render (only from later user interaction), since every call commits and re-renders.
7. Every exported symbol here is `@sisenseInternal` (stripped from public docs); the generic `Module` / `ModuleRequirement` types are `@beta` (`public-api/beta.ts#Module`) and `useModuleApiRegistry` is `@alpha` (`public-api/alpha.ts#useModuleApiRegistry`) — a third party can write a module today but cannot type its customization without the `@sisense/sdk-ui/sisense-internal` entry point.

## Related

- [useComposedDashboard](./composed-dashboard.md) - the apply site
- [Dashboard store and DashboardController](./dashboard-controller.md) - the controller customizations receive
- [Dashboard header](./dashboard-header.md) - `withHeaderItem`, the usual customization payload
- [Dashboard and DashboardById](./dashboard-components.md) - how the customized props are rendered
- [Persistence manager](./persistence-manager.md) - what `controller.addWidget` calls when persistence is on
- [Monorepo architecture](../architecture/overview.md) - package layering the module system sits in
