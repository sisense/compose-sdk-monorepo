---
title: WidgetContainerStyleOptions
---

# Interface WidgetContainerStyleOptions

Style settings defining the look and feel of widget itself and widget header.

## Properties

### backgroundColor

> **backgroundColor**?: `string`

Widget background color.

Affects chart background color as well.

***

### border

> **border**?: `boolean`

Widget container border toggle.

***

### borderColor

> **borderColor**?: `string`

Widget container border color.

***

### cornerRadius

> **cornerRadius**?: [`RadiusSizes`](../type-aliases/type-alias.RadiusSizes.md)

Corner radius of the widget container.

***

### header

> **header**?: `object`

Widget header styles.

#### Type declaration

> ##### `header.backgroundColor`
>
> **backgroundColor**?: `string`
>
> Header background color.
>
> ##### `header.dividerLine`
>
> **dividerLine**?: `boolean`
>
> Toggle of the divider line between widget header and chart.
>
> ##### `header.dividerLineColor`
>
> **dividerLineColor**?: `string`
>
> Divider line color.
>
> ##### `header.hidden`
>
> **hidden**?: `boolean`
>
> Header visibility toggle.
>
> ##### `header.titleAlignment`
>
> **titleAlignment**?: [`AlignmentTypes`](../type-aliases/type-alias.AlignmentTypes.md)
>
> Header title alignment.
>
> ##### `header.titleTextColor`
>
> **titleTextColor**?: `string`
>
> Header title text color.
>
>

***

### shadow

> **shadow**?: [`ShadowsTypes`](../type-aliases/type-alias.ShadowsTypes.md)

Shadow level of the widget container.

Effective only when spaceAround is defined.

***

### spaceAround

> **spaceAround**?: [`SpaceSizes`](../type-aliases/type-alias.SpaceSizes.md)

Space between widget container edge and the chart.
