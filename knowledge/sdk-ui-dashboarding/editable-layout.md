---
type: Component
title: Editable layout
description: The dnd-kit based widgets-panel editor (drag to move, drag lines to resize, header menu to delete) plus the layout-manager and undo/redo hooks that decide what the editor shows and when its result is applied.
resource: packages/sdk-ui/src/domains/dashboarding/components/editable-layout
tags: [sdk-ui, dashboarding, component, layout]
---

## Purpose

`EditableLayout` renders a `WidgetsPanelLayout` as resizable columns of resizable rows of draggable widget cells and emits a new immutable layout on every completed gesture. This doc also covers the two hooks that sit around it: `useWidgetsLayoutManagement` (`hooks/use-widgets-layout.ts`), which derives the displayed layout through managers such as the tabber, and `useEditModeWithHistory` (`hooks/use-edit-mode-with-history.tsx`), which buffers edits with undo/redo until Apply.

## Entry point

| What            | Where                                                                                                                                                                                                                                                                               |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component       | `EditableLayout` — `packages/sdk-ui/src/domains/dashboarding/components/editable-layout/editable-layout.tsx:190`; props `EditableLayoutProps` — `:149` (`layout`, `widgets`, `onLayoutChange`, `config.showDragHandleIcon`, `config.deleteWidgetEnabled`); not exported from sdk-ui |
| Mounted by      | `DashboardContainer` when `editMode` — `components/dashboard-container.tsx:123-132`                                                                                                                                                                                                 |
| Drag data       | `DropType`, `EditableLayoutDragData`, `EditableLayoutDropData` — `types.ts:4`, `:26`, `:44`                                                                                                                                                                                         |
| Sensor          | `SmartPointerSensor` — `smart-pointer-sensor.ts:25`                                                                                                                                                                                                                                 |
| Layout math     | `helpers.ts` (see list below)                                                                                                                                                                                                                                                       |
| Layout managers | `useWidgetsLayoutManagement`, `WidgetPanelLayoutManager` — `hooks/use-widgets-layout.ts:23`, `:7`                                                                                                                                                                                   |
| Undo/redo       | `useEditModeWithHistory` — `hooks/use-edit-mode-with-history.tsx:119` (not exported)                                                                                                                                                                                                |
| Config          | `EditModeConfig` — `types.ts:313` (public type, `public-api/public.ts:46`)                                                                                                                                                                                                          |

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
| `CellDropOverlay` (`cell-drop-overlay.tsx:70`) | on every cell except the dragged one, while dragging (`editable-layout.tsx:411-418`)                                                                 | full-cell `${DropType.SWAP}/${widgetId}`; left 35% `${DropType.PLACE_LEFT}/${widgetId}`; right 35% `${DropType.PLACE_RIGHT}/${widgetId}` (`:85`, `:98`, `:109`) |
| `RowDropOverlay` (`row-drop-overlay.tsx:50`)   | above each row (`id` `${columnIndex}-${rowIndex}`, `editable-layout.tsx:330-334`) and once per column as `isLastRow` (`id` `${columnIndex}`, `:430`) | `${DropType.NEW_ROW}/${id}` (`:59`)                                                                                                                             |

Collision detection prefers `pointerWithin`, falling back to `rectIntersection` (`editable-layout.tsx:294-297`), so overlapping side/swap zones resolve by pointer position.

Drag handle: `DraggableWidgetWrapper` (`draggable-widget-wrapper.tsx:81`) registers `useDraggable` id `DraggableWidgetWrapper/${widgetId}` (`:88`) and renders `data-testid={`draggable-widget-${id}`}` (`:124`, inline template literal, not a constant). It hands `WidgetDragHandle` (`:36`) to the header: `withActivator` wraps the drag icon (`createDragIconItem`, `drag-icon-header-item.tsx:29`, `aria-label="drag-handle"` `:41`, header id `WidgetHeaderTargets.DragIcon`), `withGrabArea` wraps the other title-row items listed in `DRAGGABLE_HEADER_ITEM_IDS` (`editable-layout.tsx:60-66`) so the whole title row drags. Activation requires `DRAG_ACTIVATION_DISTANCE_PX = 5` (`const.ts:1`).

