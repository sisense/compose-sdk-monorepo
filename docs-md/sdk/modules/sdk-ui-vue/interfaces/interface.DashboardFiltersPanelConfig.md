---
title: DashboardFiltersPanelConfig
---

# Interface DashboardFiltersPanelConfig

Dashboard filters panel configuration.

## Properties

### actions

> **actions**?: `object`

Configures the available actions within the filters panel.

When using `DashboardById` or a dashboard model loaded with `useGetDashboardModel` and
translated by `dashboardModelTranslator.toDashboardProps()`, each default below will be derived
from the current user's permissions on that dashboard, if the Sisense Fusion instance provides
it. Otherwise the documented default will be used. Explicit configuration values have the
highest precedence, and will override any defaults.

#### Type declaration

> ##### `actions.addFilter`
>
> **addFilter**?: `object`
>
> Configuration for adding a new filter.
>
> > ###### `addFilter.enabled`
> >
> > **enabled**?: `boolean`
> >
> > Determines whether the possibility to create a new filter is enabled.
> >
> > ###### Default
> >
> > `false`, or the user's permission to create filters on a Fusion dashboard
> >
> >
>
> ##### `actions.deleteFilter`
>
> **deleteFilter**?: `object`
>
> Configuration for deleting a filter.
>
> > ###### `deleteFilter.enabled`
> >
> > **enabled**?: `boolean`
> >
> > Determines whether the possibility to delete a filter is enabled.
> >
> > ###### Default
> >
> > `false`, or the user's permission to delete filters on a Fusion dashboard
> >
> >
>
> ##### `actions.editFilter`
>
> **editFilter**?: `object`
>
> Configuration for editing an existing filter.
>
> > ###### `editFilter.enabled`
> >
> > **enabled**?: `boolean`
> >
> > Determines whether the possibility to edit an existing filter is enabled.
> >
> > This governs the editor for an existing filter, which is a different editor from the one
> > `addFilter` opens. Changing a filter's value from its tile is always available and is not
> > affected by this setting.
> >
> > ###### Default
> >
> > `false`, or `true` on a Fusion dashboard, where opening this editor is not
> > permission-gated and editing a filter changes only the current user's own view of the
> > dashboard
> >
> >
>
> ##### `actions.lockFilter`
>
> **lockFilter**?: `object`
>
> Configuration for locking a filter.
>
> A locked filter is rendered read-only: its value cannot be changed from the tile, and the
> tile's edit, delete, and enable/disable controls are hidden. Locked filters are also left
> untouched by cross-filtering.
>
> > ###### `lockFilter.enabled`
> >
> > **enabled**?: `boolean`
> >
> > Determines whether the possibility to lock a filter is enabled.
> >
> > In Fusion the lock action additionally requires the dashboard to be in edit mode at the
> > moment of use. This flag reproduces only the permission half of that requirement, so
> > enabling it offers locking in the filters panel even outside edit mode.
> >
> > On a dashboard loaded by `DashboardById` the Fusion permissions are the only thing that
> > grants locking, so it stays off when the instance reports none. A panel or dashboard
> > assembled from props has no permissions to consult and defaults to on.
> >
> > ###### Default
> >
> > `true`, or the user's permissions to both use advanced filters and
> > toggle edit mode on a dashboard loaded by `DashboardById`
> >
> >
>
> ##### `actions.toggleUpdateOnEveryChange`
>
> **toggleUpdateOnEveryChange**?: `object`
>
> Configuration for the "Update on Every Change" switch in the panel footer, which lets the
> user choose between applying filter changes as they are made and applying them together.
>
> ###### Example
>
> Show the switch in the filters panel of a dashboard:
> ```ts
> const dashboardConfig: DashboardConfig = {
> filtersPanel: {
> actions: {
> toggleUpdateOnEveryChange: {
> enabled: true,
> },
> },
> },
> };
> ```
>
> > ###### `toggleUpdateOnEveryChange.enabled`
> >
> > **enabled**?: `boolean`
> >
> > Determines whether the switch is shown. When the dashboard is built from a dashboard
> > model, it is derived from the user's `toggle_auto_update` permission; the host can also
> > set it from its own rules.
> >
> > ###### Default
> >
> > `false` when no permission-derived value is available
> >
> >
>
>

***

### collapsedInitially

> **collapsedInitially**?: `boolean`

Boolean flag that controls the initial "collapsed" state of the filters panel.

If not specified, the default value is `false`.

***

### persistCollapsedStateToLocalStorage

> **persistCollapsedStateToLocalStorage**?: `boolean`

Setting this to `true` will use the isCollapsed state from local storage, if available, and store any changes to local storage.
This state is shared across all dashboards.
This state has a higher priority than `collapsedInitially` when enabled.

***

### showFilterIconInToolbar

> **showFilterIconInToolbar**?: `boolean`

If enabled, the expand/collapse arrow on the divider between the filters panel and the dashboard content will be replaced with a filter toggle icon on the dashboard toolbar.

If the dashboard toolbar is configured to be not visible, this setting will be ignored.

If not specified, the default value is `false`.

***

### updateOnEveryChange <Badge type="beta" text="Beta" />

> **updateOnEveryChange**?: `boolean`

Determines whether a filter change is applied to the dashboard as soon as it is made.

When `false`, changes made in the filters panel and in filter widgets are held until the user
confirms them, and the widgets keep showing the filters last applied. When
`actions.toggleUpdateOnEveryChange.enabled` is on, the user can switch this in the panel footer.

When using `DashboardById` or a dashboard model translated by
`dashboardModelTranslator.toDashboardProps()`, the default is taken from the dashboard's
"Update on Every Change" setting.

#### Example

Hold filter changes until the user applies them, and let the user switch this in the filters panel:
```ts
const dashboardConfig: DashboardConfig = {
  filtersPanel: {
    updateOnEveryChange: false,
    actions: {
      toggleUpdateOnEveryChange: {
        enabled: true,
      },
    },
  },
};
```

#### Default

`true`

***

### visible

> **visible**?: `boolean`

Determines whether the filters panel is visible.

If not specified, the default value is `true`.
