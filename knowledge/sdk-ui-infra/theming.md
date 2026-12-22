---
type: Module
title: Theming
description: How sdk-ui resolves, merges and distributes theme settings — ThemeProvider and useTheme, the theme context, server theme loading by OID, legacy design-settings conversion, defaults and font loading.
resource: packages/sdk-ui/src/infra
tags: [sdk-ui, infra, theming, context]
---

## Purpose

Every visual component reads its colours, typography and spacing from one React context, `ThemeContext`. `ThemeProvider` puts a complete theme into that context: it takes a partial `ThemeSettings` object or a `ThemeOid` (a theme stored on the Sisense instance), deep-merges it over the theme inherited from the nearest ancestor provider, and loads any fonts the theme declares. `SisenseContextProvider` renders the outermost `ThemeProvider` with the instance's own Look and Feel, so a host's providers layer on top of the server theme.

## Entry point

| What                                                                                    | Level                                               | Where                                                                                                                                                                                                    |
| --------------------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ThemeProvider`                                                                         | @public                                             | `packages/sdk-ui/src/infra/contexts/theme-provider/theme-provider.tsx#ThemeProvider`; `packages/sdk-ui/src/public-api/public.ts#ThemeProvider`                                                           |
| `ThemeProviderProps` (`theme`, `config`, `skipTracking`)                                | @public (`config` @alpha, `skipTracking` @internal) | `packages/sdk-ui/src/props.tsx#ThemeProviderProps`                                                                                                                                                       |
| `useTheme()` returns `CompleteThemeSettings`                                            | @public                                             | `theme-provider/use-theme.ts#useTheme`; `public-api/public.ts#useTheme`                                                                                                                                  |
| `ThemeConfig` (`cssSelectorPrefix`)                                                     | @alpha                                              | `packages/sdk-ui/src/types.ts#ThemeConfig`; `public-api/alpha.ts#ThemeConfig`                                                                                                                            |
| `useThemeContext()` returns `{ themeSettings: CompleteThemeSettingsInternal, config? }` | @sisenseInternal                                    | `theme-provider/theme-context.tsx#useThemeContext`; `modules/sisense-internal/public-api/sisense-internal.ts#useThemeContext`                                                                            |
| `ThemeContext`                                                                          | not exported                                        | `theme-provider/theme-context.tsx#ThemeContext`                                                                                                                                                          |
| `CustomThemeProvider`, `CustomThemeProviderProps`                                       | @internal                                           | `theme-provider/custom-theme-provider.tsx#CustomThemeProvider`; `modules/internal/public-api/internal.ts#CustomThemeProvider`                                                                            |
| `getDefaultThemeSettings(isDarkMode = false)`                                           | @internal                                           | `theme-provider/default-theme-settings.ts#getDefaultThemeSettings`; `modules/internal/public-api/internal.ts#getDefaultThemeSettings`                                                                    |
| `getThemeSettingsByOid(themeOid, httpClient)`                                           | @internal                                           | `packages/sdk-ui/src/infra/themes/theme-loader.ts#getThemeSettingsByOid`; `modules/internal/public-api/internal.ts#getThemeSettingsByOid`                                                                |
| `useThemeSettings`, `FontsLoader`, `useFontsLoader`, `getElementStateColor`             | not exported                                        | `theme-provider/use-theme-settings.ts#useThemeSettings`, `fonts-loader/fonts-loader.tsx#FontsLoader`, `fonts-loader/use-fonts-loader.tsx#useFontsLoader`, `theme-provider/utils.ts#getElementStateColor` |
| `isThemeOid` (a theme is an OID iff it is a string)                                     | not exported                                        | `packages/sdk-ui/src/types.ts#isThemeOid`                                                                                                                                                                |

## Contract

### Resolution in `useThemeSettings(userTheme)`

