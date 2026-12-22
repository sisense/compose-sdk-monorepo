---
type: Architecture
title: Monorepo architecture invariants
description: Prescriptive layer model and invariants that new code in the Compose SDK monorepo must respect.
resource: packages
tags: [architecture, invariants, monorepo]
---

# Layers

Packages form layers; imports flow only downward — a package may import from lower layers,
never from a higher one ("never import upward", [CLAUDE.md](../../CLAUDE.md)). Actual
workspace dependencies per `package.json`:

```text
Layer 3 (top):  UI packages (sdk-ui, sdk-pivot-ui, …) — may depend on any lower layer
Layer 2:        sdk-query-client — depends on sdk-pivot-query-client, sdk-data, sdk-rest-client, sdk-common
                sdk-pivot-query-client — depends on sdk-data, sdk-rest-client, sdk-common
Layer 1:        sdk-data, sdk-rest-client — depend on sdk-common only
Layer 0 (base): sdk-common — no workspace dependencies
```

Within Layer 2 the one allowed edge is `sdk-query-client` → `sdk-pivot-query-client`;
`sdk-pivot-query-client` must never import `sdk-query-client`.

Framework wrappers sit on top of a Preact adapter, not on sdk-ui directly:

```text
sdk-ui → sdk-ui-preact → { sdk-ui-angular, sdk-ui-vue }
```

Internal dependencies use the `workspace:*` protocol in each `package.json`.

`sdk-assistant` (`@sisense/sdk-assistant`, the AI Assistant) is a facade over an implementation
package outside this repository, `@sisense/sdk-assistant-internal`. It sits beside `sdk-ui`, which
it takes as a peer, and no package here depends on it.

# Invariants

1. A package must not import "upward" in the layer model above (enforced by workspace
   `package.json` dependency declarations and review intent — there is no NX
   `depConstraints` config).
2. `sdk-data` must stay UI-free: its only runtime dependencies are `@sisense/sdk-common`,
   `hash-it`, and `lodash-es` ([packages/sdk-data/package.json](../../packages/sdk-data/package.json)).
   Never add React, DOM, or HTTP dependencies to it.
3. `sdk-ui-angular` and `sdk-ui-vue` must depend on `sdk-ui-preact`, never on `sdk-ui`
   directly (stated in [CLAUDE.md](../../CLAUDE.md); enforced by intent). They take public APIs
   from `@sisense/sdk-ui-preact` and sdk-ui's `@internal` APIs plus the Preact adapter layer
   from `@sisense/sdk-ui-preact/internal`.
4. Imports of `lodash`, `lodash-es`, `@mui/material`, and `@mui/icons-material` must use
   direct subpaths (`lodash-es/debounce`, `@mui/material/Button`) — enforced by the
   `no-restricted-imports` ESLint rule, whose paths are the `BARREL_IMPORT_PATHS` constant in the root [eslint.config.mjs](../../eslint.config.mjs).
5. Source code must not reference Sisense-internal systems; the repo is mirrored to public
   GitHub. Jira tickets belong in commit messages only ([CLAUDE.md](../../CLAUDE.md);
   enforced by review intent).
6. `sdk-data` builds with `tsc` (`tsc --build tsconfig.build.json` in
   [packages/sdk-data/package.json](../../packages/sdk-data/package.json)), not Vite —
   keep it free of bundler-only syntax and assets.
7. Changes to the `sdk-ui` public API surface must pass `yarn public-api-check`; stability
   is declared with TSDoc release tags (`@public`, `@beta`, `@alpha`, `@internal`,
   `@sisenseInternal`) — only on what a package entry exports, never on other code — and listed in
   per-level barrels: public/beta/alpha under
   [packages/sdk-ui/src/public-api](../../packages/sdk-ui/src/public-api), the two non-public
   levels in their own entry points under
   [packages/sdk-ui/src/modules/internal](../../packages/sdk-ui/src/modules/internal) and
   [packages/sdk-ui/src/modules/sisense-internal](../../packages/sdk-ui/src/modules/sisense-internal).
8. No `any` type without an inline single-line rationale at the usage site
   ([CLAUDE.md](../../CLAUDE.md); enforced by review intent).
9. Every `sdk-ui` entry export carries the tags of the entries exporting it: one of `@public`,
   `@beta`, `@alpha` from `.`, `./query`, `./ai`; `@internal` from `@sisense/sdk-ui/internal`;
   `@sisenseInternal` from `@sisense/sdk-ui/sisense-internal`, `./analytics-composer(/node)` and
   `./widget-schemas`
   (tiers in `PACKAGE_ENTRIES`, `packages/sdk-ui/scripts/public-api-check/index.cjs`);
   `yarn public-api-check` fails on any mismatch. The internal entry also re-exports the
   `query` module's internal tier; that is interim, and long term a module serves its internals from
   a sub-entry of its own (e.g. `@sisense/sdk-ui/query/internal`). The package root exports neither
   level. `sdk-ui` ships no UMD bundle: a host that loads Compose SDK as a script builds its own
   bundle from the root, the module entries it uses, `./sisense-internal` and, where it needs the
   generated widget schemas, `./widget-schemas`. `./internal` stays
   within this repository's packages. Rules for these entries:
   [structure guideline](../../packages/sdk-ui/__dev-docs__/PACKAGE_CODEBASE_STRUCTURE_GUIDELINE.md),
   §9.
