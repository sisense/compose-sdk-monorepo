---
title: DashboardComponent
---

# Class DashboardComponent

An Angular component used for easily rendering a dashboard created in Sisense Fusion.

**Note:** Dashboard and Widget extensions based on JS scripts and add-ons in Fusion – for example, Blox and Jump To Dashboard – are not supported.

## Example

```html
<csdk-dashboard
 *ngIf="dashboard"
 [config]="dashboard.config"
 [defaultDataSource]="dashboard.defaultDataSource"
 [filters]="dashboard.filters"
 [layoutOptions]="dashboard.layoutOptions"
 [styleOptions]="dashboard.styleOptions"
 [title]="dashboard.title"
 [widgets]="dashboard.widgets"
 [widgetsOptions]="dashboard.widgetsOptions"
/>
```

```ts
import { Component } from '@angular/core';
import {
  type DashboardProps,
  DashboardService,
  dashboardModelTranslator,
} from '@sisense/sdk-ui-angular';

@Component({
 selector: 'app-dashboard',
 templateUrl: './dashboard.component.html',
 styleUrls: ['./dashboard.component.scss'],
})
export class DashboardComponent {

 dashboard: DashboardProps | null = null;

 constructor(private dashboardService: DashboardService) {}

 async ngOnInit(): Promise<void> {
   const dashboardModel = await this.dashboardService.getDashboardModel('your-dashboard-oid', { includeWidgets: true, includeFilters: true });
   this.dashboard = dashboardModelTranslator.toDashboardProps(dashboardModel);
 }
```

To learn more about this and related dashboard components,
see [Embedded Dashboards](/guides/sdk/guides/dashboards/index.html).

## Implements

- `AfterViewInit`
- `OnChanges`
- `OnDestroy`

## Constructors

### constructor

> **new DashboardComponent**(`sisenseContextService`, `themeService`): [`DashboardComponent`](class.DashboardComponent.md)

Constructor for the `Dashboard` component.

#### Parameters

| Parameter | Type | Description |
| :------ | :------ | :------ |
| `sisenseContextService` | [`SisenseContextService`](../contexts/class.SisenseContextService.md) | Sisense context service. |
| `themeService` | [`ThemeService`](../contexts/class.ThemeService.md) | Theme service. |

#### Returns

[`DashboardComponent`](class.DashboardComponent.md)

## Properties

### Constructor

#### sisenseContextService

> **sisenseContextService**: [`SisenseContextService`](../contexts/class.SisenseContextService.md)

Sisense context service.

***

#### themeService

> **themeService**: [`ThemeService`](../contexts/class.ThemeService.md)

Theme service.

### Other

#### config

> **config**: [`DashboardConfig`](../interfaces/interface.DashboardConfig.md) \| `undefined`

The configuration for the dashboard.

***

#### defaultDataSource

> **defaultDataSource**: [`DataSource`](../../sdk-data/type-aliases/type-alias.DataSource.md) \| `undefined`

The default data source to use for the dashboard.

***

#### filters

> **filters**: [`FilterRelations`](../../sdk-data/interfaces/interface.FilterRelations.md) \| [`Filter`](../../sdk-data/interfaces/interface.Filter.md)[] \| `undefined`

The dashboard filters to be applied to each of the widgets based on the widget filter options.

***

#### layoutOptions

> **layoutOptions**: [`DashboardLayoutOptions`](../interfaces/interface.DashboardLayoutOptions.md) \| `undefined`

Dashboard layout options.

***

#### styleOptions

> **styleOptions**: [`DashboardStyleOptions`](../../sdk-ui/type-aliases/type-alias.DashboardStyleOptions.md) \| `undefined`

The style options for the dashboard.

***

#### title

> **title**: `string` \| `undefined`

The title of the dashboard.

***

#### widgets

> **widgets**: [`WidgetProps`](../type-aliases/type-alias.WidgetProps.md)[]

The widgets to render in the dashboard.

***

#### widgetsOptions

> **widgetsOptions**: [`WidgetsOptions`](../type-aliases/type-alias.WidgetsOptions.md) \| `undefined`

The options for each of the widgets.
