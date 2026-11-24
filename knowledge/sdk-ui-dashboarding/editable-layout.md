---
type: Component
title: Editable layout
description: The dnd-kit based widgets-panel editor (drag to move, drag lines to resize, header menu to delete) plus the layout-manager and undo/redo hooks that decide what the editor shows and when its result is applied.
resource: packages/sdk-ui/src/domains/dashboarding/components/editable-layout
tags: [sdk-ui, dashboarding, component, layout]
---

## Purpose

`EditableLayout` renders a `WidgetsPanelLayout` as resizable columns of resizable rows of draggable widget cells and emits a new immutable layout on every completed gesture. This doc also covers `useEditModeWithHistory` (`hooks/use-edit-mode-with-history.tsx`), which buffers edits with undo/redo until Apply; the displayed layout is derived from the store's pre-tabber layout by the tabber's layout manager (`WidgetPanelLayoutManager`, `hooks/use-tabber.ts:14`).

## Entry point

| What           | Where                                                                                                                                                                                                                                                                               |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component      | `EditableLayout` — `packages/sdk-ui/src/domains/dashboarding/components/editable-layout/editable-layout.tsx:191`; props `EditableLayoutProps` — `:150` (`layout`, `widgets`, `onLayoutChange`, `config.showDragHandleIcon`, `config.deleteWidgetEnabled`); not exported from sdk-ui |
| Mounted by     | `DashboardContainer` when `editMode` — `components/dashboard-container.tsx:123-132`                                                                                                                                                                                                 |
| Drag data      | `DropType`, `EditableLayoutDragData`, `EditableLayoutDropData` — `types.ts:4`, `:26`, `:44`                                                                                                                                                                                         |
| Sensor         | `SmartPointerSensor` — `smart-pointer-sensor.ts:25`                                                                                                                                                                                                                                 |
| Layout math    | `helpers.ts` (see list below)                                                                                                                                                                                                                                                       |
| Layout manager | `WidgetPanelLayoutManager` — `hooks/use-tabber.ts:10`; applied in `use-composed-dashboard.tsx:470-475`                                                                                                                                                                              |
| Undo/redo      | `useEditModeWithHistory` — `hooks/use-edit-mode-with-history.tsx:120` (not exported)                                                                                                                                                                                                |
| Config         | `EditModeConfig` — `types.ts:399` (public type, `public-api/public.ts:46`)                                                                                                                                                                                                          |

## Contract

Drop zone model (`types.ts:4-21`), every zone a `useDroppable` with id `DroppableZone/${id}` (`components/droppable-zone.tsx:37`):

```ts
export enum DropType {
  PLACE_LEFT = 'PLACE_LEFT',
  PLACE_RIGHT = 'PLACE_RIGHT',
  SWAP = 'SWAP',
  NEW_ROW = 'NEW_ROW',
}
```

