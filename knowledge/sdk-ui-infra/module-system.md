---
type: Module
title: Module system
description: The generic extension mechanism of sdk-ui — named, versioned `Module` objects that declare API registries (`api`) and contribute to other modules' registries (`integrations`), validated into a dependency graph and exposed per provider through `ModuleProvider` and `useModuleApiRegistry`.
resource: packages/sdk-ui/src/infra/modules
tags: [sdk-ui, infra, module, extension-point]
---

## Purpose

A module is a plain object that names a feature, declares registries other modules may write to (`api`), and writes into registries it depends on (`integrations`). `ModuleProvider` validates the set once per `modules` reference, builds one isolated registry store, and lets components read a producer's registry with `useModuleApiRegistry`. It is how independently shipped features plug into the dashboard (`customizations`) and the root provider tree (`providers`) without the host importing them.

## Entry point

| What                                              | Where                                                                                                    | API level                                                                                          |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `Module<TSchema>`                                 | `packages/sdk-ui/src/infra/modules/types.ts#Module`                                                      | @beta (`packages/sdk-ui/src/public-api/beta.ts#Module`)                                            |
| `ModuleRequirement`                               | `infra/modules/types.ts#ModuleRequirement`                                                               | @beta (`public-api/beta.ts#ModuleRequirement`)                                                     |
| `ApiField`, `ApiSchema`, `ApiContract`            | `infra/modules/types.ts#ApiField`, `#ApiSchema`, `#ApiContract` (also `#RegistryOf`, `#ValueOf`)         | not exported                                                                                       |
| `buildModuleGraph`                                | `infra/modules/build-module-graph.ts#buildModuleGraph`                                                   | not exported                                                                                       |
| `buildModuleRegistry`                             | `infra/modules/build-module-registry.ts#buildModuleRegistry` (`#ModulesApiRegistry`, `#ModulesRegistry`) | not exported                                                                                       |
| `ModuleProvider`                                  | `infra/modules/module-provider.tsx#ModuleProvider`                                                       | not exported (rendered by the Sisense context providers)                                           |
| `ModulesContext`, `useModuleApiRegistry`          | `infra/modules/modules-context.tsx#ModulesContext`, `#useModuleApiRegistry`                              | context not exported; hook @alpha (`packages/sdk-ui/src/public-api/alpha.ts#useModuleApiRegistry`) |
| `CoreModule`, `CORE_MODULE_NAME`, `CoreModuleApi` | `infra/modules/core-module.ts#CoreModule`, `#CORE_MODULE_NAME`, `#CoreModuleApi`                         | not exported                                                                                       |
| `CoreModuleProvidersTree`                         | `infra/modules/core-module-providers-tree.tsx#CoreModuleProvidersTree`                                   | not exported                                                                                       |
| `modules` prop                                    | `packages/sdk-ui/src/props.tsx#modules` on `SisenseContextProviderProps`                                 | @beta                                                                                              |

## Contract

### Shapes (`infra/modules/types.ts`)

- `Module`: `name` (unique id), `version` (semver), `requires?: ModuleRequirement[]`, `includes?: Module[]` (shipped with it), `integrations?: Record<targetName, Record<fieldName, value>>`, `api?: TSchema`.
- `ModuleRequirement`: `'name'` or `{ name, optional?, requiredVersion? }`. A string or `optional` unset is a hard requirement; `optional: true` drops contributions when the target is missing or version-incompatible.
- `ApiField<TValue, TRegistry>`: `createRegistry(): TRegistry` and `register(value, registry, fromModule): void` — the producer owns the registry shape (array, map, anything).
- `ApiContract<TSchema>` turns a producer schema into the consumer-facing type: every field optional, typed as its contribution value (`CoreModuleApi = ApiContract<CoreModuleApiDefinition>`).

### Known modules

| Module            | `name`        | `api` fields                               | Registered by                                                                                                                                                                                                                                                                                                                             |
| ----------------- | ------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CoreModule`      | `'core'`      | `providers: ComponentType<{children}>[]`   | `buildModuleRegistry` itself, always (`infra/modules/build-module-registry.ts#buildModuleRegistry`)                                                                                                                                                                                                                                       |
| `DashboardModule` | `'dashboard'` | `customizations: DashboardCustomization[]` | both Sisense context providers — see [Dashboard module](../sdk-ui-dashboarding/dashboard-module.md)                                                                                                                                                                                                                                       |
| `QueryModule`     | `'query'`     | none, no `requires`                        | `SisenseContextProvider` (`packages/sdk-ui/src/infra/contexts/sisense-context/sisense-context-tree.tsx#modulesWithDefaults`); @alpha from the `@sisense/sdk-ui/query` entry (`packages/sdk-ui/src/modules/query/public-api/alpha.ts#QueryModule`, `packages/sdk-ui/src/domains/query-execution/query-module/query-module.ts#QueryModule`) |

All three use `version: __PACKAGE_VERSION__`. The only other `Module` objects in sdk-ui are the demo modules under `packages/sdk-ui/src/__demo__/pages/dashboards/dashboard-module-demo/modules/`.

### Boot errors (`build-module-graph.ts`, verbatim templates)

