/* eslint-disable */
/**
 * JSON Schema of the public style options of the built-in `kpi` widget type.
 *
 * GENERATED FILE — do not edit. Run `yarn widget-schemas:generate` in `packages/sdk-ui`.
 */
import type { JsonSchema } from '@/domains/widgets/widget-metadata/types';

/** The style options of the `kpi` widget type, as JSON Schema. */
export const styleOptionsSchema: JsonSchema = {
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "width": {
      "type": "number",
      "description": "Total width of the component, which is considered in the following order of priority:\n\n1. Value passed to this property (in pixels). 2. Width of the container wrapping this component. 3. Default value of 400px."
    },
    "height": {
      "type": "number",
      "description": "Total height of the component, which is considered in the following order of priority:\n\n1. Value passed to this property (in pixels). 2. Height of the container wrapping this component. 3. Default value of 400px (for component without header) or 425px (for component with header)."
    },
    "layout": {
      "type": "string",
      "enum": [
        "standard",
        "comparison-first"
      ],
      "description": "Which of the two readouts gets the headline role on the card.\n\n- `'standard'` — the value is the headline, scaled large to fit the card, with the   comparison beneath it in the compact role.\n- `'comparison-first'` — the two swap: the comparison becomes the large headline and the   value moves below it. Useful when the change matters more than the absolute number.   Falls back to `'standard'` when no comparison is configured, so the card is never left   with an empty headline."
    },
    "value": {
      "$ref": "#/definitions/KpiValueStyleOptions",
      "description": "Headline value styling."
    },
    "title": {
      "$ref": "#/definitions/KpiTitleStyleOptions",
      "description": "Card title styling (defaults to the value measure title)."
    },
    "comparison": {
      "$ref": "#/definitions/KpiComparisonStyleOptions",
      "description": "Comparison readout styling (polarity, icon, colors)."
    },
    "sparkline": {
      "$ref": "#/definitions/KpiSparklineStyleOptions",
      "description": "Sparkline styling; rendered only when  {@link  KpiChartDataOptions.category }  is set."
    },
    "card": {
      "$ref": "#/definitions/KpiCardStyleOptions",
      "description": "Card container styling."
    }
  },
  "additionalProperties": false,
  "description": "Configuration options that define functional style of the various elements of a KPI chart.",
  "definitions": {
    "ConditionalDataColorOptions": {
      "type": "object",
      "properties": {
        "type": {
          "type": "string",
          "const": "conditional",
          "description": "Color options type."
        },
        "conditions": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/DataColorCondition"
          },
          "description": "Array of color conditions."
        },
        "defaultColor": {
          "type": "string",
          "description": "Default color when no condition is met."
        }
      },
      "required": [
        "type"
      ],
      "additionalProperties": false,
      "description": "Conditional color options for data similar to the Conditional Color option in the Sisense UI.\n\nThis option allows you to define color conditions. Each condition is a logical expression that defines how data values are mapped into colors. These conditions are evaluated in the order in which they appear in the array."
    },
    "DataColorCondition": {
      "type": "object",
      "properties": {
        "color": {
          "type": "string",
          "description": "Color for this condition."
        },
        "expression": {
          "type": "string",
          "description": "Expression representing the data value."
        },
        "operator": {
          "type": "string",
          "enum": [
            "<",
            ">",
            "≤",
            "<=",
            "≥",
            ">=",
            "=",
            "≠",
            "!="
          ],
          "description": "Supported operators for `expression`."
        }
      },
      "required": [
        "color",
        "expression",
        "operator"
      ],
      "additionalProperties": false,
      "description": "Color condition for  {@link  ConditionalDataColorOptions }  represented as a logical expression.\n\nSee  {@link  ConditionalDataColorOptions }  for usage examples."
    },
    "DataColorOptions": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "$ref": "#/definitions/UniformDataColorOptions"
        },
        {
          "$ref": "#/definitions/RangeDataColorOptions"
        },
        {
          "$ref": "#/definitions/ConditionalDataColorOptions"
        }
      ],
      "description": "All possible color options for data."
    },
    "KpiCardStyleOptions": {
      "type": "object",
      "properties": {
        "backgroundColor": {
          "type": "string",
          "description": "Card background color.\n\nWhen the color is given as a hex string and is dark enough that white text reads better against it, the headline text and the sparkline switch to white automatically. Colors in other notations (named colors, `rgb()`, `hsl()`) are applied as given, without that switch."
        },
        "textAlign": {
          "type": "string",
          "enum": [
            "left",
            "center",
            "right"
          ],
          "description": "Horizontal alignment of the card text."
        },
        "showBorder": {
          "type": "boolean",
          "description": "Boolean flag that defines whether the card border is shown."
        },
        "cornerRadius": {
          "type": "number",
          "description": "Corner radius of the card in pixels."
        }
      },
      "additionalProperties": false,
      "description": "Configuration that defines styling of the KPI card container."
    },
    "KpiComparisonStyleOptions": {
      "type": "object",
      "properties": {
        "display": {
          "type": "string",
          "enum": [
            "percent",
            "value",
            "both"
          ],
          "description": "Which numeric form(s) of the comparison to render.\n\nFor delta-shaped comparisons ('delta' / 'previous-period'): percent change, absolute difference, or both in one line.\n\nFor 'target' comparisons: 'percent' shows only the percent-of-goal line (`percentOfTarget`), 'value' shows only the amount-to-go line (`toGo`), and 'both' shows the percent line with the amount-to-go beneath it."
        },
        "label": {
          "type": "string",
          "description": "Caption under a delta-shaped comparison ('delta' / 'previous-period'), replacing the default verbatim — no baseline value is appended, e.g. 'vs last year'. For a 'target' comparison it renames the goal in `{{goal}}` templates; for a 'value' comparison it replaces the label."
        },
        "ofGoalText": {
          "type": "string",
          "description": "Template for the 'target' comparison's percent-of-goal readout, replacing the localized default. `{{percent}}` interpolates the formatted percent (e.g. '82%'), `{{goalValue}}` the target formatted with the comparison's number format (e.g. '$1M'), and `{{goal}}` the target's display label (the target measure's title, or the plain number for a fixed target)."
        },
        "toGoText": {
          "type": "string",
          "description": "Template for the 'target' comparison's amount-to-go readout, replacing the localized default. `{{value}}` interpolates the formatted remaining amount (e.g. '$250K')."
        },
        "color": {
          "$ref": "#/definitions/DataColorOptions",
          "description": "Color of the delta readout. Conditions evaluate against `deltaPercent` ('delta' / 'previous-period' comparisons) or `percentOfTarget` ('target'). Not applicable to the 'value' comparison (colored by its own measure)."
        },
        "showIcon": {
          "type": "boolean",
          "description": "Whether the up/down arrow is shown next to the delta."
        },
        "conditionalIcons": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/KpiIconCondition"
          },
          "description": "Condition-driven icons next to the comparison readout; first match wins."
        },
        "textStyle": {
          "$ref": "#/definitions/KpiTextStyle",
          "description": "Typography of the comparison's primary readout line (the delta, percent-of-goal, or comparison value). Does not apply to the label line beneath it."
        }
      },
      "additionalProperties": false,
      "description": "Configuration that defines styling of the KPI comparison readout."
    },
    "KpiIcon": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "text",
              "description": "Identifies the custom-text variant."
            },
            "value": {
              "type": "string",
              "description": "Unicode symbol, emoji, or short text rendered as the icon."
            },
            "color": {
              "type": "string",
              "description": "Icon color. Defaults to the headline value color."
            }
          },
          "required": [
            "type",
            "value"
          ],
          "additionalProperties": false
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "built-in",
              "description": "Identifies the built-in variant."
            },
            "name": {
              "$ref": "#/definitions/KpiIconName",
              "description": "Name of the bundled icon."
            },
            "color": {
              "type": "string",
              "description": "Icon color. Defaults to the headline value color."
            }
          },
          "required": [
            "type",
            "name"
          ],
          "additionalProperties": false
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "svg-path",
              "description": "Identifies the custom-SVG-geometry variant."
            },
            "d": {
              "type": "string",
              "description": "SVG path data (a single `<path>` element's `d` attribute), rendered filled."
            },
            "viewBox": {
              "type": "string",
              "description": "Coordinate grid the path is drawn on."
            },
            "color": {
              "type": "string",
              "description": "Icon color. Defaults to the headline value color."
            }
          },
          "required": [
            "type",
            "d"
          ],
          "additionalProperties": false
        }
      ],
      "description": "Defines the icon shown next to the KPI headline value or comparison readout when its  {@link  KpiIconCondition }  matches.\n\nVariants:\n- `text` — a custom unicode glyph, emoji, or short text.\n- `built-in` — a curated SVG icon bundled with the SDK, selected by typed name.\n- `svg-path` — arbitrary SVG geometry: the `d` attribute of a single `<path>` element,   e.g. copied from an icon set or a Figma export. Drawn on a 24x24 grid unless `viewBox`   says otherwise, and rendered filled with the icon color.\n\nEvery variant accepts an optional `color`; when omitted, the icon inherits the headline value color (or the comparison readout color, for comparison icons)."
    },
    "KpiIconCondition": {
      "type": "object",
      "properties": {
        "icon": {
          "$ref": "#/definitions/KpiIcon",
          "description": "Icon rendered when the condition matches."
        },
        "expression": {
          "type": "string",
          "description": "Value to compare against, expressed as a string."
        },
        "operator": {
          "type": "string",
          "enum": [
            "<",
            ">",
            "≤",
            "<=",
            "≥",
            ">=",
            "=",
            "≠",
            "!="
          ],
          "description": "Comparison operator, same convention as  {@link  DataColorCondition } ."
        }
      },
      "required": [
        "icon",
        "expression",
        "operator"
      ],
      "additionalProperties": false,
      "description": "Condition that shows a  {@link  KpiIcon }  next to the KPI headline value or comparison readout when it matches. Conditions are evaluated in order; the first match wins."
    },
    "KpiIconName": {
      "type": "string",
      "enum": [
        "arrow-up",
        "arrow-down",
        "arrow-right",
        "arrow-up-right",
        "arrow-down-right",
        "check",
        "cross",
        "warning",
        "info",
        "minus",
        "circle",
        "triangle",
        "diamond",
        "square",
        "star",
        "flag"
      ],
      "description": "Identifies one of the built-in icons available for KPI conditional icons — see  {@link  KpiIcon } .\n\nThe set follows the familiar conditional-formatting taxonomy: trend arrows, status marks, traffic-light shapes (recolorable via the icon's `color`), and rating/flag extras."
    },
    "KpiSparklineStyleOptions": {
      "type": "object",
      "properties": {
        "enabled": {
          "type": "boolean",
          "description": "Boolean flag that defines whether the sparkline is shown."
        },
        "chartType": {
          "$ref": "#/definitions/KpiSparklineType",
          "description": "Chart type of the sparkline."
        }
      },
      "additionalProperties": false,
      "description": "Configuration that defines styling of the KPI chart sparkline. The sparkline is rendered only when  {@link  KpiChartDataOptions.category }  is set."
    },
    "KpiSparklineType": {
      "type": "string",
      "enum": [
        "line",
        "spline",
        "area",
        "column"
      ],
      "description": "Chart type of the sparkline embedded in a KPI chart.\n\n- `'line'` — straight segments connecting the points.\n- `'spline'` — a smoothed curve through the points.\n- `'area'` — a line with the region beneath it filled.\n- `'column'` — one vertical bar per point."
    },
    "KpiTextSize": {
      "anyOf": [
        {
          "type": "string",
          "const": "auto"
        },
        {
          "type": "number"
        }
      ],
      "description": "Text size of the KPI headline value: `'auto'` scales the number to fit the card, or a fixed font size in pixels (must be a positive number)."
    },
    "KpiTextStyle": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "textTransform": {
          "$ref": "#/definitions/KpiTextTransform",
          "description": "Text case transformation."
        },
        "fontFamily": {
          "type": "string",
          "description": "Font family name for the text. Examples: 'Arial', 'Helvetica', 'Times New Roman', 'sans-serif'."
        },
        "fontWeight": {
          "type": "string",
          "description": "Font weight for text rendering. Examples: 'normal', 'bold', '100', '200', '300', '400', '500', '600', '700', '800', '900'."
        },
        "fontStyle": {
          "type": "string",
          "description": "Font style for text rendering. Examples: 'normal', 'italic', 'oblique'."
        }
      },
      "description": "Typography of a KPI card text element.\n\nSizing is not part of it: the headline value is sized by `textSize` on  {@link  KpiValueStyleOptions } , and the other elements have fixed sizes relative to the card. Color is not part of it either: the value is colored through its measure (see  {@link  KpiChartDataOptions.value } ) and the comparison through `color` on  {@link  KpiComparisonStyleOptions } .\n\n`fontFamily` defaults to the theme's `typography.fontFamily`."
    },
    "KpiTextTransform": {
      "type": "string",
      "enum": [
        "none",
        "uppercase",
        "lowercase",
        "capitalize"
      ],
      "description": "Text case transformation applied to a KPI card text element."
    },
    "KpiTitleAlign": {
      "type": "string",
      "enum": [
        "space-between",
        "left",
        "right",
        "center"
      ],
      "description": "Horizontal alignment of the KPI card title section.\n\n`'space-between'` pushes the title text and the category caption to opposite edges of the card; the remaining values align both of them together at one edge or at the center.\n\n`'left'` and `'right'` are mirrored in right-to-left locales — `'left'` resolves to the inline start edge and `'right'` to the inline end edge."
    },
    "KpiTitleStyleOptions": {
      "type": "object",
      "properties": {
        "enabled": {
          "type": "boolean",
          "description": "Boolean flag that defines whether the whole title section (title text and category caption) is shown."
        },
        "text": {
          "type": "string",
          "description": "Title text."
        },
        "showValueTitle": {
          "type": "boolean",
          "description": "Boolean flag that defines whether the title text (the `text` override, or the value measure's title) is shown within the title section."
        },
        "showCategoryTitle": {
          "type": "boolean",
          "description": "Boolean flag that defines whether the current category bucket caption (e.g. 'DEC 2013' for a date category, or the bucket's own text — 'FEMALE' — for one that isn't) is shown within the title section. While a highlight is active it names the highlighted buckets instead (see `KpiValueMode`). Applicable when  {@link  KpiChartDataOptions.category }  is set."
        },
        "align": {
          "$ref": "#/definitions/KpiTitleAlign",
          "description": "Horizontal alignment of the title section's content — the title text and the category caption."
        },
        "textStyle": {
          "$ref": "#/definitions/KpiTextStyle",
          "description": "Typography of the title text (not the category caption).\n\nThe default uppercase rendering comes with a 0.06em letter-spacing; any other `textTransform` renders with normal letter-spacing."
        }
      },
      "additionalProperties": false,
      "description": "Configuration that defines styling of the KPI card title."
    },
    "KpiValueStyleOptions": {
      "type": "object",
      "properties": {
        "textSize": {
          "$ref": "#/definitions/KpiTextSize",
          "description": "Text size of the headline value: `'auto'` to scale it to the card, or a fixed size in px."
        },
        "textStyle": {
          "$ref": "#/definitions/KpiTextStyle",
          "description": "Typography of the headline value."
        },
        "noDataText": {
          "type": "string",
          "description": "Text shown in place of the headline when the value is null, keeping the card title and styling. When omitted, the standard no-results overlay is shown instead."
        },
        "conditionalIcons": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/KpiIconCondition"
          },
          "description": "Condition-driven icons shown next to the headline value; the first matching condition wins."
        }
      },
      "additionalProperties": false,
      "description": "Configuration that defines styling of the KPI headline value.\n\nTo color the headline value, set a color (uniform or conditional) on the value measure in  {@link  KpiChartDataOptions.value }  — the standard measure-coloring mechanism used across the SDK."
    },
    "RangeDataColorOptions": {
      "type": "object",
      "properties": {
        "type": {
          "type": "string",
          "const": "range",
          "description": "Color options type."
        },
        "steps": {
          "type": "number",
          "description": "Distinct number of colors in the range."
        },
        "minColor": {
          "type": "string",
          "description": "Start color of the range."
        },
        "maxColor": {
          "type": "string",
          "description": "End color of the range."
        },
        "minValue": {
          "type": "number",
          "description": "Minimum value explicitly set to override the minimum value of the data."
        },
        "midValue": {
          "type": "number",
          "description": "Middle value explicitly set to override the middle value of the data."
        },
        "maxValue": {
          "type": "number",
          "description": "Maximum value explicitly set to override the maximum value of the data."
        }
      },
      "required": [
        "type"
      ],
      "additionalProperties": false,
      "description": "Range color options for data similar to the Range option in the Sisense UI.\n\nUse `minColor` and `maxColor` to define the start and end color of the range. A color name (for example, `red`), or a hexadecimal value (for example, `#ff0000`) can be specified.\n\nBy default, the color range is set to match the minimum and maximum values of the data. You can also override the default value range by setting the `minValue`, `midValue`, and `maxValue` properties."
    },
    "UniformDataColorOptions": {
      "type": "object",
      "properties": {
        "type": {
          "type": "string",
          "const": "uniform",
          "description": "Color options type."
        },
        "color": {
          "type": "string",
          "description": "Color name, e.g., `red`, or a hexadecimal value, e.g., `#ff0000`."
        }
      },
      "required": [
        "type",
        "color"
      ],
      "additionalProperties": false,
      "description": "Uniform color options for data similar to the Single Color option in the Sisense UI."
    }
  }
};
