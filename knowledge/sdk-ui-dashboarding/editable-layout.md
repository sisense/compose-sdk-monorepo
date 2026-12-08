---
type: Component
title: Editable layout
description: The dnd-kit based widgets-panel editor (drag to move, drag lines to resize, header menu to delete) plus the layout-manager and undo/redo hooks that decide what the editor shows and when its result is applied.
resource: packages/sdk-ui/src/domains/dashboarding/components/editable-layout
tags: [sdk-ui, dashboarding, component, layout]
---

## Purpose

`EditableLayout` renders a `WidgetsPanelLayout` as resizable columns of resizable rows of draggable widget cells and emits a new immutable layout on every completed gesture. This doc also covers `useEditModeWithHistory` (`hooks/use-edit-mode-with-history.tsx`), which buffers edits with undo/redo until Apply; the displayed layout is derived from the store's pre-tabber layout by the tabber's layout manager (`WidgetPanelLayoutManager`, `hooks/use-tabber.ts#name`).

## Entry point

| What           | Where                                                                                                                                                                                                                                                                                  |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component      | `EditableLayout` — `packages/sdk-ui/src/domains/dashboarding/components/editable-layout/editable-layout.tsx#EditableLayout`; props `#EditableLayoutProps` (`layout`, `widgets`, `onLayoutChange`, `config.showDragHandleIcon`, `config.deleteWidgetEnabled`); not exported from sdk-ui |
| Mounted by     | `DashboardContainer` when `editMode` — `components/dashboard-container.tsx#DashboardContainer`                                                                                                                                                                                         |
| Drag data      | `DropType`, `EditableLayoutDragData`, `EditableLayoutDropData` — `types.ts#DropType`, `#EditableLayoutDragData`, `#EditableLayoutDropData`                                                                                                                                             |
| Sensor         | `SmartPointerSensor` — `smart-pointer-sensor.ts#SmartPointerSensor`                                                                                                                                                                                                                    |
| Layout math    | `helpers.ts` (see list below)                                                                                                                                                                                                                                                          |
| Layout manager | `WidgetPanelLayoutManager` — `hooks/use-tabber.ts#WidgetPanelLayoutManager`; applied in `dashboarding/use-composed-dashboard.tsx#manageTabberLayout`                                                                                                                                   |
| Undo/redo      | `useEditModeWithHistory` — `hooks/use-edit-mode-with-history.tsx#useEditModeWithHistory` (not exported)                                                                                                                                                                                |
| Config         | `EditModeConfig` — `dashboarding/types.ts#EditModeConfig` (public type, `public-api/public.ts#EditModeConfig`)                                                                                                                                                                         |

## Contract

Drop zone model (`types.ts#DropType`), every zone a `useDroppable` with id `DroppableZone/${id}` (`components/droppable-zone.tsx#DroppableZone`):

```ts
export enum DropType {
  PLACE_LEFT = 'PLACE_LEFT',
  PLACE_RIGHT = 'PLACE_RIGHT',
  SWAP = 'SWAP',
  NEW_ROW = 'NEW_ROW',
}
```

| Overlay                                                     | Rendered                                                                                                                                                               | Zones (`id` passed to `DroppableZone`)                                                                                                                                             |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CellDropOverlay` (`cell-drop-overlay.tsx#CellDropOverlay`) | on every cell except the dragged one, while dragging (`editable-layout.tsx#EditableLayout`)                                                                            | full-cell `${DropType.SWAP}/${widgetId}`; left 35% `${DropType.PLACE_LEFT}/${widgetId}`; right 35% `${DropType.PLACE_RIGHT}/${widgetId}` (`cell-drop-overlay.tsx#CellDropOverlay`) |
| `RowDropOverlay` (`row-drop-overlay.tsx#RowDropOverlay`)    | above each row (`id` `${columnIndex}-${rowIndex}`, `editable-layout.tsx#EditableLayout`) and once per column as `isLastRow` (`id` `${columnIndex}`, `#EditableLayout`) | `${DropType.NEW_ROW}/${id}` (`row-drop-overlay.tsx#RowDropOverlay`)                                                                                                                |