Resize: `ResizableColumns` (`resizable-columns.tsx:80`, `data-testid={`resizable-column-${i}`}` `:184`, `aria-label` `column-resize-handle` `:204`) is used twice — for dashboard columns (`editable-layout.tsx:304`) and for the cells inside each row (`:337`, resizing disabled while a row has hidden cells, `:338`). The delta is clamped so both neighbours stay within min/max and the pair still sums to 100% (`resizable-columns.tsx:133-135`); widths round to 2 decimals (`:143`) and `onWidthsChange` fires once on drag end (`:171-176`). `ResizableRow` (`resizable-row.tsx:68`, `data-testid={`resizable-row-${id}`}` `:111`, `aria-label` `row-resize-handle` `:120`) reports height on drag end (`:89-94`); `EditableLayout` subtracts `WIDGET_HEADER_HEIGHT = 32` before storing (`editable-layout.tsx:253`) and adds it back in the cell CSS (`:134-139`). A row whose widgets all have auto height (offered by their abilities' `layout.autoHeight`, plugins resolved through the widget definition registry, and switched on with `styleOptions.isAutoHeight`) renders as a plain `SimpleRow` with no resize line (`editable-layout-row.tsx:36`). Otherwise the row's height is the tallest stored cell height or, for a cell without one, its widget's declared `layout.defaultSize.height` (`getRowHeight`, `helpers.ts:626`): the tabber's 32 px button bar, a plugin's declared size.

Limits (`const.ts:4-8`): `MIN_ROW_HEIGHT = 60`, `MAX_ROW_HEIGHT = 1500`, `MIN_COLUMN_WIDTH = 128`, `MAX_COLUMN_WIDTH = Infinity`; cell-level `minHeight/maxHeight/minWidth/maxWidth` override them (`helpers.ts:641-685`).

Header menu items added per cell (`editable-layout.tsx:386-407`): `WidgetHeaderMenuTargets.DeleteWidget` when `deleteWidgetEnabled` (default `true`), and `WidgetHeaderMenuTargets.DistributeEqualWidth` always.

Layout helpers (`helpers.ts`, all pure, return a new layout): `updateRowHeight :28`, `updateLayoutWidths :73` (columns when no parent indexes, else cells), `swapWidgetsInLayout :136`, `addCellInNewColumnRow :185`, `removeWidgetFromLayoutColumn :224`, `moveWidgetInNewRow :254`, `removeWidgetsFromLayoutRow :301`, `clearColumnFromEmptyRows :325`, `moveWidgetAsideAnother :348`, `deleteWidgetFromLayout :431`, `deleteWidgetsFromLayout :466`, `findDeletedWidgetsFromLayout :490`, `distributeEqualWidthInRow :530`, `updateLayoutAfterDragAndDrop :565` (dispatch on `DropType`), `updateColumnsCountInLayout :609`, `getRowHeight :659`, `getRowMaxHeight :674`, `getRowMinHeight :688`, `getColumnMinWidths :702`, `getColumnMaxWidths :711`.

`useEditModeWithHistory` (`use-edit-mode-with-history.tsx:119`): wraps `useStateWithHistory(initialLayout, { capacity: historyCapacity })` (default `20`, `:123`); `hasChanges = currentIndex !== 0` (`:155`); Apply calls `onApply(layout)` then `clearHistory()` (`:157-160`); Cancel resets to `initialLayout`, clears history, then `onCancel()` (`:162-165`); a deep change of `initialLayout` (JSON compare) also resets (`:145-153`). Toolbar `data-testid="csdk-edit-mode-toolbar"` (`:169`) with undo/redo icon buttons and Cancel/Apply, Apply disabled while `!hasChanges` (`:184`).

`useWidgetsLayoutManagement` (`use-widgets-layout.ts:23`): displayed layout is `flow(...managers.map(m => m.manageLayout))(layout)` unless `setLayout` forced one (`:30`).

## How it connects

- `Dashboard` (`dashboard.tsx:102-166`): `isHistoryEnabled = editMode.enabled && applyChangesAsBatch.enabled`; when on, `EditableLayout.onLayoutChange` goes to `setEditModeLayoutWithHistory` and only Apply calls `handleLayoutChange`; when off every gesture calls it immediately. `handleLayoutChange` emits `'widgetsPanel/layout/updated'` and, via `findDeletedWidgetsFromLayout`, `'widgets/deleted'` (`:134-151`). See [dashboard-components](./dashboard-components.md) and [dashboard-header](./dashboard-header.md) for where the toolbar item is placed.
- `DashboardById` maps `'widgetsPanel/layout/updated'` to `UseDashboardModelActionType.WIDGETS_PANEL_LAYOUT_UPDATE` (`dashboard-model/use-dashboard-model/use-dashboard-model-utils.ts:23-28`) — persistence is in [dashboard-model-reducer](./dashboard-model-reducer.md) / [persistence-manager](./persistence-manager.md).
- `useComposedDashboardInternal` feeds `useWidgetsLayoutManagement` with the tabber's manager (`use-composed-dashboard.tsx:381-390`) and exposes its `setLayout` as `setWidgetsLayout` ([composed-dashboard](./composed-dashboard.md)); hidden tabber cells are what `EditableLayout` skips (`editable-layout.tsx:306-315`). See [widget-actions](./widget-actions.md).
- `config.widgetsPanel.editMode.showDragHandleIcon` / `deleteWidget.enabled` reach the component through `DashboardContainer` (`dashboard-container.tsx:128-131`); duplicate/rename items come from [widget-actions](./widget-actions.md), not from here.

## Invariants and traps

1. `SmartPointerSensor` exists because dnd-kit's `PointerSensor` would steal pointer-down from the inline title editor; it refuses non-primary buttons and anything matching `NON_DRAGGABLE_SELECTOR` (`input, textarea, select, button, [contenteditable]..., [data-no-dnd]`, `smart-pointer-sensor.ts:6-7`). Mark new interactive header content with `data-no-dnd`.
2. Each resize line lives in its _own_ `DndContext` (`resizable-columns.tsx:188`, `resizable-row.tsx:114`), separate from the move context; a drag-end in one never reaches the other. `DraggableLine` ids are bare indexes (`${columnIndex}`, row `id`), unique only inside their context.
3. `EditableLayout` keeps an internal `useSyncedState(layout)` copy and calls `onLayoutChange` _and_ `setInternalLayout` on every gesture (`editable-layout.tsx:227-229`); callers must still pass the new layout back or the next sync resets it.
4. Hidden cells (tabber) are excluded from `rowWidths` and widths are evened out (`:306-311`) — do not persist those evened values; they never reach `onLayoutChange` because resize is disabled for such rows (`:336`).
5. `updateLayoutWidths` silently returns the input when the widths array length mismatches (`helpers.ts:76-78`, `:105-107`); a no-op resize is the symptom of a stale `widths` array.
6. The `DeleteWidget` menu item removes the cell only; the dashboard filter behind a deleted FilterWidget is removed by `useComposedDashboardInternal` (`use-composed-dashboard.tsx:441-471`), driven by `findDeletedWidgetsFromLayout`.
7. Batch mode disables duplicate and rename (`use-composed-dashboard.tsx:299-304`, `:319-324`) because those are persisted immediately and could not be undone; keep that coupling if `applyChangesAsBatch` changes.

## Related

- [Dashboard components](./dashboard-components.md) - `Dashboard`/`DashboardContainer`, the edit toggle and view-mode `ContentPanel`
- [Widget actions](./widget-actions.md) - tabber layout manager, duplicate/rename items that share the header menu
- [Dashboard model](./dashboard-model.md) - `WidgetsPanelLayout` / `WidgetsPanelCell` schema the helpers transform
- [Dashboard model reducer](./dashboard-model-reducer.md) - `WIDGETS_PANEL_LAYOUT_UPDATE` and widget deletion persistence
