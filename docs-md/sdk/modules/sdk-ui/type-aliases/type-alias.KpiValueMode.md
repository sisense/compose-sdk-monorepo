---
title: KpiValueMode
---

# Type alias KpiValueMode

> **KpiValueMode**: `"last"` \| `"total"`

Which number becomes the KPI headline when [KpiChartDataOptions.category](../interfaces/interface.KpiChartDataOptions.md#category) is set.
'last' — the last date bucket; 'total' — aggregate over the whole period
(computed by a separate ungrouped query — correct SQL semantics).

The headline follows a highlight on the category's members (for example a dashboard
selection): while it leaves out at least one bucket, 'last' is the last highlighted bucket,
captioned 'MAR 2024 · latest of 3' when there are several, and 'total' is the aggregate over
the highlighted buckets, captioned with the one bucket, the run ('JAN 2024 – MAR 2024') or
their count ('3 selected'). A 'previous-period' comparison then compares the last highlighted
bucket with the bucket right before it; under 'total' it is left out while several buckets are
highlighted, since the headline sums them all. A highlight that leaves out every bucket leaves
no headline value in either mode, so the card shows its no-results state, or
`value.noDataText` when set. A range, relative-date or condition filter on the category is no
highlight: it filters the KPI, sparkline included.