| `theme` prop                         | Result for this level                                                                                                                                                 |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| absent                               | the parent's settings, unchanged                                                                                                                                      |
| `ThemeSettings` object               | `merge.withOptions({ mergeArrays: false }, parent, theme)` (`theme-provider/use-theme-settings.ts#mergeThemeSettings`)                                                |
| `ThemeOid` string, loaded            | parent merged with the loaded settings, same merge                                                                                                                    |
| `ThemeOid` string, loading or failed | the parent's settings until an OID loads; after that, the last loaded OID's settings stay applied while a replacement loads or fails; a failure comes back as `error` |

The root default is `getDefaultThemeSettings()` (light), the default value of `ThemeContext` (`theme-provider/theme-context.tsx#ThemeContext`). `ThemeProvider` merges its `config` over the parent's `config` the same way, and passes `config.cssSelectorPrefix.value` (when `enabled`) to a nested `EmotionCacheProvider` (`theme-provider/theme-provider.tsx#cssSelectorPrefix`).

On a failed OID load the provider logs and keeps rendering. The message is verbatim (`#ThemeProvider`):

```text
ThemeProvider: ${error.message}. Falling back to the inherited theme.
```

It also calls `trackError` when tracking is on. It never calls the Sisense context `onError`, because that contract lets the host replace the subtree, and nothing is broken here.

### Server theme loading (`infra/themes`)

`getThemeSettingsByOid` makes two requests, then converts the result (`infra/themes/theme-loader.ts#getThemeSettingsByOid`):

```text
GET api/v1/themes/${themeOid}         -> LegacyDesignSettings   (any failure: errors.themeNotFound)
GET api/palettes/${paletteName}       -> LegacyPalette          ({ status: 'error' }: errors.paletteNotFound)
```

The palette name is `designSettings.dashboards.colorPaletteName` (`infra/themes/legacy-design-settings.ts#getPaletteName`). The errors are `TranslatableError`s; their English text is in `infra/translation/resources/en.ts#themeNotFound` and `#paletteNotFound`. `getLegacyPalette` (`infra/themes/theme-loader.ts#getLegacyPalette`, not exported) is also how app settings load the instance palette (`infra/app/settings/settings.ts#loadLegacyPalette`).

`convertToThemeSettings(legacyDesignSettings, legacyPalette, domainUrl)` (`infra/themes/legacy-design-settings.ts#convertToThemeSettings`, not exported) maps the Sisense UI design settings field by field, merges the result over `getDefaultThemeSettings()`, and builds `typography.fontsLoader.fonts` with URLs under `resources/base/fonts/`, or under `fonts/` for a custom font (`#prepareLegacyThemeSettingsFonts`). The size, alignment and shadow enums map through `LEGACY_DESIGN_TYPES` (`#LEGACY_DESIGN_TYPES`, verbatim):

```ts
none: 'None', small: 'Small', medium: 'Medium', large: 'Large',
left: 'Left', center: 'Center', right: 'Right',
light: 'Light', dark: 'Dark',
```

App settings run the same conversion on `api/globals` and expose the result as `serverThemeSettings` (`infra/app/settings/settings.ts#serverThemeSettings`); see [App and server settings](./app-settings.md).

### Defaults and other files

- `default-theme-settings.ts` holds the light and dark default themes and the `DEFAULT_*` border, divider and title constants that the legacy conversion reuses. `getDefaultThemeSettings` returns a `cloneDeep` copy each call (`#getDefaultThemeSettings`). Nothing in sdk-ui switches to dark mode by itself: only callers that pass `true` (demos, stories) get the dark theme.
- `useTheme` returns `CompleteThemeSettings`: it drops the internal `dashboard` section and `general.popover` / `general.buttons` (`theme-provider/use-theme.ts#useTheme`).
- `infra/themes/colors.ts#colors` is a static colour table, read by a few AI-chat components and by Tailwind (`infra/themes/tailwind.colors.ts#config`). `infra/themes/theme.ts#theme` is an MUI `createTheme` with `palette.sisense: colors`; no file in the monorepo imports it.

### Fonts

