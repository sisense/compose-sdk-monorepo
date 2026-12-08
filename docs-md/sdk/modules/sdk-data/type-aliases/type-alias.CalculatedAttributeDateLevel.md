---
title: CalculatedAttributeDateLevel
---

# Type alias CalculatedAttributeDateLevel

> **CalculatedAttributeDateLevel**: `"AggHours"` \| `"AggMinutesRoundTo1"` \| `"AggMinutesRoundTo15"` \| `"AggMinutesRoundTo30"` \| `"Days"` \| `"Hours"` \| `"Minutes"` \| `"MinutesRoundTo15"` \| `"MinutesRoundTo30"` \| `"Months"` \| `"Quarters"` \| `"Seconds"` \| `"Weeks"` \| `"Years"`

Date level of a `datetime` calculated attribute: the same levels a date dimension offers
(for example `DM.Commerce.Date.Months`).

The `Agg*` levels group by the time of day across all dates (hours or minutes of day).
Support for `Seconds` depends on the data source, as it does for a date dimension.
Filters do not support the `Hours`, `MinutesRoundTo30`, `MinutesRoundTo15`, `Minutes` and
`Seconds` levels, as for a date dimension.