10. `sdk-ui` and `sdk-ui-preact` keep `@sisense/sdk-data` external in their Vite builds
    (`rollupOptions.external` in [sdk-ui](../../packages/sdk-ui/vite.config.ts) and
    [sdk-ui-preact](../../packages/sdk-ui-preact/vite.config.ts)) and declare it as an exact-version
    dependency, so an app's attributes, measures and filters are the same classes sdk-ui checks.
    Import sdk-data from its root only: it has no subpath exports.
11. `sdk-assistant` has a release stage of its own, because the `@sisense/sdk-assistant-internal`
    version it pins is released outside this repository, against the Compose SDK release it needs.
    `release-official-version` leaves the facade at its last published version
    (`ci/release/version-and-publish.sh` excludes it from the bump), so it is not published again.
    Once the new `-internal` version is on npm and pinned, `release-official-sdk-assistant-version`
    (`ci/release/release-official-sdk-assistant-version.sh`) bumps the facade to the release's
    version and pushes the mirror, whose publish workflow then publishes only the facade to npm.
    That job stops while the pinned version, or one of its direct `@sisense` dependencies from
    outside this repository, is missing from npm; it does not check transitive dependencies. The internal
    release paths (`release-fusion-version`, the alpha prereleases) publish the facade with the
    other packages. It depends on that package at an exact version
    and on Zod 4 (`^4.1.8`, a dependency, not a peer: no public API of the facade takes or returns
    a Zod schema, so an app on another Zod major installs a second copy instead of failing to
    resolve). Its React and React DOM peers are `^18.0.0 || ^19.0.0`. [src/index.ts](../../packages/sdk-assistant/src/index.ts) lists every public name (no
    `export *`): the types are re-exported by name and the two runtime exports, `Assistant` and
    `useBindDashboardByIdWithAssistant`, are declared there with
    their TSDoc and `@beta` tags, typed by the re-exported types. `Assistant` is typed as
    `FunctionComponent<AssistantProps>`, as `sdk-ui` types its components, not as `ComponentType`: the
    package is in the PUBLIC `entryPoints` of the root [typedoc.config.cjs](../../typedoc.config.cjs),
    and TypeDoc documents a `FunctionComponent` constant as a function with its parameters and return
    value, a `ComponentType` constant as a variable without them. Not
    `(props: AssistantProps) => ReactNode` either: a customer app on `@types/react` older than 18.2.8
    rejects that type in JSX (TS2786), while `FunctionComponent` type-checks with every `@types/react`
    18 and 19.
    `src/index.test.ts` holds the expected name lists and
    `yarn workspace @sisense/sdk-assistant public-api-check` checks the tags.
    The facade holds exactly two pieces of logic, usage tracking and the Fusion compatibility gate.
    Usage tracking
    ([usage-tracking.ts](../../packages/sdk-assistant/src/usage-tracking/usage-tracking.ts)) is the
    outermost wrapper of both runtime exports: `sdk-ui`'s component `withTracking` on `Assistant`
    and `withHookTracking` on `useBindDashboardByIdWithAssistant` report the package name
    `sdk-assistant-embedded` and the facade's `version` (`buildInfo.version`), so the Assistant
    embedded in an application is counted apart from the implementation's own `sdk-assistant`,
    which Fusion keeps sending. The hook reports the keys of its `assistantProps` argument whose
    values are truthy as `attributesUsed`. Being outside the gate, both events are sent on an older
    Fusion too, and the component decorator's tracking context suppresses the implementation's
    nested `sdkComponentInit`, so one mount sends one event. The decorator also adds sdk-ui's
    `ErrorTracker`, so an error that escapes the implementation is reported as `sdkError`
    (`sdk-ui`, `Assistant`) by the implementation's tracker and again by the facade's, as with any
    nested sdk-ui component. The gate: both runtime exports
    are thin wrappers
    ([with-fusion-gate.tsx](../../packages/sdk-assistant/src/fusion-compatibility/with-fusion-gate.tsx))
    that read `serverVersion` and `aiAssistantAccess` from `useAppSettings()` and compare the
    version's `year.quarter.release` line with `sisense.minFusionVersion` of the facade's
    `package.json`, which the build inlines. On an older Fusion, `Assistant` renders the facade's
    own unavailable state (its translations in the `sdkAssistant` namespace of `sdk-common`'s
    i18next, in the language of `useAppSettings().translationConfig.language`, because a built
    `sdk-ui` switches only its own bundled i18next copy; its colors from `useThemeContext()`) and
    never mounts the implementation, and the
    binding reports `status: 'unavailable'`; settings not loaded render nothing; no AI access, a
    compatible or an unreadable version render the implementation. A develop or custom-develop
    build (`serverVersion` contains the word `develop`, any case, e.g. `0.0.23207-develop`) is
    always compatible, whatever line it shows. Every other Assistant feature
    goes to `@sisense/sdk-assistant-internal`. The change that moves the pin also moves the minimum
    and the README compatibility row: `src/build-info.test.ts` fails when they disagree.
12. The root [package.json](../../package.json) declares `react` and `react-dom` 19.1.0 as dev
    dependencies, so React 19 and the packages installed beside it (`@mui/material`,
    `@emotion/react`, ...) stay at the root of `node_modules`. Without them the React 18.3.1 that
    `sdk-assistant` installs for its implementation package takes the root, and a package that
    imports a dependency it does not declare (`sdk-pivot-ui` imports `@mui/material`) fails to
    build. `sdk-assistant` keeps React 18.3.1 in its own `node_modules`, and its tests resolve React
    from there ([use-facade-react.ts](../../packages/sdk-assistant/src/__test-helpers__/use-facade-react.ts)).

# Related

- [sdk-data overview](../sdk-data/overview.md) - the first documented layer of the chain.
