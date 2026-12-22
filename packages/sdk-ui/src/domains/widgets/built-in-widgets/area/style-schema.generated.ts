/* eslint-disable */
/**
 * JSON Schema of the public style options of the built-in `area` widget type.
 *
 * GENERATED FILE — do not edit. Run `yarn widget-schemas:generate` in `packages/sdk-ui`.
 */
import type { JsonSchema } from '@/domains/widgets/widget-metadata/types';

/** The style options of the `area` widget type, as JSON Schema. */
export const styleOptionsSchema: JsonSchema = {
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "markers": {
      "$ref": "#/definitions/Markers",
      "description": "Configuration for markers - symbols or data points that highlight specific values."
    },
    "navigator": {
      "$ref": "#/definitions/Navigator",
      "description": "Configuration for navigator - zoom/pan tool for large datasets in a chart."
    },
    "xAxis": {
      "$ref": "#/definitions/AxisLabel",
      "description": "Configuration for X axis."
    },
    "yAxis": {
      "$ref": "#/definitions/AxisLabel",
      "description": "Configuration for Y axis."
    },
    "y2Axis": {
      "$ref": "#/definitions/AxisLabel",
      "description": "Configuration for second Y axis."
    },
    "legend": {
      "$ref": "#/definitions/LegendOptions",
      "description": "Configuration for legend - a key that provides information about the data series or colors used in chart."
    },
    "dataLimits": {
      "$ref": "#/definitions/DataLimits",
      "description": "Data limit for series or categories that will be plotted."
    },
    "width": {
      "type": "number",
      "description": "Total width of the component, which is considered in the following order of priority:\n\n1. Value passed to this property (in pixels). 2. Width of the container wrapping this component. 3. Default value of 400px."
    },
    "height": {
      "type": "number",
      "description": "Total height of the component, which is considered in the following order of priority:\n\n1. Value passed to this property (in pixels). 2. Height of the container wrapping this component. 3. Default value of 400px (for component without header) or 425px (for component with header)."
    },
    "line": {
      "$ref": "#/definitions/LineOptions",
      "description": "Configuration that defines line style."
    },
    "subtype": {
      "$ref": "#/definitions/AreaSubtype",
      "description": "Subtype of AreaChart."
    },
    "seriesLabels": {
      "$ref": "#/definitions/SeriesLabels",
      "description": "Configuration for series labels - titles/names identifying data series in a chart."
    },
    "totalLabels": {
      "$ref": "#/definitions/TotalLabels",
      "description": "Configuration for total labels Only supported for stacked chart subtypes."
    }
  },
  "additionalProperties": false,
  "description": "Configuration options that define functional style of the various elements of AreaChart.",
  "definitions": {
    "AreaSubtype": {
      "type": "string",
      "enum": [
        "area/basic",
        "area/stacked",
        "area/stacked100",
        "area/spline",
        "area/stackedspline",
        "area/stackedspline100"
      ],
      "description": "Property of  {@link  AreaStyleOptions } .\n\nSubtype of AreaChart.\n\nThe possible values are:\n\n- `area/basic` - straight lines showing areas that overlap so that smaller areas appear on top of larger areas and cover them.\n- `area/stacked` - straight lines showing areas that are stacked on top of each other and do not overlap.\n- `area/stacked100` - straight lines showing areas that are stacked on top of each other but do not overlap so that the combined area is stretched to the top representing 100%.\n- `area/spline` - curved lines showing areas that overlap so that smaller areas appear on top of larger areas and cover them.\n- `area/stackedspline` - curved lines showing areas that are stacked on top of each other and do not overlap.\n- `area/stackedspline100` - curved lines showing areas that are stacked on top of each other but do not overlap so that the combined area is stretched to the top representing 100%."
    },
    "AxisLabel": {
      "type": "object",
      "properties": {
        "enabled": {
          "type": "boolean",
          "description": "Boolean flag that defines if this axis should be shown on the chart."
        },
        "gridLines": {
          "type": "boolean",
          "description": "Boolean flag that defines if grid lines should be shown on the chart."
        },
        "intervalJumps": {
          "type": "number",
          "description": "Interval of the tick marks (jumps) in axis units."
        },
        "isIntervalEnabled": {
          "type": "boolean",
          "description": "Boolean flag that defines if tick marks should be shown on the axis."
        },
        "labels": {
          "type": "object",
          "properties": {
            "enabled": {
              "type": "boolean",
              "description": "Boolean flag that defines if labels should be shown on the axis."
            }
          },
          "required": [
            "enabled"
          ],
          "additionalProperties": false,
          "description": "Configuration for labels on the axis."
        },
        "logarithmic": {
          "type": "boolean",
          "description": "Boolean flag that defines if the axis should have logarithmic scale."
        },
        "min": {
          "type": "number",
          "description": "The minimum value of the axis. If 'undefined' the min value is automatically calculated."
        },
        "max": {
          "type": "number",
          "description": "The maximum value of the axis. If 'undefined' the max value is automatically calculated."
        },
        "templateMainYHasGridLines": {
          "type": "boolean",
          "description": "Boolean flag that defines if the Y axis should have grid lines extending the ticks across the plot area."
        },
        "title": {
          "type": "object",
          "properties": {
            "enabled": {
              "type": "boolean",
              "description": "Boolean flag that defines if title should be shown."
            },
            "text": {
              "type": "string",
              "description": "Textual content of the title."
            }
          },
          "required": [
            "enabled"
          ],
          "additionalProperties": false,
          "description": "Configuration for title of the axis."
        },
        "x2Title": {
          "$ref": "#/definitions/X2Title",
          "description": "Configuration for title of the second X axis."
        }
      },
      "additionalProperties": false,
      "description": "Options that define configuration for certain chart axis."
    },
    "ColorValue": {
      "type": "string",
      "description": "A color value that can be a CSS color string, hex value, or rgba/hsla string."
    },
    "DashStyle": {
      "type": "string",
      "enum": [
        "Solid",
        "ShortDash",
        "ShortDot",
        "ShortDashDot",
        "ShortDashDotDot",
        "Dot",
        "Dash",
        "LongDash",
        "DashDot",
        "LongDashDot",
        "LongDashDotDot"
      ],
      "description": "Configuration that defines line dash type."
    },
    "DataLimits": {
      "type": "object",
      "properties": {
        "seriesCapacity": {
          "type": "number",
          "description": "Maximum number of series to chart."
        },
        "categoriesCapacity": {
          "type": "number",
          "description": "Maximum number of categories to chart."
        }
      },
      "additionalProperties": false,
      "description": "Configuration that limits the series or categories that are charted."
    },
    "EndCapType": {
      "type": "string",
      "enum": [
        "Round",
        "Square"
      ],
      "description": "Configuration that defines line end cap type."
    },
    "GradientColor": {
      "anyOf": [
        {
          "$ref": "#/definitions/LinearGradientColor"
        },
        {
          "$ref": "#/definitions/RadialGradientColor"
        }
      ],
      "description": "Enhanced gradient color options that provide better type safety and developer experience.\n\nThis is a discriminated union that allows for either linear or radial gradients, with comprehensive type checking and better IntelliSense support."
    },
    "GradientPosition": {
      "type": "number",
      "description": "A position value for gradient stops, ranging from 0 (start) to 1 (end)."
    },
    "GradientStop": {
      "type": "object",
      "properties": {
        "position": {
          "$ref": "#/definitions/GradientPosition",
          "description": "Position in the gradient where 0 is the start and 1 is the end. Must be between 0 and 1 inclusive."
        },
        "color": {
          "$ref": "#/definitions/ColorValue",
          "description": "Color at this position. Can be any valid CSS color value."
        }
      },
      "required": [
        "position",
        "color"
      ],
      "additionalProperties": false,
      "description": "A gradient stop defining a color at a specific position in the gradient."
    },
    "LegendItemsOptions": {
      "type": "object",
      "properties": {
        "layout": {
          "type": "string",
          "enum": [
            "horizontal",
            "vertical",
            "proximate"
          ],
          "description": "Layout direction for legend items.\n\nCan be one of 'horizontal' or 'vertical' or 'proximate'. When 'proximate', the legend items will be placed as close as possible to the graphs they're representing, except in inverted charts or when the legend position doesn't allow it."
        },
        "distance": {
          "type": "number",
          "description": "Distance between legend items in pixels."
        },
        "marginTop": {
          "type": "number",
          "description": "Top margin applied to each legend item, in pixels."
        },
        "marginBottom": {
          "type": "number",
          "description": "Bottom margin applied to each legend item, in pixels."
        },
        "width": {
          "type": "number",
          "description": "Width of legend items, in pixels."
        },
        "textStyle": {
          "$ref": "#/definitions/TextStyle",
          "description": "Styling for legend items text."
        }
      },
      "additionalProperties": false,
      "description": "Configuration for individual legend items."
    },
    "LegendOptions": {
      "type": "object",
      "properties": {
        "enabled": {
          "type": "boolean",
          "description": "Boolean flag that defines if legend should be shown on the chart."
        },
        "align": {
          "type": "string",
          "enum": [
            "left",
            "center",
            "right"
          ],
          "description": "Horizontal alignment of the legend."
        },
        "verticalAlign": {
          "type": "string",
          "enum": [
            "top",
            "middle",
            "bottom"
          ],
          "description": "Vertical alignment of the legend."
        },
        "maxHeight": {
          "type": "number",
          "description": "Maximum height of the legend in pixels. When the maximum height is exceeded by the number of items in the legend, scroll navigation arrows will appear."
        },
        "margin": {
          "type": "number",
          "description": "Margin in pixels between the legend and the axis labels or plot area."
        },
        "padding": {
          "type": "number",
          "description": "Padding inside the legend, in pixels."
        },
        "backgroundColor": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "$ref": "#/definitions/GradientColor"
            }
          ],
          "description": "Background color of the legend."
        },
        "borderWidth": {
          "type": "number",
          "description": "Width of the legend border in pixels."
        },
        "borderColor": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "$ref": "#/definitions/GradientColor"
            }
          ],
          "description": "Color of the legend border."
        },
        "borderRadius": {
          "type": "number",
          "description": "Border radius in pixels applied to the legend border, if visible."
        },
        "shadow": {
          "type": "boolean",
          "description": "Whether to show shadow on the legend."
        },
        "reversed": {
          "type": "boolean",
          "description": "If `true`, the order of legend items is reversed."
        },
        "rtl": {
          "type": "boolean",
          "description": "If `true`, legend items are displayed right-to-left."
        },
        "floating": {
          "type": "boolean",
          "description": "If `true`, the legend can float over the chart."
        },
        "width": {
          "type": [
            "number",
            "string"
          ],
          "description": "Width of the legend, specified in pixels e.g. `200` or percentage of the chart width e.g. `'30%'`."
        },
        "title": {
          "$ref": "#/definitions/LegendTitleOptions",
          "description": "Configuration for the legend title."
        },
        "items": {
          "$ref": "#/definitions/LegendItemsOptions",
          "description": "Configuration for legend items."
        },
        "symbols": {
          "$ref": "#/definitions/LegendSymbolsOptions",
          "description": "Configuration for legend symbols in pixels."
        },
        "xOffset": {
          "type": "number",
          "description": "Horizontal offset of the legend in pixels, relative to its horizontal alignment specified via `align`."
        },
        "yOffset": {
          "type": "number",
          "description": "Vertical offset of the legend in pixels, relative to its vertical alignment specified via `verticalAlign`."
        }
      },
      "required": [
        "enabled"
      ],
      "additionalProperties": false,
      "description": "Options that define legend - a key that provides information about the data series or colors used in chart."
    },
    "LegendSymbolsOptions": {
      "type": "object",
      "properties": {
        "width": {
          "type": "number",
          "description": "Width of the legend symbol in pixels."
        },
        "height": {
          "type": "number",
          "description": "Height of the legend symbol in pixels."
        },
        "squared": {
          "type": "boolean",
          "description": "If true, the `width` of the symbol will be the same as the `height`."
        },
        "radius": {
          "type": "number",
          "description": "Border radius applied to symbols. Set to half of the `height` value to create a circle."
        },
        "padding": {
          "type": "number",
          "description": "Padding between the symbol and text of each legend item, in pixels."
        }
      },
      "additionalProperties": false,
      "description": "Configuration for legend symbols."
    },
    "LegendTitleOptions": {
      "type": "object",
      "properties": {
        "enabled": {
          "type": "boolean",
          "description": "Whether the legend title is enabled."
        },
        "text": {
          "type": "string",
          "description": "The text content of the legend title."
        },
        "textStyle": {
          "$ref": "#/definitions/TextStyle",
          "description": "Styling for the legend title."
        }
      },
      "additionalProperties": false,
      "description": "Configuration for the legend title."
    },
    "LineOptions": {
      "type": "object",
      "properties": {
        "width": {
          "type": "number",
          "description": "Width of the line in pixels."
        },
        "dashStyle": {
          "$ref": "#/definitions/DashStyle",
          "description": "Dash pattern for the line.\n\nDefines the visual pattern of the line."
        },
        "endCap": {
          "$ref": "#/definitions/EndCapType",
          "description": "Style of the line end caps.\n\nControls how the ends of lines are rendered:\n- `'Round'`: Rounded ends for a softer appearance.\n- `'Square'`: Sharp, flat ends for a crisp appearance."
        },
        "shadow": {
          "type": "boolean",
          "description": "Whether to apply a shadow effect to the line.\n\nWhen enabled, adds a subtle shadow behind the line for enhanced."
        }
      },
      "additionalProperties": false,
      "description": "Configuration options for styling lines in charts.\n\nThis type is used to customize the visual appearance of lines in various chart types including Line charts, Area charts, and AreaRange charts."
    },
    "LinearGradientColor": {
      "type": "object",
      "properties": {
        "type": {
          "type": "string",
          "const": "linear",
          "description": "Type discriminator for linear gradients."
        },
        "direction": {
          "$ref": "#/definitions/LinearGradientDirection",
          "description": "Direction of the linear gradient."
        },
        "stops": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/GradientStop"
          },
          "description": "Color stops along the gradient."
        }
      },
      "required": [
        "type",
        "direction",
        "stops"
      ],
      "additionalProperties": false,
      "description": "Linear gradient color configuration."
    },
    "LinearGradientDirection": {
      "type": "object",
      "properties": {
        "x1": {
          "type": "number",
          "description": "X coordinate of the start point (0-1)."
        },
        "y1": {
          "type": "number",
          "description": "Y coordinate of the start point (0-1)."
        },
        "x2": {
          "type": "number",
          "description": "X coordinate of the end point (0-1)."
        },
        "y2": {
          "type": "number",
          "description": "Y coordinate of the end point (0-1)."
        }
      },
      "required": [
        "x1",
        "y1",
        "x2",
        "y2"
      ],
      "additionalProperties": false,
      "description": "Linear gradient direction configuration."
    },
    "Markers": {
      "type": "object",
      "properties": {
        "enabled": {
          "type": "boolean",
          "description": "Boolean flag that defines if markers should be shown on the chart."
        },
        "fill": {
          "type": "string",
          "enum": [
            "filled",
            "hollow"
          ],
          "description": "Marker fill style."
        },
        "size": {
          "type": "string",
          "enum": [
            "small",
            "large"
          ],
          "description": "Size of markers."
        }
      },
      "required": [
        "enabled"
      ],
      "additionalProperties": false,
      "description": "Options that define  markers - symbols or data points that highlight specific values."
    },
    "Navigator": {
      "type": "object",
      "properties": {
        "enabled": {
          "type": "boolean",
          "description": "Boolean flag that defines if navigator should be shown on the chart."
        },
        "scrollerLocation": {
          "type": "object",
          "properties": {
            "min": {
              "type": "number"
            },
            "max": {
              "type": "number"
            }
          },
          "required": [
            "min",
            "max"
          ],
          "additionalProperties": false,
          "description": "The scroll location of the navigator scroller / auto zoom feature."
        }
      },
      "required": [
        "enabled"
      ],
      "additionalProperties": false,
      "description": "Options that define navigator - zoom/pan tool for large datasets in a chart."
    },
    "RadialGradientColor": {
      "type": "object",
      "properties": {
        "type": {
          "type": "string",
          "const": "radial",
          "description": "Type discriminator for radial gradients."
        },
        "center": {
          "$ref": "#/definitions/RadialGradientConfig",
          "description": "Center and radius configuration."
        },
        "stops": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/GradientStop"
          },
          "description": "Color stops along the gradient."
        }
      },
      "required": [
        "type",
        "center",
        "stops"
      ],
      "additionalProperties": false,
      "description": "Radial gradient color configuration."
    },
    "RadialGradientConfig": {
      "type": "object",
      "properties": {
        "centerX": {
          "type": "number",
          "description": "X coordinate of the center point (0-1)."
        },
        "centerY": {
          "type": "number",
          "description": "Y coordinate of the center point (0-1)."
        },
        "radius": {
          "type": "number",
          "description": "Radius of the gradient (0-1)."
        }
      },
      "required": [
        "centerX",
        "centerY",
        "radius"
      ],
      "additionalProperties": false,
      "description": "Radial gradient configuration."
    },
    "SeriesLabels": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "showValue": {
          "type": "boolean",
          "description": "Boolean flag that defines if value should be shown in series labels (if not specified, default is determined by chart type)."
        },
        "showPercentage": {
          "type": "boolean",
          "description": "Boolean flag that defines if percentage should be shown in series labels (only applicable for subtypes that support percentage, like \"stacked100\")."
        },
        "showPercentDecimals": {
          "type": "boolean",
          "description": "Boolean flag that defines if percentage should be shown with decimals (will work only if `showPercentage` is `true`)."
        },
        "alignInside": {
          "type": "boolean",
          "description": "If `true`, series labels appear inside bars/columns instead of at the datapoints. Not applicable for some chart types e.g. line, area."
        },
        "align": {
          "type": "string",
          "enum": [
            "left",
            "center",
            "right"
          ],
          "description": "The horizontal alignment of the data label compared to the point.\n\nFor some chart types, this will only apply when `alignInside` is `true`."
        },
        "verticalAlign": {
          "type": "string",
          "enum": [
            "top",
            "middle",
            "bottom"
          ],
          "description": "The vertical alignment of the data label.\n\nFor some chart types, this will only apply when `alignInside` is `true`."
        },
        "enabled": {
          "type": "boolean",
          "description": "Boolean flag that defines if series labels should be shown on the chart."
        },
        "rotation": {
          "type": "number",
          "description": "Rotation of series labels (in degrees) Note that due to a more complex structure, backgrounds, borders and padding will be lost on a rotated data label."
        },
        "textStyle": {
          "$ref": "#/definitions/SeriesLabelsTextStyle",
          "description": "Styling for labels text."
        },
        "backgroundColor": {
          "anyOf": [
            {
              "type": "string",
              "const": "auto"
            },
            {
              "type": "string"
            },
            {
              "$ref": "#/definitions/GradientColor"
            }
          ],
          "description": "Background color of the labels. `auto` uses the same color as the data point."
        },
        "borderColor": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "$ref": "#/definitions/GradientColor"
            }
          ],
          "description": "Color of the labels border."
        },
        "borderRadius": {
          "type": "number",
          "description": "Border radius in pixels applied to the labels border, if visible."
        },
        "borderWidth": {
          "type": "number",
          "description": "Border width of the series labels, in pixels."
        },
        "padding": {
          "type": "number",
          "description": "Padding of the series labels, in pixels."
        },
        "xOffset": {
          "type": "number",
          "description": "Horizontal offset of the labels in pixels, relative to its horizontal alignment specified via `align`."
        },
        "yOffset": {
          "type": "number",
          "description": "Vertical offset of the labels in pixels, relative to its vertical alignment specified via `verticalAlign`."
        },
        "prefix": {
          "type": "string",
          "description": "Text to be shown before the series labels."
        },
        "suffix": {
          "type": "string",
          "description": "Text to be shown after the series labels."
        }
      },
      "required": [
        "enabled"
      ],
      "description": "Options that define series labels - titles/names identifying data series in a chart."
    },
    "SeriesLabelsTextStyle": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "color": {
          "type": "string",
          "description": "Color of the labels text The default color setting is \"contrast\", which applies the maximum contrast between the background and the text."
        },
        "fontFamily": {
          "type": "string",
          "description": "Font family name for the text. Examples: 'Arial', 'Helvetica', 'Times New Roman', 'sans-serif'."
        },
        "fontSize": {
          "type": "string",
          "description": "Font size in CSS units (px, em, rem, pt, etc.). Examples: '12px', '1.2em', '16pt'."
        },
        "fontWeight": {
          "type": "string",
          "description": "Font weight for text rendering. Examples: 'normal', 'bold', '100', '200', '300', '400', '500', '600', '700', '800', '900'."
        },
        "fontStyle": {
          "type": "string",
          "description": "Font style for text rendering. Examples: 'normal', 'italic', 'oblique'."
        },
        "textOutline": {
          "type": "string",
          "description": "Text outline/stroke configuration. Defines the outline color and width for text rendering. Examples: '1px solid black', '2px #333'."
        }
      }
    },
    "TextStyle": {
      "type": "object",
      "properties": {
        "fontFamily": {
          "type": "string",
          "description": "Font family name for the text. Examples: 'Arial', 'Helvetica', 'Times New Roman', 'sans-serif'."
        },
        "fontSize": {
          "type": "string",
          "description": "Font size in CSS units (px, em, rem, pt, etc.). Examples: '12px', '1.2em', '16pt'."
        },
        "fontWeight": {
          "type": "string",
          "description": "Font weight for text rendering. Examples: 'normal', 'bold', '100', '200', '300', '400', '500', '600', '700', '800', '900'."
        },
        "fontStyle": {
          "type": "string",
          "description": "Font style for text rendering. Examples: 'normal', 'italic', 'oblique'."
        },
        "color": {
          "type": "string",
          "description": "Text color in any valid CSS color format. Examples: '#FF0000', 'rgb(255, 0, 0)', 'red', 'rgba(255, 0, 0, 0.5)'."
        },
        "textOutline": {
          "type": "string",
          "description": "Text outline/stroke configuration. Defines the outline color and width for text rendering. Examples: '1px solid black', '2px #333'."
        },
        "pointerEvents": {
          "type": "string",
          "description": "CSS pointer-events property for text interaction. Controls how the text responds to mouse events. Examples: 'auto', 'none', 'visible', 'visibleFill', 'visibleStroke'."
        },
        "textOverflow": {
          "type": "string",
          "description": "Text overflow handling behavior. Controls how text is displayed when it exceeds its container. Examples: 'clip', 'ellipsis', 'visible', 'hidden'."
        }
      },
      "additionalProperties": false,
      "description": "Style configuration for text elements in charts and UI components. Defines the visual appearance and behavior of text rendering."
    },
    "TotalLabels": {
      "type": "object",
      "properties": {
        "enabled": {
          "type": "boolean",
          "description": "Boolean flag that defines if total labels should be shown on the chart Total labels are only supported for stacked chart subtypes (Column, Bar, Area)."
        },
        "rotation": {
          "type": "number",
          "description": "Rotation of total labels (in degrees)."
        },
        "align": {
          "type": "string",
          "enum": [
            "left",
            "center",
            "right"
          ],
          "description": "The horizontal alignment of the total label compared to the point."
        },
        "verticalAlign": {
          "type": "string",
          "enum": [
            "top",
            "middle",
            "bottom"
          ],
          "description": "The vertical alignment of the total label compared to the point."
        },
        "delay": {
          "type": "number",
          "description": "The animation delay time in milliseconds. Set to 0 to render the data labels immediately."
        },
        "backgroundColor": {
          "anyOf": [
            {
              "type": "string",
              "const": "auto"
            },
            {
              "type": "string"
            },
            {
              "$ref": "#/definitions/GradientColor"
            }
          ],
          "description": "Background color of the labels. `auto` uses the same color as the data point."
        },
        "borderColor": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "$ref": "#/definitions/GradientColor"
            }
          ],
          "description": "Color of the labels border."
        },
        "borderRadius": {
          "type": "number",
          "description": "Border radius in pixels applied to the labels border, if visible."
        },
        "borderWidth": {
          "type": "number",
          "description": "Border width of the series labels, in pixels."
        },
        "textStyle": {
          "$ref": "#/definitions/TotalLabelsTextStyle",
          "description": "Styling for labels text."
        },
        "xOffset": {
          "type": "number",
          "description": "Horizontal offset of the total label in pixels, relative to its horizontal alignment specified via `align`."
        },
        "yOffset": {
          "type": "number",
          "description": "Vertical offset of the total label in pixels, relative to its vertical alignment specified via `verticalAlign`."
        },
        "prefix": {
          "type": "string",
          "description": "Text to be shown before the total label."
        },
        "suffix": {
          "type": "string",
          "description": "Text to be shown after the total label."
        }
      },
      "required": [
        "enabled"
      ],
      "additionalProperties": false,
      "description": "Configuration options for total labels in stacked charts.\n\nTotal labels display the sum of all series values at each data point in stacked charts. This configuration allows you to customize the appearance and positioning of these labels."
    },
    "TotalLabelsTextStyle": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "align": {
          "type": "string",
          "enum": [
            "left",
            "center",
            "right"
          ],
          "description": "Horizontal alignment of the total label text."
        },
        "fontFamily": {
          "type": "string",
          "description": "Font family name for the text. Examples: 'Arial', 'Helvetica', 'Times New Roman', 'sans-serif'."
        },
        "fontSize": {
          "type": "string",
          "description": "Font size in CSS units (px, em, rem, pt, etc.). Examples: '12px', '1.2em', '16pt'."
        },
        "fontWeight": {
          "type": "string",
          "description": "Font weight for text rendering. Examples: 'normal', 'bold', '100', '200', '300', '400', '500', '600', '700', '800', '900'."
        },
        "fontStyle": {
          "type": "string",
          "description": "Font style for text rendering. Examples: 'normal', 'italic', 'oblique'."
        },
        "color": {
          "type": "string",
          "description": "Text color in any valid CSS color format. Examples: '#FF0000', 'rgb(255, 0, 0)', 'red', 'rgba(255, 0, 0, 0.5)'."
        },
        "textOutline": {
          "type": "string",
          "description": "Text outline/stroke configuration. Defines the outline color and width for text rendering. Examples: '1px solid black', '2px #333'."
        }
      },
      "description": "Text styling options for total labels.\n\nExtends the base TextStyle with additional alignment options specific to total labels."
    },
    "X2Title": {
      "type": "object",
      "properties": {
        "enabled": {
          "type": "boolean"
        },
        "text": {
          "type": "string"
        }
      },
      "required": [
        "enabled"
      ],
      "additionalProperties": false
    }
  }
};
