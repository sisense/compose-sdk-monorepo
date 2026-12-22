---
okf_version: '0.1'
title: Compose SDK Knowledge
description: OKF knowledge bundle for compose-sdk-monorepo — sdk-data (dimensional model, filters, measures), sdk-query-client (query execution, JAQL payloads, results), sdk-rest-client (authentication, HTTP client, request errors), the sdk-ui dashboarding, widgets and filters domains and charts, the sdk-ui infra layer (context, client, settings, modules, plugins, theming, i18n), and monorepo architecture invariants.
---

## Compose SDK Knowledge

An [Open Knowledge Format](https://github.com/GoogleCloudPlatform/knowledge-catalog/tree/main/okf)
bundle describing the `@sisense/sdk-data`, `@sisense/sdk-query-client` and `@sisense/sdk-rest-client` packages, the dashboarding, widgets and filters
domains, the charts and the infra layer of `@sisense/sdk-ui`, and the monorepo's architecture invariants.
Start here, descend via each `index.md`, read one concept.

## Subdirectories

- [architecture](architecture/index.md) - Prescriptive: layer model and invariants new code must follow.
- [sdk-data](sdk-data/index.md) - Descriptive: dimensional model, filters, measures, compose code, i18n.
- [sdk-query-client](sdk-query-client/index.md) - Descriptive: query execution, JAQL payload building, highlights, result shaping, REST endpoints.
- [sdk-rest-client](sdk-rest-client/index.md) - Descriptive: authenticators (password, bearer, WAT, SSO, Fusion), HttpClient, request error handling, i18n.
- [sdk-ui-dashboarding](sdk-ui-dashboarding/index.md) - Descriptive: Dashboard components, composed-dashboard hook, dashboard model and persistence, dashboard features.
- [sdk-ui-widgets](sdk-ui-widgets/index.md) - Descriptive: Widget components, Fusion widget model and translation, widget type system (keys, definitions, metadata, built-in manifests), widget header.
- [sdk-ui-filters](sdk-ui-filters/index.md) - Descriptive: filter tiles and their shared shell, FiltersPanel, filter editor popover, member-query and filter-sync hooks.
- [sdk-ui-charts](sdk-ui-charts/index.md) - Descriptive: Chart component and chart bodies, ChartBuilder contract, chart type registry, render pipeline, chart families.
- [sdk-ui-infra](sdk-ui-infra/index.md) - Descriptive: Sisense context and client, app settings, REST facade, module and plugin systems, component decorators, theming, menus and modals, i18n, formatting.

## Concepts

- [sdk-data overview](sdk-data/overview.md) - Package purpose, module map, export surface.
- [sdk-query-client overview](sdk-query-client/overview.md) - Package purpose, entries, module map, invariants.
- [sdk-rest-client overview](sdk-rest-client/overview.md) - Package purpose, module map, request lifecycle, invariants.
- [sdk-ui dashboarding overview](sdk-ui-dashboarding/overview.md) - Domain purpose, module map, public-API levels, invariants.
- [sdk-ui widgets overview](sdk-ui-widgets/overview.md) - Domain purpose, module map, public-API levels, invariants.
- [sdk-ui filters overview](sdk-ui-filters/overview.md) - Domain purpose, module map, public-API levels, invariants.
- [sdk-ui charts overview](sdk-ui-charts/overview.md) - Area purpose, module map, built vs legacy chart types, invariants.
- [sdk-ui infra overview](sdk-ui-infra/overview.md) - Area purpose, module map, public-API levels, invariants.