```text
[Module] Conflicting versions for "${module.name}": "${existing.version}" vs "${module.version}".
[Module] "${module.name}" requires "${requirement.name}", but it is not registered.
[Module] "${module.name}" requires "${requirement.name}" version ${requirement.requiredVersion}, but registered version is "${target.version}".
[Module] "${module.name}" has integrations to "${targetName}" but does not declare it in "requires".
[Module] "${module.name}" integration to "${targetName}" must be an object.
[Module] "${module.name}" contributes to unknown field "${fieldName}" of "${targetName}".
[Module] Circular dependency detected: ${[...path, entry.module.name].join(' → ')}.
```

### Hook errors (`infra/modules/modules-context.tsx#useModuleApiRegistry`, verbatim)

```text
[Module] useModuleApiRegistry must be used inside a ModuleProvider.
[Module] "${module.name}" is not registered in this provider, or it does not declare an api field "${field}".
```

### Build order

1. `buildModuleRegistry(modules)` prepends `CoreModule` and calls `buildModuleGraph([CoreModule, ...modules])` (`infra/modules/build-module-registry.ts#buildModuleRegistry`).
2. `flattenModules` expands `includes` recursively, dedupes by `name`; same object or same `version` is skipped, a different `version` throws (`infra/modules/build-module-graph.ts#flattenModules`).
3. First pass checks every requirement's presence and `requiredVersion` (prerelease suffix stripped before `semver.satisfies`, `#normalizeSdkVersion`), recording soft misses in `missingOptionalTargets` (`#validateRequirement`).
4. Second pass checks each `integrations` key is in `requires`, skips soft misses, then requires an object whose every key is a field of the target's `api` (`#validateIntegrations`).
5. `topologicallySort` puts each module after its requirements, throwing on a cycle (`#topologicallySort`).
6. `createModulesApiRegistry` calls each `createRegistry` exactly once, keyed `` `${moduleName}.${fieldName}` `` (`build-module-registry.ts#createModulesApiRegistry`, `#registryKey`).
7. `applyIntegrations` calls `register(value, registry, fromModule)` per contributed field, in topological order (`#applyIntegrations`).

## How it connects

- `ModuleProvider` memoizes `buildModuleRegistry(modules)` on the `modules` reference, provides the `apiRegistry` on `ModulesContext`, and wraps children in `CoreModuleProvidersTree` (`infra/modules/module-provider.tsx#ModuleProvider`).
- `CoreModuleProvidersTree` reads `useModuleApiRegistry(CoreModule, 'providers')` and nests them with `reduceRight`, so the first registered provider is the outermost (`infra/modules/core-module-providers-tree.tsx#CoreModuleProvidersTree`).
- `SisenseContextProvider` renders `<ModuleProvider modules={modulesWithDefaults}>`, where `modulesWithDefaults = [DashboardModule, QueryModule, ...(modules ?? [])]` is memoized on the `modules` reference, inside its query client provider and around `PluginRegistryMount` (`packages/sdk-ui/src/infra/contexts/sisense-context/sisense-context-tree.tsx#SisenseContextTree`); see [Sisense context providers](./sisense-context.md).
- `CustomSisenseContextProvider` (the Angular/Vue connector) renders `<ModuleProvider modules={[DashboardModule]}>` only, so its registry holds `core` and `dashboard` (`packages/sdk-ui/src/infra/contexts/sisense-context/custom-sisense-context-provider.tsx#CustomSisenseContextProvider`). The wrappers drop the prop: `Omit<SisenseContextProviderProps, 'modules' | 'client'>` (`packages/sdk-ui-angular/src/lib/services/sisense-context.service.ts#SisenseContextConfig`, `packages/sdk-ui-vue/src/providers/sisense-context-provider/sisense-context-provider.tsx#SisenseContextProviderProps`).
- The only production `useModuleApiRegistry` callers are `CoreModuleProvidersTree` and `useComposedDashboardInternal` (`packages/sdk-ui/src/domains/dashboarding/use-composed-dashboard.tsx#customizations`).

## Invariants and traps

1. Every `integrations` target must be listed in `requires`, even an optional one; otherwise boot throws (`build-module-graph.ts#validateIntegrations`). This is what makes contributions to an absent optional module safe to drop.
2. `CoreModule` is always added by `buildModuleRegistry`; listing it again is harmless (same object, `flattenModules` returns early), but a different object named `'core'` with another version throws `Conflicting versions`.
3. The registry is rebuilt whenever the `modules` array identity changes (`module-provider.tsx#ModuleProvider`). `CustomSisenseContextProvider` passes an inline `[DashboardModule]`, so it rebuilds on each of its renders; host code passing `modules` must hoist or memoize the array.
4. Registries are per `ModuleProvider` instance: `createRegistry` is never shared, so `register` may mutate its registry in place (both built-ins `push`). Never keep a registry in module scope.
5. Every error here is thrown during render: a malformed module surfaces through the provider's `ErrorBoundary` (`sisense-context-tree.tsx#SisenseContextTree`, which forwards `onError`; `CustomSisenseContextProvider` has an `ErrorBoundary` but no `onError`), not as a console warning — unlike plugins, which are warned about and skipped ([Plugin system](./plugin-system.md)).
6. `version` comparison applies only to `requiredVersion`; `flattenModules` compares versions by string equality, not semver.

## Related

- [Dashboard module](../sdk-ui-dashboarding/dashboard-module.md) - the `dashboard` producer and how `Dashboard` applies `customizations`
- [Sisense context providers](./sisense-context.md) - where `ModuleProvider` sits in the provider tree
- [Plugin system](./plugin-system.md) - the declarative, host-facing sibling extension point
- [Monorepo architecture](../architecture/overview.md) - package layering the module system sits in
