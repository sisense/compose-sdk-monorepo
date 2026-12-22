# sdk-ui infra

Descriptive map of `packages/sdk-ui/src/infra` — the runtime plumbing of `@sisense/sdk-ui` that
every domain sits on: the Sisense context and client, app settings, the REST facade, the module
and plugin systems, component decorators, theming, menus and modals, translation, formatting and
notifications. One concept doc per subsystem; start with the overview.

## Orientation

- [Infra overview](overview.md) - Area purpose, module map, public-API levels, cross-cutting invariants.

## Connection and client

- [Sisense context providers](sisense-context.md) - `SisenseContextProvider`, the context tree, shared-client and custom providers, request headers, the react-query client.
- [Client application](client-application.md) - `createClientApplication`, connection to authenticator, `ClientApplication`, telemetry headers, pivot query client.
- [SisenseClient lifecycle](sisense-client.md) - `createSisenseClient`, client status, bootstrap, client caches.
- [App and server settings](app-settings.md) - `getAppSettings`, `mergeAppSettings`, server settings sources, feature flags, legacy palette.
- [REST API facade](rest-api.md) - `RestApi`, `useRestApi`, DTOs, narrative endpoints.

## Extension points

- [Module system](module-system.md) - `Module`, the module graph and registry, `ModuleProvider`, `CoreModule`, `useModuleApiRegistry`.
- [Plugin system](plugin-system.md) - `PluginProvider`, plugin validation, plain-data and data-slot checks, registry mounts, widget-plugin conversion.

## Component runtime

- [Component and hook decorators](component-decorators.md) - `asSisenseComponent` and its decorators, hook tracking, `ErrorBoundary`.
- [Theming](theming.md) - `ThemeProvider`, `useTheme`, theme settings resolution, defaults, legacy design settings.
- [Menu and modal providers](menu-and-modal.md) - `MenuProvider`, `useMenu`, menu ids, `ModalProvider`, `useModal`, modal tree.
- [Translation](translation.md) - i18next instance, `I18nProvider`, namespaces, `TranslatableError`, locale resources.
- [Formatting and notifications](formatting-and-notifications.md) - `formatNumber`, `formatDate`, `formatDataSet`, `NotificationsConfig`, `asNotificationInput`.