`FontsLoader` loads the fonts from `typography.fontsLoader.fonts` with the `FontFace` API and adds them to `document.fonts`. It skips fonts that an ancestor loader already loaded, keyed `fontFamily|fontWeight|fontStyle` (`fonts-loader/use-fonts-loader.tsx#getFontIdentifier`). It withholds its children until the batch loads, or until one font fails (`console.error('Failed to load fonts:', err)`). After the first render, the children stay mounted while later batches load (`fonts-loader/fonts-loader.tsx#FontsLoader`).

## How it connects

- Mount points: `SisenseContextTree` (`infra/contexts/sisense-context/sisense-context-tree.tsx#SisenseContextTree`) and `CustomSisenseContextProvider` (`sisense-context/custom-sisense-context-provider.tsx#CustomSisenseContextProvider`) render `<ThemeProvider skipTracking theme={app?.settings.serverThemeSettings}>`. `Dashboard` wraps its content in a `ThemeProvider` with the dashboard's theme (`domains/dashboarding/dashboard.tsx#Dashboard`); see [Sisense context providers](./sisense-context.md).
- `ThemeProvider` is built with `asSisenseComponent({ shouldSkipSisenseContextWaiting: true, trackingConfig: { transparent: true } })`, so it renders before the client is ready. See [Component and hook decorators](./component-decorators.md).
- Angular and Vue do not render `ThemeProvider`. They resolve the theme in their own code (`sdk-ui-angular/src/lib/services/theme.service.ts#ThemeService`, `sdk-ui-vue/src/providers/theme-provider/theme-provider.ts#ThemeProvider`), with `getThemeSettingsByOid` and `getDefaultThemeSettings` from `@sisense/sdk-ui-preact/internal`. They pass the complete result to `CustomThemeProvider` through context connectors (`sdk-ui-vue/src/helpers/context-connectors/theme-context-connector.ts#createThemeContextConnector`, `sdk-ui-angular/src/lib/component-wrapper-helpers/context-connectors.ts#createThemeContextConnector`).
- Internal components read `useThemeContext().themeSettings` directly. Filter tiles do (see [Filter tile container](../sdk-ui-filters/filter-tile-container.md)), and so does every AI-chat component under `src/modules/ai`.

## Invariants and traps

1. Arrays are replaced, never concatenated (`mergeArrays: false`). A child `palette.variantColors` or `fontsLoader.fonts` discards the parent's list (`theme-provider/use-theme-settings.ts#mergeThemeSettings`).
2. An OID is fetched only when the Sisense context has an `app` with an `httpClient` (`#useThemeSettings`). Outside a connected context, an OID theme falls back to the inherited theme without any warning.
3. The OID fetch effect has no cancellation (`#useThemeSettings`). If the OID changes A to B and A's response arrives last, A's settings win. Until the new OID loads, the previous OID's settings stay applied.
4. The reset when the theme stops being an OID compares state, not the identity of `userTheme`. This lets an inline theme object re-created on every render settle instead of looping.
5. `CustomThemeProvider` sets only `themeSettings`. It has no `config`, no `EmotionCacheProvider` and no `FontsLoader`, it rethrows its `error` prop, and it renders nothing until `themeSettings` is set (`theme-provider/custom-theme-provider.tsx#CustomThemeProvider`). Fonts listed only in an Angular or Vue theme are therefore not loaded by sdk-ui.
6. A font that fails to load releases the children early, and its batch is not recorded as loaded (`fonts-loader/use-fonts-loader.tsx#useFontsLoader`). A nested loader with the same fonts then tries again.

## Related

- [Sisense context providers](./sisense-context.md) - mounts the root `ThemeProvider` with the server theme
- [App and server settings](./app-settings.md) - builds `serverThemeSettings` and loads the instance palette
- [Component and hook decorators](./component-decorators.md) - `asSisenseComponent`, which wraps `ThemeProvider`
- [Menu and modal providers](./menu-and-modal.md) - sibling contexts mounted in the same tree
- [Translation](./translation.md) - `TranslatableError` and the `errors.themeNotFound` / `errors.paletteNotFound` keys
- [Dashboard and DashboardById](../sdk-ui-dashboarding/dashboard-components.md) - the dashboard-level `ThemeProvider`
