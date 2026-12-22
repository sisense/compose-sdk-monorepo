---
type: Module
title: Linked narrative figures and widget reveal
description: How a dashboard answers a narrative widget about the widgets its figures link to, and the revealWidget helper that scrolls a widget into view and highlights it.
resource: packages/sdk-ui/src/domains/dashboarding
tags: [sdk-ui, dashboarding, narrative, highlight]
---

## Purpose

A narrative's text may link a figure to its source widget, `[**$5.9M**](widget:<target>)`. The narrative widget renders such a figure as an interactive metric only when its host supplies `widgetLinks`: a title lookup for the tooltip and a click handler. Inside a `Dashboard`, the container builds those answers from its own widgets and layout and hands them to every narrative widget; a click scrolls the source widget's layout cell into view and highlights it with `revealWidget`, which hosts outside the SDK dashboard (Fusion) use directly.

## Entry point

| What        | Where                                                                                                                                                                                                                                           |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Helper      | `revealWidget(element, { color })` → stop function (@sisenseInternal) — `packages/sdk-ui/src/domains/dashboarding/reveal-widget/reveal-widget.ts#revealWidget`                                                                                  |
| Types       | `#RevealWidgetOptions` (@sisenseInternal); `REVEAL_WIDGET_ATTRIBUTE = 'data-csdk-reveal-widget'` `#REVEAL_WIDGET_ATTRIBUTE` (not entry-exported)                                                                                                |
| Hook        | `useDashboardWidgetLinks(widgets, layout, panelRef)` (not exported) — `packages/sdk-ui/src/domains/dashboarding/hooks/use-dashboard-widget-links.ts#useDashboardWidgetLinks`                                                                    |
| Transformer | `withNarrativeWidgetLinks(widgetLinks)(widgets)` (not exported) — `packages/sdk-ui/src/domains/narrative/core/with-narrative-widget-links.ts#withNarrativeWidgetLinks`                                                                          |
| Contract    | `NarrativeWidgetLinks` — `packages/sdk-ui/src/domains/narrative/components/narrative/types.ts#NarrativeWidgetLinks`; `NarrativeWidgetProps.widgetLinks` (@sisenseInternal) — `domains/widgets/components/narrative-widget/types.ts#widgetLinks` |
| Export      | `modules/sisense-internal/public-api/sisense-internal.ts#revealWidget`                                                                                                                                                                          |

## Contract

```ts
type NarrativeWidgetLinks = {
  /** Name of the widget behind `target`, or `undefined` when that widget is not on the page. */
  getWidgetTitle: (target: string) => string | undefined;
  /** Called when a figure whose widget is on the page is clicked. */
  onWidgetLinkClick: (target: string) => void;
};
```

The narrative widget resolves `target` to a widget id before asking (a query index on the `/queries` route, the oid itself on the dashboard route), so the dashboard's answers are keyed by widget id.

### What the dashboard answers (`use-dashboard-widget-links.ts#useDashboardWidgetLinks`)

- A widget is on the page when `getNarrativeSiblings(widgets, layout)` keeps it (`domains/narrative/core/with-narrative-siblings.ts#getNarrativeSiblings`): visible in the layout and not a narrative. Its title is `widget.title`, or `''` for a widget without one; anything else gives `undefined`.
- A click finds the cell by `[data-widget-id]` under the widgets panel (`findWidgetCell`, `use-dashboard-widget-links.ts#findWidgetCell`) and calls `revealWidget(cell, { color: themeSettings.general.brandColor })`.

### Highlight timeline (`reveal-widget.ts#FADE_IN_MS`, `#highlight`)

`scrollIntoView({ block: 'center' })` (`behavior: 'auto'` with reduced motion), then a `requestAnimationFrame` wait until half the widget, or half the viewport for a taller widget, is in view, the scroll has not moved for 3 frames, or 2 s pass. Then one 2.5 s timeline on two layers, both from `fadeInAndOut` (`#fadeInAndOut`): a 5 px inset ring in the colour on `::after` and a 25 % tint on `::before` (`mix-blend-mode: darken`), transparent → full in 0.35 s ease-out, held to 2.2 s, transparent by 2.5 s. Reduced motion: a still ring, no tint. One highlight at a time: a new call, or the returned function, cancels the previous one.

### Host contract

- The element must be positioned (the containing block of `inset: 0` pseudo-elements) and must not draw its own `::before` / `::after`: the page rule (`reveal-widget.ts#REVEAL_WIDGET_RULE`) styles both while the element carries `data-csdk-reveal-widget`.
- The rule is added once per document as `<style data-csdk-reveal-widget-rule>`, with the nonce of a `meta[property=csp-nonce]` tag (`ensureRevealWidgetRule`, `#ensureRevealWidgetRule`).
- Nothing is written to the element's `style`; the attribute is removed when the highlight ends or is stopped.

## How it connects

- `DashboardContainer` builds the answers and decorates the widgets right before rendering (`components/dashboard-container.tsx#panelRef`), and passes the decorated list to both `EditableLayout` (`#EditableLayout`) and `ContentPanel` (`#ContentPanel`); `panelRef` sits on `ContentPanelWrapper` (`#ContentPanelWrapper`). See [Dashboard and DashboardById](./dashboard-components.md).
- Both layouts mark each widget's cell with `data-widget-id`: `ContentPanel`'s `Subcell` (`content-panel.tsx#ContentPanel`, positioned at `dashboard-container.tsx#DashboardContainer` for this) and `EditableLayout`'s `Cell` (`editable-layout.tsx#EditableLayout`, already `position: relative` at `#Cell`). See [Editable layout](./editable-layout.md).
- `CommonWidget` picks the host of the widget's family from `FAMILY_HOSTS` and spreads the props into it, so `widgetLinks` reaches `NarrativeWidget` unchanged (`domains/widgets/components/common-widget/common-widget.tsx#FAMILY_HOSTS`, `#CommonWidget`).

## Invariants and traps

1. The decoration happens in the container, after `useComposedDashboardInternal` and module customizations — they never see `widgetLinks`, and it is not persisted.
2. `withNarrativeWidgetLinks` keeps `widgetLinks` a narrative already carries, so a host's own answers win over the dashboard's.
3. A cell that draws its own `::before` / `::after` would be restyled for 2.5 s; keep pseudo-elements off the cells that carry `data-widget-id`.
4. `isolation: isolate` makes the revealed element a stacking context only while it is marked; overlays inside a cell that are not portalled stay under its siblings for that time.

## Related

- [Dashboard and DashboardById](./dashboard-components.md) - the container that wires it
- [Editable layout](./editable-layout.md) - the edit-mode cells it reveals
- [Dashboarding overview](./overview.md) - public-API levels
