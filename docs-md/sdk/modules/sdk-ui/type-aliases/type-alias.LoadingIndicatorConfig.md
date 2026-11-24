---
title: LoadingIndicatorConfig
---

# Type alias LoadingIndicatorConfig

> **LoadingIndicatorConfig**: `object`

A config that defines the behavior of the loading indicator.

## Type declaration

### `delay`

**delay**?: `number`

Delay in milliseconds before the loading indicator is shown.

Applies to both kinds of load, unless `initial.delay` or `refresh.delay` overrides it.

***

### `enabled`

**enabled**?: `boolean`

Boolean flag that defines if the loading indicator should be shown.

***

### `initial`

**initial**?: [`LoadingIndicatorPhaseConfig`](type-alias.LoadingIndicatorPhaseConfig.md)

The loading indicator of charts, tables and widgets that have nothing to show yet: on their
first load, and while the Sisense app is being created. Defaults to `'skeleton'`, shown at
once.

***

### `refresh`

**refresh**?: [`LoadingIndicatorPhaseConfig`](type-alias.LoadingIndicatorPhaseConfig.md)

The loading indicator of charts, tables and widgets that reload the data they already show,
for example after a filter changed. Defaults to `'dots'`, shown after 500 milliseconds.
