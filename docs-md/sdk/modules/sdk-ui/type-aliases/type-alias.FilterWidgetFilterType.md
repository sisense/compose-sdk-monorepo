---
title: FilterWidgetFilterType
---

# Type alias FilterWidgetFilterType <Badge type="beta" text="Beta" />

> **FilterWidgetFilterType**: `"calendar"` \| `"chips"` \| `"condition"` \| `"members"` \| `"period"` \| `"range"` \| `"rank"`

`FilterWidgetFilterType` selects the rendering type for a filter widget.

- `'members'`      — searchable member-select dropdown. Implemented.
- `'calendar'`     — calendar taking one date or several, for datetime attributes only. Implemented.
- `'range'`        — range picker for date (From/To fields with a shared calendar) and numeric (Minimum / Maximum fields with a slider) attributes. Implemented.
- `'period'`       — Time Frame: one-click list of ready-made relative windows (Today,
                    Last 7 days, This month, …) for datetime attributes only. Implemented.
- `'condition'`    — condition builder for text (with optional AND/OR chaining), numeric, and date attributes. Implemented.
- `'rank'`         — Top / Bottom N ranking of the attribute's members by a measure fixed by the dashboard
                    designer (see [FilterWidgetProps.rankBy](../interfaces/interface.FilterWidgetProps.md#rankby)), for text, numeric, and datetime attributes. Implemented.
- `'chips'`        — the attribute's values as a row of chips, one value at a time (single select; a click
                    on the selected chip clears the filter), at most the first 50 values, for text and
                    numeric attributes. A datetime attribute renders `'members'` — its chips are the
                    Time Frame's ([FilterWidgetProps.showAsChips](../interfaces/interface.FilterWidgetProps.md#showaschips)). Implemented.

## Example

The following selects the member-select dropdown rendering:
```ts
const filterType: FilterWidgetFilterType = 'members';
```
