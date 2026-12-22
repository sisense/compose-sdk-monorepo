/* eslint-disable */
/**
 * JSON Schema of the public style options of the built-in `pivot` widget type.
 *
 * GENERATED FILE — do not edit. Run `yarn widget-schemas:generate` in `packages/sdk-ui`.
 */
import type { JsonSchema } from '@/domains/widgets/widget-metadata/types';

/** The style options of the `pivot` widget type, as JSON Schema. */
export const styleOptionsSchema: JsonSchema = {
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "headersColor": {
      "type": "boolean",
      "description": "Boolean flag whether to fill header cells with background color."
    },
    "alternatingRowsColor": {
      "type": "boolean",
      "description": "Boolean flag whether to apply background color to alternate rows."
    },
    "alternatingColumnsColor": {
      "type": "boolean",
      "description": "Boolean flag whether to apply background color to alternate columns."
    },
    "membersColor": {
      "type": "boolean",
      "description": "Boolean flag whether to fill row members cells with background color."
    },
    "totalsColor": {
      "type": "boolean",
      "description": "Boolean flag whether to fill totals and subtotals cells with background color."
    },
    "rowsPerPage": {
      "type": "number",
      "description": "Number of rows per page.\n\nDefault value is 25."
    },
    "width": {
      "type": "number",
      "description": "Total width of the component, which is considered in the following order of priority:\n\n1. Value passed to this property (in pixels). 2. Width of the container wrapping this component. 3. Default value of 400px."
    },
    "height": {
      "type": "number",
      "description": "Total height of the component, which is considered in the following order of priority:\n\n1. Value passed to this property (in pixels). 2. Height of the container wrapping this component. 3. Default value of 500px (for component without header) or 525px (for component with header)."
    },
    "isAutoHeight": {
      "type": "boolean",
      "description": "Boolean flag whether the height of the component should be automatically adjusted to fit the content."
    },
    "rowHeight": {
      "type": "number",
      "description": "Manual height of each row (default is 25px)."
    },
    "highlightColor": {
      "type": "string",
      "description": "Color of highlighted cells. If not specified, default value is light yellow (`#ffff9c`)."
    },
    "isAutoContentWidth": {
      "type": "boolean",
      "description": "Boolean flag whether the widths of each vertical column of table cells should be automatically calculated to fit the width of the component, which defaults to '100%' if `width` is not specified.\n\nIf `true`, all vertical columns of table cells will be resized to fit within the component width without requiring horizontal scroll. If a width is also specified in the `dataOptions` item, this will be used to calculate the width in proportion to the total width of the component. Using `isAutoContentWidth: true` with a large number of columns displayed may result in very narrow columns, and is not recommended.\n\nIf `false`, each vertical column of table cells will be calculated to fit the contents, or if specified, the width provided in the corresponding `dataOptions` item. Horizontal scroll will be shown automatically if required."
    },
    "alwaysShowResultsPerPage": {
      "type": "boolean",
      "description": "Boolean flag whether to always show the results per page select.\n\nIf `true`, the results per page select will be shown even if there is only one page of results."
    },
    "fontFamily": {
      "type": "string",
      "description": "Font family of the text in every cell of the pivot table.\n\nOverrides the theme's `typography.fontFamily`. If not specified, the theme font is used."
    },
    "fontSize": {
      "type": "number",
      "description": "Font size of the text in every cell of the pivot table, in pixels.\n\nIf not specified, the default size is used. Rows do not grow to fit a larger font: set  {@link  PivotTableStyleOptions.rowHeight rowHeight }  to match it."
    },
    "textColor": {
      "type": "string",
      "description": "Color of the text in every cell of the pivot table.\n\nOverrides the theme's `chart.textColor`. If not specified, the theme text color is used."
    },
    "tableBackgroundColor": {
      "type": "string",
      "description": "Background color of the pivot table's cells.\n\nOverrides the theme's `chart.backgroundColor`. If not specified or empty, the theme background is used. The default fill colors of alternate rows, alternate columns, headers, members and totals are derived from this background. It is separate from the widget container's `backgroundColor`, so the table and the container around it can have different backgrounds."
    },
    "alternatingRowsFillColor": {
      "type": "string",
      "description": "Background color of alternate rows.\n\nWhen  {@link  PivotTableStyleOptions.alternatingRowsColor alternatingRowsColor }  is not specified, setting this color turns the fill of alternate rows on. When `alternatingRowsColor` is `false`, alternate rows are not filled and this color is ignored. If not specified, a color derived from the background is used."
    },
    "alternatingColumnsFillColor": {
      "type": "string",
      "description": "Background color of alternate columns.\n\nWhen  {@link  PivotTableStyleOptions.alternatingColumnsColor alternatingColumnsColor }  is not specified, setting this color turns the fill of alternate columns on. When `alternatingColumnsColor` is `false`, alternate columns are not filled and this color is ignored. If not specified, a color derived from the background is used."
    }
  },
  "additionalProperties": false,
  "description": "Configuration options that define functional style of the various elements of the PivotTable component."
};