| Overlay                                        | Rendered                                                                                                                                             | Zones (`id` passed to `DroppableZone`)                                                                                                                          |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CellDropOverlay` (`cell-drop-overlay.tsx:70`) | on every cell except the dragged one, while dragging (`editable-layout.tsx:418-425`)                                                                 | full-cell `${DropType.SWAP}/${widgetId}`; left 35% `${DropType.PLACE_LEFT}/${widgetId}`; right 35% `${DropType.PLACE_RIGHT}/${widgetId}` (`:85`, `:98`, `:109`) |
| `RowDropOverlay` (`row-drop-overlay.tsx:50`)   | above each row (`id` `${columnIndex}-${rowIndex}`, `editable-layout.tsx:333-337`) and once per column as `isLastRow` (`id` `${columnIndex}`, `:438`) | `${DropType.NEW_ROW}/${id}` (`:59`)                                                                                                                             |

Collision detection prefers `pointerWithin`, falling back to `rectIntersection` (`editable-layout.tsx:297-300`), so overlapping side/swap zones resolve by pointer position.

Drag handle: `DraggableWidgetWrapper` (`draggable-widget-wrapper.tsx:82`) registers `useDraggable` id `DraggableWidgetWrapper/${widgetId}` (`:89`) and renders `data-testid={`draggable-widget-${id}`}` (`:125`, inline template literal, not a constant). It hands `WidgetDragHandle` (`:37`) to the header: `withActivator` wraps the drag icon (`createDragIconItem`, `drag-icon-header-item.tsx:30`, `aria-label="drag-handle"` `:42`, header id `WidgetHeaderTargets.DragIcon`), `withGrabArea` wraps the other title-row items listed in `DRAGGABLE_HEADER_ITEM_IDS` (`editable-layout.tsx:62-68`) so the whole title row drags. Activation requires `DRAG_ACTIVATION_DISTANCE_PX = 5` (`const.ts:1`).

Resize: `ResizableColumns` (`resizable-columns.tsx:82`, `data-testid={`resizable-column-${i}`}` `:186`, `aria-label` `column-resize-handle` `:206`) is used twice — for dashboard columns (`editable-layout.tsx:307`) and for the cells inside each row (`:340`, resizing disabled while a row has hidden cells, `:341`). The delta is clamped so both neighbours stay within min/max and the pair still sums to 100% (`resizable-columns.tsx:135-137`); widths round to 2 decimals (`:145`) and `onWidthsChange` fires once on drag end (`:173-178`). `ResizableRow` (`resizable-row.tsx:70`, `data-testid={`resizable-row-${id}`}` `:113`, `aria-label` `row-resize-handle` `:122`) reports height on drag end (`:91-96`); `EditableLayout` subtracts `WIDGET_HEADER_HEIGHT = 32` before storing (`editable-layout.tsx:254`) and adds it back in the cell CSS (`:135-140`). A row whose widgets all have auto height (offered by their abilities' `layout.autoHeight`, plugins resolved through the widget definition registry, and switched on with `styleOptions.isAutoHeight`) renders as a plain `SimpleRow` with no resize line (`editable-layout-row.tsx:36`). A filter widget is never one of them on a dashboard: the translator drops `isAutoHeight` for it. Its height is instead fitted **once**, for every filter type and for a row of several dimensions alike (a row wraps onto more lines as chips do): a host sets `fitHeight` on the copy it renders right after its editor applied the widget, `FilterWidget` reports the whole widget height its filters need through `onFitHeightChange` — value chips only once they are on screen, never the List shown while their values load, and a row of several dimensions only once every filter in it has reported its own height, so a value-chips dimension still loading holds the whole row's report (`filter-widget-row.tsx`) — and `useChipsHeightFit` (`use-chips-height-fit.ts:27`, applied to every cell at `editable-layout.tsx:264`, `:354`) sets the row to it during `CHIPS_FIT_WINDOW_MS = 1500` from the first report — exactly in a row of its own, grow-only beside other widgets — through the same `onRowHeightChange` a drag uses. From then on the row is resized by hand like any other. Otherwise the row's height is the tallest stored cell height or, for a cell without one, its widget's declared `layout.defaultSize.height` (`getRowHeight`, `helpers.ts:626`): the tabber's 32 px button bar, a plugin's declared size.

Limits (`const.ts:4-8`): `MIN_ROW_HEIGHT = 60`, `MAX_ROW_HEIGHT = 1500`, `MIN_COLUMN_WIDTH = 128`, `MAX_COLUMN_WIDTH = Infinity`; cell-level `minHeight/maxHeight/minWidth/maxWidth` override them (`helpers.ts:641-685`).

Header menu items added per cell (`editable-layout.tsx:393-412`): `WidgetHeaderMenuTargets.DeleteWidget` when `deleteWidgetEnabled` (default `true`), and `WidgetHeaderMenuTargets.DistributeEqualWidth` always.

Layout helpers (`helpers.ts`, all pure, return a new layout): `updateRowHeight :28`, `updateLayoutWidths :73` (columns when no parent indexes, else cells), `swapWidgetsInLayout :136`, `addCellInNewColumnRow :185`, `removeWidgetFromLayoutColumn :224`, `moveWidgetInNewRow :254`, `removeWidgetsFromLayoutRow :301`, `clearColumnFromEmptyRows :325`, `moveWidgetAsideAnother :348`, `deleteWidgetFromLayout :431`, `deleteWidgetsFromLayout :466`, `findDeletedWidgetsFromLayout :490`, `distributeEqualWidthInRow :530`, `updateLayoutAfterDragAndDrop :565` (dispatch on `DropType`), `updateColumnsCountInLayout :609`, `getRowHeight :659`, `getRowMaxHeight :674`, `getRowMinHeight :688`, `getColumnMinWidths :702`, `getColumnMaxWidths :711`.

`useEditModeWithHistory` (`use-edit-mode-with-history.tsx:120`): wraps `useStateWithHistory(initialLayout, { capacity: historyCapacity })` (default `20`, `:124`); `hasChanges = currentIndex !== 0` (`:156`); Apply calls `onApply(layout)` then `clearHistory()` (`:158-161`); Cancel resets to `initialLayout`, clears history, then `onCancel()` (`:163-166`); a deep change of `initialLayout` (JSON compare) also resets (`:146-154`). Toolbar `data-testid="csdk-edit-mode-toolbar"` (`:170`) with undo/redo icon buttons and Cancel/Apply, Apply disabled while `!hasChanges` (`:185`).

Displayed layout: `tabberLayoutManager.manageLayout(layoutOverride ?? document.layout)` (`use-composed-dashboard.tsx:284`, `:470-475`); there is no forced-layout override any more — `setWidgetsLayout` writes the pre-tabber layout of the store.

## How it connects

- `Dashboard` (`dashboard.tsx:121-192`): `isHistoryEnabled = editMode.enabled && applyChangesAsBatch.enabled`; the history is seeded with the store's layout (`:150-162`) and resets whenever that layout changes (host prop, controller write). When on, `EditableLayout.onLayoutChange` goes to `setEditModeLayoutWithHistory` and the buffer is shown as the view-only `layoutOverride` (`:270`) until Apply calls `handleLayoutChange`; when off every gesture calls it immediately. `handleLayoutChange` dispatches `layout/set` (`:168-175`); the store announces `'widgetsPanel/layout/updated'`, then `'widgets/deleted'` for dropped ids (via `findDeletedWidgetsFromLayout`) and `'filters/updated'` when a dropped FilterWidget took its filter along — see [dashboard-controller](./dashboard-controller.md). See [dashboard-components](./dashboard-components.md) and [dashboard-header](./dashboard-header.md) for where the toolbar item is placed.
- `DashboardById` maps `'widgetsPanel/layout/updated'` to `UseDashboardModelActionType.WIDGETS_PANEL_LAYOUT_UPDATE` (`dashboard-model/use-dashboard-model/use-dashboard-model-utils.ts:21-26`) — persistence is in [dashboard-model-reducer](./dashboard-model-reducer.md) / [persistence-manager](./persistence-manager.md).
- `useComposedDashboardInternal` derives the rendered layout with the tabber's manager (`use-composed-dashboard.tsx:465-475`); its `setWidgetsLayout` is `controller.setWidgetsLayout` on the pre-tabber layout ([composed-dashboard](./composed-dashboard.md)); hidden tabber cells are what `EditableLayout` skips (`editable-layout.tsx:311-321`). See [widget-actions](./widget-actions.md).
- `config.widgetsPanel.editMode.showDragHandleIcon` / `deleteWidget.enabled` reach the component through `DashboardContainer` (`dashboard-container.tsx:128-131`); duplicate/rename items come from [widget-actions](./widget-actions.md), not from here.

## Invariants and traps

1. `SmartPointerSensor` exists because dnd-kit's `PointerSensor` would steal pointer-down from the inline title editor; it refuses non-primary buttons and anything matching `NON_DRAGGABLE_SELECTOR` (`input, textarea, select, button, [contenteditable]..., [data-no-dnd]`, `smart-pointer-sensor.ts:6-7`). Mark new interactive header content with `data-no-dnd`.
2. Each resize line lives in its _own_ `DndContext` (`resizable-columns.tsx:193`, `resizable-row.tsx:116`), separate from the move context; a drag-end in one never reaches the other. `DraggableLine` ids are bare indexes (`${columnIndex}`, row `id`), unique only inside their context.
3. `EditableLayout` keeps an internal `useSyncedState(layout)` copy and calls `onLayoutChange` _and_ `setInternalLayout` on every gesture (`editable-layout.tsx:229-230`); callers must still pass the new layout back or the next sync resets it.
4. Hidden cells (tabber) are excluded from `rowWidths` and widths are evened out (`:311-316`) — do not persist those evened values; they never reach `onLayoutChange` because resize is disabled for such rows (`:341`).
5. `updateLayoutWidths` silently returns the input when the widths array length mismatches (`helpers.ts:76-78`, `:107-108`); a no-op resize is the symptom of a stale `widths` array.
6. The `DeleteWidget` menu item removes the cell only; the dashboard filter behind a deleted FilterWidget is removed by the store's `layout/set` transformer (`withLayout`, `state/transformers/with-layout.ts:18`, through `withoutLinkedFilterWidgetFilters`), driven by `findDeletedWidgetsFromLayout`. In batch mode that happens on Apply, not while editing.
7. Batch mode disables duplicate, rename and convert-filter-to-widget (`use-composed-dashboard.tsx:371`, `:403`, `:552`) because those are persisted immediately and could not be undone; keep that coupling if `applyChangesAsBatch` changes.

## Related

- [Dashboard components](./dashboard-components.md) - `Dashboard`/`DashboardContainer`, the edit toggle and view-mode `ContentPanel`
- [Widget actions](./widget-actions.md) - tabber layout manager, duplicate/rename items that share the header menu
- [Dashboard store and DashboardController](./dashboard-controller.md) - `layout/set`, its events and the linked-filter cleanup
- [Dashboard model](./dashboard-model.md) - `WidgetsPanelLayout` / `WidgetsPanelCell` schema the helpers transform
- [Dashboard model reducer](./dashboard-model-reducer.md) - `WIDGETS_PANEL_LAYOUT_UPDATE` and widget deletion persistence