Collision detection prefers `pointerWithin`, falling back to `rectIntersection` (`editable-layout.tsx#collisionDetection`), so overlapping side/swap zones resolve by pointer position.

Drag handle: `DraggableWidgetWrapper` (`draggable-widget-wrapper.tsx#DraggableWidgetWrapper`) registers `useDraggable` id `DraggableWidgetWrapper/${widgetId}` (`#DraggableWidgetWrapper`) and renders `data-testid={`draggable-widget-${id}`}` (`#DraggableWidgetWrapper`, inline template literal, not a constant). It hands `WidgetDragHandle` (`#WidgetDragHandle`) to the header: `withActivator` wraps the drag icon (`createDragIconItem`, `drag-icon-header-item.tsx#createDragIconItem`, `aria-label="drag-handle"` `#withActivator`, header id `WidgetHeaderTargets.DragIcon`), `withGrabArea` wraps the other title-row items listed in `DRAGGABLE_HEADER_ITEM_IDS` (`editable-layout.tsx#DRAGGABLE_HEADER_ITEM_IDS`) so the whole title row drags. Activation requires `DRAG_ACTIVATION_DISTANCE_PX = 5` (`const.ts#DRAG_ACTIVATION_DISTANCE_PX`).

Resize: `ResizableColumns` (`resizable-columns.tsx#ResizableColumns`, `data-testid={`resizable-column-${i}`}` `#ResizableColumns`, `aria-label` `column-resize-handle` `#setCurrentlyResizingColumnIndex`) is used twice — for dashboard columns (`editable-layout.tsx#EditableLayout`) and for the cells inside each row (`#EditableLayout`, resizing disabled while a row has hidden cells, `#disableResize`). The delta is clamped so both neighbours stay within min/max and the pair still sums to 100% (`resizable-columns.tsx#minDelta`); widths round to 2 decimals (`#setInternalWidths`) and `onWidthsChange` fires once on drag end (`#ResizableColumns`). `ResizableRow` (`resizable-row.tsx#ResizableRow`, `data-testid={`resizable-row-${id}`}` `#ResizableRow`, `aria-label` `row-resize-handle` `#ResizableRow`) reports height on drag end (`#ResizableRow`); `EditableLayout` subtracts `WIDGET_HEADER_HEIGHT = 32` before storing (`editable-layout.tsx#changedLayout`) and adds it back in the cell CSS (`#transform`). A row whose widgets all have auto height (offered by their abilities' `layout.autoHeight`, plugins resolved through the widget definition registry, and switched on with `styleOptions.isAutoHeight`) renders as a plain `SimpleRow` with no resize line (`editable-layout-row.tsx#EditableLayoutRow`). A filter widget is never one of them on a dashboard: the translator drops `isAutoHeight` for it. Its height is instead fitted **once**, for every filter type and for a row of several dimensions alike (a row wraps onto more lines as chips do): a host sets `fitHeight` on the copy it renders right after its editor applied the widget, `FilterWidget` reports the whole widget height its filters need through `onFitHeightChange` — value chips only once they are on screen, never the List shown while their values load, and a row of several dimensions only once every filter in it has reported its own height, so a value-chips dimension still loading holds the whole row's report (`filter-widget-row.tsx`) — and `useChipsHeightFit` (`use-chips-height-fit.ts#useChipsHeightFit`, applied to every cell at `editable-layout.tsx#withChipsHeightFit`, `#widgetProps`) sets the row to it during `CHIPS_FIT_WINDOW_MS = 1500` from the first report — exactly in a row of its own, grow-only beside other widgets — through the same `onRowHeightChange` a drag uses. From then on the row is resized by hand like any other. Otherwise the row's height is the tallest stored cell height or, for a cell without one, its widget's declared `layout.defaultSize.height` (`getRowHeight`, `helpers.ts#getRowHeight`): the tabber's 32 px button bar, a plugin's declared size.

Limits (`const.ts#MIN_ROW_HEIGHT`): `MIN_ROW_HEIGHT = 60`, `MAX_ROW_HEIGHT = 1500`, `MIN_COLUMN_WIDTH = 128`, `MAX_COLUMN_WIDTH = Infinity`; cell-level `minHeight/maxHeight/minWidth/maxWidth` override them (`helpers.ts#getRowMaxHeight`).

Header menu items added per cell (`editable-layout.tsx#customizedProps`): `WidgetHeaderMenuTargets.DeleteWidget` when `deleteWidgetEnabled` (default `true`), and `WidgetHeaderMenuTargets.DistributeEqualWidth` always.

Layout helpers (`helpers.ts`, all pure, return a new layout): `#updateRowHeight`, `#updateLayoutWidths` (columns when no parent indexes, else cells), `#swapWidgetsInLayout`, `#addCellInNewColumnRow`, `#removeWidgetFromLayoutColumn`, `#moveWidgetInNewRow`, `#removeWidgetsFromLayoutRow`, `#clearColumnFromEmptyRows`, `#moveWidgetAsideAnother`, `#deleteWidgetFromLayout`, `#deleteWidgetsFromLayout`, `#findDeletedWidgetsFromLayout`, `#distributeEqualWidthInRow`, `#updateLayoutAfterDragAndDrop` (dispatch on `DropType`), `#updateColumnsCountInLayout`, `#getRowHeight`, `#getRowMaxHeight`, `#getRowMinHeight`, `#getColumnMinWidths`, `#getColumnMaxWidths`.

`useEditModeWithHistory` (`use-edit-mode-with-history.tsx#useEditModeWithHistory`): wraps `useStateWithHistory(initialLayout, { capacity: historyCapacity })` (default `20`, `#historyCapacity`); `hasChanges = currentIndex !== 0` (`#hasChanges`); Apply calls `onApply(layout)` then `clearHistory()` (`#clearHistory`); Cancel resets to `initialLayout`, clears history, then `onCancel()` (`#onCancel`); a deep change of `initialLayout` (JSON compare) also resets (`#useEditModeWithHistory`). Toolbar `data-testid="csdk-edit-mode-toolbar"` (`#toolbar`) with undo/redo icon buttons and Cancel/Apply, Apply disabled while `!hasChanges` (`#toolbar`).

Displayed layout: `tabberLayoutManager.manageLayout(layoutOverride ?? document.layout)` (`dashboarding/use-composed-dashboard.tsx#widgetsLayout`, `#widgetsWithFilterAndJtd`); there is no forced-layout override any more — `setWidgetsLayout` writes the pre-tabber layout of the store.

## How it connects

- `Dashboard` (`dashboarding/dashboard.tsx#Dashboard`): `isHistoryEnabled = editMode.enabled && applyChangesAsBatch.enabled`; the history is seeded with the store's layout (`#Dashboard`) and resets whenever that layout changes (host prop, controller write). When on, `EditableLayout.onLayoutChange` goes to `setEditModeLayoutWithHistory` and the buffer is shown as the view-only `layoutOverride` (`#layoutOverride`) until Apply calls `handleLayoutChange`; when off every gesture calls it immediately. `handleLayoutChange` dispatches `layout/set` (`#handleLayoutChange`); the store announces `'widgetsPanel/layout/updated'`, then `'widgets/deleted'` for dropped ids (via `findDeletedWidgetsFromLayout`) and `'filters/updated'` when a dropped FilterWidget took its filter along — see [dashboard-controller](./dashboard-controller.md). See [dashboard-components](./dashboard-components.md) and [dashboard-header](./dashboard-header.md) for where the toolbar item is placed.
- `DashboardById` maps `'widgetsPanel/layout/updated'` to `UseDashboardModelActionType.WIDGETS_PANEL_LAYOUT_UPDATE` (`dashboard-model/use-dashboard-model/use-dashboard-model-utils.ts#dashboardChangeEventToUseDashboardModelAction`) — persistence is in [dashboard-model-reducer](./dashboard-model-reducer.md) / [persistence-manager](./persistence-manager.md).
- `useComposedDashboardInternal` derives the rendered layout with the tabber's manager (`dashboarding/use-composed-dashboard.tsx#useComposedDashboardInternal`); its `setWidgetsLayout` is `controller.setWidgetsLayout` on the pre-tabber layout ([composed-dashboard](./composed-dashboard.md)); hidden tabber cells are what `EditableLayout` skips (`editable-layout/editable-layout.tsx#visibleCells`). See [widget-actions](./widget-actions.md).
- `config.widgetsPanel.editMode.showDragHandleIcon` / `deleteWidget.enabled` reach the component through `DashboardContainer` (`components/dashboard-container.tsx#DashboardContainer`); duplicate/rename items come from [widget-actions](./widget-actions.md), not from here.

## Invariants and traps

1. `SmartPointerSensor` exists because dnd-kit's `PointerSensor` would steal pointer-down from the inline title editor; it refuses non-primary buttons and anything matching `NON_DRAGGABLE_SELECTOR` (`input, textarea, select, button, [contenteditable]..., [data-no-dnd]`, `smart-pointer-sensor.ts#NON_DRAGGABLE_SELECTOR`). Mark new interactive header content with `data-no-dnd`.
2. Each resize line lives in its _own_ `DndContext` (`resizable-columns.tsx#ResizableColumns`, `resizable-row.tsx#ResizableRow`), separate from the move context; a drag-end in one never reaches the other. `DraggableLine` ids are bare indexes (`${columnIndex}`, row `id`), unique only inside their context.
3. `EditableLayout` keeps an internal `useSyncedState(layout)` copy and calls `onLayoutChange` _and_ `setInternalLayout` on every gesture (`editable-layout.tsx#handleDragEnd`); callers must still pass the new layout back or the next sync resets it.
4. Hidden cells (tabber) are excluded from `rowWidths` and widths are evened out (`#visibleCells`) — do not persist those evened values; they never reach `onLayoutChange` because resize is disabled for such rows (`#disableResize`).
5. `updateLayoutWidths` silently returns the input when the widths array length mismatches (`helpers.ts#updateLayoutWidths`, `#updateLayoutWidths`); a no-op resize is the symptom of a stale `widths` array.
6. The `DeleteWidget` menu item removes the cell only; the dashboard filter behind a deleted FilterWidget is removed by the store's `layout/set` transformer (`withLayout`, `state/transformers/with-layout.ts#withLayout`, through `withoutLinkedFilterWidgetFilters`), driven by `findDeletedWidgetsFromLayout`. In batch mode that happens on Apply, not while editing.
7. Batch mode disables duplicate, rename and convert-filter-to-widget (`dashboarding/use-composed-dashboard.tsx#shouldEnableWidgetDuplication`, `#shouldEnableWidgetRenaming`, `#enabled`) because those are persisted immediately and could not be undone; keep that coupling if `applyChangesAsBatch` changes.

## Related

- [Dashboard components](./dashboard-components.md) - `Dashboard`/`DashboardContainer`, the edit toggle and view-mode `ContentPanel`
- [Widget actions](./widget-actions.md) - tabber layout manager, duplicate/rename items that share the header menu
- [Dashboard store and DashboardController](./dashboard-controller.md) - `layout/set`, its events and the linked-filter cleanup
- [Dashboard model](./dashboard-model.md) - `WidgetsPanelLayout` / `WidgetsPanelCell` schema the helpers transform
- [Dashboard model reducer](./dashboard-model-reducer.md) - `WIDGETS_PANEL_LAYOUT_UPDATE` and widget deletion persistence
