---
okf_version: '0.1'
title: Compose SDK Knowledge
description: OKF knowledge bundle for compose-sdk-monorepo — sdk-data (dimensional model, filters, measures), the sdk-ui dashboarding, widgets and filters domains, and monorepo architecture invariants.
---

## Compose SDK Knowledge

An [Open Knowledge Format](https://github.com/GoogleCloudPlatform/knowledge-catalog/tree/main/okf)
bundle describing the `@sisense/sdk-data` package, the dashboarding, widgets and filters
domains of `@sisense/sdk-ui`, and the monorepo's architecture invariants.
Start here, descend via each `index.md`, read one concept.

## Subdirectories

- [architecture](architecture/index.md) - Prescriptive: layer model and invariants new code must follow.
- [sdk-data](sdk-data/index.md) - Descriptive: dimensional model, filters, measures, compose code, i18n.
- [sdk-ui-dashboarding](sdk-ui-dashboarding/index.md) - Descriptive: Dashboard components, composed-dashboard hook, dashboard model and persistence, dashboard features.
- [sdk-ui-widgets](sdk-ui-widgets/index.md) - Descriptive: Widget components, Fusion widget model and translation, widget type system (keys, definitions, metadata, built-in manifests), widget header.
- [sdk-ui-filters](sdk-ui-filters/index.md) - Descriptive: filter tiles and their shared shell, FiltersPanel, filter editor popover, member-query and filter-sync hooks.

## Concepts

- [sdk-data overview](sdk-data/overview.md) - Package purpose, module map, export surface.
- [sdk-ui dashboarding overview](sdk-ui-dashboarding/overview.md) - Domain purpose, module map, public-API levels, invariants.
- [sdk-ui widgets overview](sdk-ui-widgets/overview.md) - Domain purpose, module map, public-API levels, invariants.
- [sdk-ui filters overview](sdk-ui-filters/overview.md) - Domain purpose, module map, public-API levels, invariants.
