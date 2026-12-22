/* eslint-disable */
/**
 * JSON Schemas of the parts of the translator's chart JSON a data options schema is built over.
 *
 * GENERATED FILE — do not edit. Run `yarn widget-schemas:generate` in `packages/sdk-ui`.
 */
import type { JsonSchema } from '@/domains/widgets/widget-metadata/types';

/** One item of a dimension slot. */
export const dimensionItemSchema: JsonSchema = {
  "$schema": "http://json-schema.org/draft-07/schema#",
  "anyOf": [
    {
      "type": "string"
    },
    {
      "$ref": "#/definitions/StyledColumnJSON"
    },
    {
      "$ref": "#/definitions/FunctionCall"
    }
  ],
  "description": "Dimension item in query JSON: plain composeCode string, styled column, or a function call for a calculated dimension (which has no table/column to reference by name).",
  "definitions": {
    "Arg": {
      "$ref": "#/definitions/ArgValue",
      "description": "Alias for  {@link  ArgValue } ."
    },
    "ArgArray": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/ArgValue"
      },
      "description": "Forward declaration for mutually recursive argument types (see  {@link  ArgValue } )."
    },
    "ArgObject": {
      "type": "object",
      "additionalProperties": {
        "$ref": "#/definitions/ArgValue"
      },
      "description": "Parsed object argument (nested key/value pairs)."
    },
    "ArgValue": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "number"
        },
        {
          "type": "boolean"
        },
        {
          "type": "null"
        },
        {
          "not": {}
        },
        {
          "$ref": "#/definitions/FunctionCall"
        },
        {
          "$ref": "#/definitions/ArgArray"
        },
        {
          "$ref": "#/definitions/ArgObject"
        }
      ],
      "description": "Type to represent a function argument value (matches  {@link  parseArgumentValue  }  output)."
    },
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
    "DecimalScale": {
      "anyOf": [
        {
          "type": "number"
        },
        {
          "type": "string",
          "const": "auto"
        }
      ],
      "description": "The number of decimal places."
    },
    "FunctionCall": {
      "type": "object",
      "properties": {
        "function": {
          "type": "string"
        },
        "args": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/Arg"
          }
        }
      },
      "required": [
        "function",
        "args"
      ],
      "additionalProperties": false,
      "description": "Type to represent the structure parsed from compose code."
    },
    "NumberFormatConfig": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string",
          "enum": [
            "Numbers",
            "Currency",
            "Percent"
          ],
          "description": "Supported formats."
        },
        "decimalScale": {
          "$ref": "#/definitions/DecimalScale",
          "description": "The number of decimal places."
        },
        "trillion": {
          "type": "boolean",
          "description": "Boolean flag whether to show an abbreviation for a number greater than or equal one trillion - e.g. 1T."
        },
        "billion": {
          "type": "boolean",
          "description": "Boolean flag whether to show an abbreviation for a number greater than or equal one billion - e.g. 1B."
        },
        "million": {
          "type": "boolean",
          "description": "Boolean flag whether to show an abbreviation for a number greater than or equal one million - e.g. 1M."
        },
        "kilo": {
          "type": "boolean",
          "description": "Boolean flag whether to show an abbreviation for a number greater than or equal one thousand - e.g. 1K."
        },
        "thousandSeparator": {
          "type": "boolean",
          "description": "Boolean flag whether the thousand separator is shown.\n\nIf true, show the thousand separator, e.g. `1,000`. Otherwise, show `1000`."
        },
        "prefix": {
          "type": "boolean",
          "description": "Boolean flag whether `symbol` is shown in front of or after the number.\n\nIf true, append `symbol` in front of the number, e.g. show `$1000` when `symbol` is `$`.\n\nIf false, append `symbol` after the number, e.g. show `1000¥` when `symbol` is `¥`."
        },
        "symbol": {
          "type": "string",
          "description": "Symbol to show in front of or after the number depending on the value of `prefix`."
        }
      },
      "additionalProperties": false,
      "description": "Configuration for number formatting."
    },
    "PivotRowsSort": {
      "type": "object",
      "properties": {
        "direction": {
          "$ref": "#/definitions/SortDirection",
          "description": "{@inheritDoc SortDirection}"
        },
        "by": {
          "type": "object",
          "properties": {
            "valuesIndex": {
              "type": "number",
              "description": "Index of the target \"values\" item (measure)."
            },
            "columnsMembersPath": {
              "type": "array",
              "items": {
                "type": [
                  "string",
                  "number"
                ]
              },
              "description": "Path to the target column if selected \"columns\" items (dimensions) are involved."
            }
          },
          "additionalProperties": false,
          "description": "Sorting target configuration, allowing sorting \"rows\" by the data in a specific \"values\" column."
        }
      },
      "required": [
        "direction"
      ],
      "additionalProperties": false,
      "description": "Sorting configuration for pivot \"rows\".\n\nThis configuration allows sorting pivot \"rows\" either by their data or by data in a specific \"values\" column."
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
    "ScattermapLocationLevel": {
      "type": "string",
      "enum": [
        "auto",
        "country",
        "state",
        "city"
      ],
      "description": "Geographic location level for Scattermap chart. This type can have one of the following values:\n- 'auto': Automatically determines the appropriate location level.\n- 'country': Represents the country level in the geographical hierarchy.\n- 'state': Represents the state or province level in the geographical hierarchy.\n- 'city': Represents the city level in the geographical hierarchy."
    },
    "SortDirection": {
      "type": "string",
      "enum": [
        "sortAsc",
        "sortDesc",
        "sortNone"
      ],
      "description": "Sorting direction: `'sortAsc'` for ascending, `'sortDesc'` for descending, or `'sortNone'` for no sorting."
    },
    "StyledColumnJSON": {
      "type": "object",
      "properties": {
        "numberFormatConfig": {
          "$ref": "#/definitions/NumberFormatConfig",
          "description": "{@inheritDoc NumberFormatConfig}"
        },
        "dateFormat": {
          "type": "string",
          "description": "Date format for display using [date-fns `format` token syntax](https://date-fns.org/v2.29.3/docs/format) (for example `yyyy`, `MM`, `dd`, `HH:mm:ss`, or `yy-MM`). This is **not** the ECMAScript Date Time String Format.\n\nNote that `YYYY` and `DD` are discouraged since they are often confused with `yyyy` and `dd` and can produce unexpected results."
        },
        "continuous": {
          "type": "boolean",
          "description": "Boolean flag to toggle continuous timeline on this date column."
        },
        "granularity": {
          "type": "string",
          "description": "Date granularity that works with continuous timeline.\n\nValues from  {@link  @sisense/sdk-data!DateLevels | `DateLevels` } ."
        },
        "sortType": {
          "anyOf": [
            {
              "$ref": "#/definitions/SortDirection"
            },
            {
              "$ref": "#/definitions/PivotRowsSort"
            }
          ],
          "description": "Sorting of this category's values: a  {@link  SortDirection }  in charts, or a  {@link  PivotRowsSort }  for the rows of a pivot table.\n\nIn charts, when it is not set, the sort of the category attribute applies, as set with `attribute.sort()`. A category with neither is sorted ascending on the client, after the query runs. To keep the order of the query result, or of the data `onDataReady` returns, set `'sortNone'`, for example to order day names by a day-number column. `'sortNone'` turns off only the sorting by this category's values: a value with a `sortType`, and the outer category of a chart with two categories, still order the categories first.\n\nA continuous date axis (`continuous: true`) always runs in ascending time order, whatever the sort.\n\nIt applies only in the wrapped form `{ column, sortType }`. A `sortType` set directly on a column is ignored."
        },
        "isColored": {
          "type": "boolean"
        },
        "isHtml": {
          "type": "boolean",
          "description": "Boolean flag whether to render category/column value as HTML in the Table component."
        },
        "includeSubTotals": {
          "type": "boolean",
          "description": "Boolean flag whether to include subtotals for this dimension in the pivot table."
        },
        "geoLevel": {
          "$ref": "#/definitions/ScattermapLocationLevel",
          "description": "Geographic location level for Scattermap chart."
        },
        "color": {
          "$ref": "#/definitions/DataColorOptions",
          "description": "{@inheritDoc DataColorOptions}"
        },
        "name": {
          "type": "string",
          "description": "Name of the column."
        },
        "column": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "$ref": "#/definitions/FunctionCall"
            }
          ],
          "description": "Attribute reference (composeCode), e.g. \"DM.Commerce.Gender\", or a calculated-dimension function call, e.g. `{ function: \"attributeFactory.customFormula\", args: [...] }`."
        }
      },
      "required": [
        "column"
      ],
      "additionalProperties": false,
      "description": "JSON-facing type for a styled dimension/attribute. Reusable for query JSON and future chart JSON (translateChartFromJSON)."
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

/** One item of a measure slot. */
export const measureItemSchema: JsonSchema = {
  "$schema": "http://json-schema.org/draft-07/schema#",
  "anyOf": [
    {
      "$ref": "#/definitions/FunctionCall"
    },
    {
      "$ref": "#/definitions/StyledMeasureColumnJSON"
    }
  ],
  "description": "Measure item in query JSON: plain function call or styled measure.",
  "definitions": {
    "Arg": {
      "$ref": "#/definitions/ArgValue",
      "description": "Alias for  {@link  ArgValue } ."
    },
    "ArgArray": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/ArgValue"
      },
      "description": "Forward declaration for mutually recursive argument types (see  {@link  ArgValue } )."
    },
    "ArgObject": {
      "type": "object",
      "additionalProperties": {
        "$ref": "#/definitions/ArgValue"
      },
      "description": "Parsed object argument (nested key/value pairs)."
    },
    "ArgValue": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "number"
        },
        {
          "type": "boolean"
        },
        {
          "type": "null"
        },
        {
          "not": {}
        },
        {
          "$ref": "#/definitions/FunctionCall"
        },
        {
          "$ref": "#/definitions/ArgArray"
        },
        {
          "$ref": "#/definitions/ArgObject"
        }
      ],
      "description": "Type to represent a function argument value (matches  {@link  parseArgumentValue  }  output)."
    },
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
    "DataColorConditionJSON": {
      "type": "object",
      "additionalProperties": false,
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
      "description": "JSON form of  {@link  DataColorCondition } , where the threshold measure of a formula-driven condition is a function call such as `measureFactory.average` over `DM.Commerce.Cost`."
    },
    "DataColorOptionsJSON": {
      "anyOf": [
        {
          "$ref": "#/definitions/Exclude%3CDataColorOptions%2CConditionalDataColorOptions%3E"
        },
        {
          "type": "object",
          "additionalProperties": false,
          "properties": {
            "conditions": {
              "type": "array",
              "items": {
                "$ref": "#/definitions/DataColorConditionJSON"
              }
            },
            "type": {
              "type": "string",
              "const": "conditional",
              "description": "Color options type."
            },
            "defaultColor": {
              "type": "string",
              "description": "Default color when no condition is met."
            }
          },
          "required": [
            "type"
          ]
        }
      ],
      "description": "JSON form of  {@link  DataColorOptions } , with conditional rules as  {@link  DataColorConditionJSON } ."
    },
    "DecimalScale": {
      "anyOf": [
        {
          "type": "number"
        },
        {
          "type": "string",
          "const": "auto"
        }
      ],
      "description": "The number of decimal places."
    },
    "Exclude<DataColorOptions,ConditionalDataColorOptions>": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "$ref": "#/definitions/UniformDataColorOptions"
        },
        {
          "$ref": "#/definitions/RangeDataColorOptions"
        }
      ],
      "description": "All possible color options for data."
    },
    "FunctionCall": {
      "type": "object",
      "properties": {
        "function": {
          "type": "string"
        },
        "args": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/Arg"
          }
        }
      },
      "required": [
        "function",
        "args"
      ],
      "additionalProperties": false,
      "description": "Type to represent the structure parsed from compose code."
    },
    "LineWidth": {
      "type": "object",
      "properties": {
        "width": {
          "type": "string",
          "enum": [
            "thin",
            "bold",
            "thick"
          ],
          "description": "Line width type."
        }
      },
      "required": [
        "width"
      ],
      "additionalProperties": false,
      "description": "Configuration that defines line width."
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
    "NumberFormatConfig": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string",
          "enum": [
            "Numbers",
            "Currency",
            "Percent"
          ],
          "description": "Supported formats."
        },
        "decimalScale": {
          "$ref": "#/definitions/DecimalScale",
          "description": "The number of decimal places."
        },
        "trillion": {
          "type": "boolean",
          "description": "Boolean flag whether to show an abbreviation for a number greater than or equal one trillion - e.g. 1T."
        },
        "billion": {
          "type": "boolean",
          "description": "Boolean flag whether to show an abbreviation for a number greater than or equal one billion - e.g. 1B."
        },
        "million": {
          "type": "boolean",
          "description": "Boolean flag whether to show an abbreviation for a number greater than or equal one million - e.g. 1M."
        },
        "kilo": {
          "type": "boolean",
          "description": "Boolean flag whether to show an abbreviation for a number greater than or equal one thousand - e.g. 1K."
        },
        "thousandSeparator": {
          "type": "boolean",
          "description": "Boolean flag whether the thousand separator is shown.\n\nIf true, show the thousand separator, e.g. `1,000`. Otherwise, show `1000`."
        },
        "prefix": {
          "type": "boolean",
          "description": "Boolean flag whether `symbol` is shown in front of or after the number.\n\nIf true, append `symbol` in front of the number, e.g. show `$1000` when `symbol` is `$`.\n\nIf false, append `symbol` after the number, e.g. show `1000¥` when `symbol` is `¥`."
        },
        "symbol": {
          "type": "string",
          "description": "Symbol to show in front of or after the number depending on the value of `prefix`."
        }
      },
      "additionalProperties": false,
      "description": "Configuration for number formatting."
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
    "SeriesChartType": {
      "type": "string",
      "enum": [
        "auto",
        "line",
        "spline",
        "areaspline",
        "bar",
        "area",
        "column",
        "scatter",
        "arearange"
      ],
      "description": "Series chart type, which is used with  {@link  StyledMeasureColumn }  to customize series in a mixed chart."
    },
    "SeriesStyleOptions": {
      "type": "object",
      "properties": {
        "lineWidth": {
          "$ref": "#/definitions/LineWidth",
          "description": "Configuration that defines the line width of the series."
        },
        "markers": {
          "$ref": "#/definitions/Markers",
          "description": "Options that define the series markers – symbols or data points that highlight specific values."
        }
      },
      "additionalProperties": false,
      "description": "Specific style options to be applied to specific series in Chart. Supported only for cartesian and polar charts."
    },
    "SortDirection": {
      "type": "string",
      "enum": [
        "sortAsc",
        "sortDesc",
        "sortNone"
      ],
      "description": "Sorting direction: `'sortAsc'` for ascending, `'sortDesc'` for descending, or `'sortNone'` for no sorting."
    },
    "StyledMeasureColumnJSON": {
      "type": "object",
      "properties": {
        "seriesStyleOptions": {
          "$ref": "#/definitions/SeriesStyleOptions",
          "description": "Specific style options to be applied to specific series in Chart. Supported only for cartesian and polar charts."
        },
        "sortType": {
          "$ref": "#/definitions/SortDirection",
          "description": "{@inheritDoc SortDirection}"
        },
        "showOnRightAxis": {
          "type": "boolean",
          "description": "Boolean flag whether to show this value/measure on the right axis (`true`) or on the left axis (`false`)."
        },
        "numberFormatConfig": {
          "$ref": "#/definitions/NumberFormatConfig",
          "description": "{@inheritDoc NumberFormatConfig}"
        },
        "dateFormat": {
          "type": "string",
          "description": "Date format for a measure that produces a date, namely a `min` or `max` aggregation over a date column. Uses [date-fns `format` token syntax](https://date-fns.org/v2.29.3/docs/format), the same as  {@link  StyledColumn.dateFormat } . When it is not set, such a measure is displayed with the same format as a date column of the same granularity. It has no effect on a numeric measure.\n\nApplied by the `Table`, `IndicatorChart` and `PivotTable` components. Other charts do not use it."
        },
        "chartType": {
          "$ref": "#/definitions/SeriesChartType",
          "description": "{@inheritDoc SeriesChartType}"
        },
        "treatNullDataAsZeros": {
          "type": "boolean",
          "description": "Boolean flag whether null values are treated as zeros in the chart.\n\nOn the `value` of a KPI chart, it applies to the sparkline only: a null value is drawn as zero and, for a date `category`, so is every date bucket between the first and the last one that the query returned no row for. The headline value and its comparison are unaffected."
        },
        "connectNulls": {
          "type": "boolean",
          "description": "Boolean flag whether to connect a graph line across null points or render a gap."
        },
        "totalsCalculation": {
          "$ref": "#/definitions/TotalsCalculation",
          "description": "Calculation for the totals of this measure in the pivot table."
        },
        "dataBars": {
          "type": "boolean",
          "description": "Boolean flag whether to display data bars for this measure in the pivot table."
        },
        "dataBarsColor": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "$ref": "#/definitions/UniformDataColorOptions"
            },
            {
              "$ref": "#/definitions/ConditionalDataColorOptions"
            }
          ],
          "description": "Color options for data bars for this measure in the pivot table."
        },
        "name": {
          "type": "string",
          "description": "Name of the measure."
        },
        "column": {
          "$ref": "#/definitions/FunctionCall",
          "description": "Measure definition (function/args), e.g. `{ function: \"measureFactory.sum\", args: [...] }`."
        },
        "color": {
          "$ref": "#/definitions/DataColorOptionsJSON",
          "description": "Color options, where a conditional rule's threshold measure is a function call."
        }
      },
      "required": [
        "column"
      ],
      "additionalProperties": false,
      "description": "JSON-facing type for a styled measure. Reusable for query JSON and future chart JSON (translateChartFromJSON)."
    },
    "TotalsCalculation": {
      "type": "string",
      "enum": [
        "sum",
        "max",
        "min",
        "avg",
        "median"
      ],
      "description": "Aggregation used to calculate the totals and subtotals of a measure in a pivot table."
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

/** The KPI `comparison` data option, which the KPI's own data options mapping builds. */
export const kpiComparisonSchema: JsonSchema = {
  "$schema": "http://json-schema.org/draft-07/schema#",
  "anyOf": [
    {
      "type": "object",
      "properties": {
        "type": {
          "type": "string",
          "const": "previous-period"
        }
      },
      "required": [
        "type"
      ],
      "additionalProperties": false
    },
    {
      "type": "object",
      "properties": {
        "type": {
          "type": "string",
          "const": "delta"
        },
        "value": {
          "$ref": "#/definitions/MeasureItemJSON"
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
          "const": "target"
        },
        "target": {
          "anyOf": [
            {
              "$ref": "#/definitions/MeasureItemJSON"
            },
            {
              "type": "number"
            }
          ]
        }
      },
      "required": [
        "type",
        "target"
      ],
      "additionalProperties": false
    },
    {
      "type": "object",
      "properties": {
        "type": {
          "type": "string",
          "const": "value"
        },
        "value": {
          "$ref": "#/definitions/MeasureItemJSON"
        }
      },
      "required": [
        "type",
        "value"
      ],
      "additionalProperties": false
    }
  ],
  "description": "JSON representation of a KPI chart comparison (`KpiComparison`). Mirrors the CSDK variants; measure baselines are serialized as measure JSON.",
  "definitions": {
    "Arg": {
      "$ref": "#/definitions/ArgValue",
      "description": "Alias for  {@link  ArgValue } ."
    },
    "ArgArray": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/ArgValue"
      },
      "description": "Forward declaration for mutually recursive argument types (see  {@link  ArgValue } )."
    },
    "ArgObject": {
      "type": "object",
      "additionalProperties": {
        "$ref": "#/definitions/ArgValue"
      },
      "description": "Parsed object argument (nested key/value pairs)."
    },
    "ArgValue": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "number"
        },
        {
          "type": "boolean"
        },
        {
          "type": "null"
        },
        {
          "not": {}
        },
        {
          "$ref": "#/definitions/FunctionCall"
        },
        {
          "$ref": "#/definitions/ArgArray"
        },
        {
          "$ref": "#/definitions/ArgObject"
        }
      ],
      "description": "Type to represent a function argument value (matches  {@link  parseArgumentValue  }  output)."
    },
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
    "DataColorConditionJSON": {
      "type": "object",
      "additionalProperties": false,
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
      "description": "JSON form of  {@link  DataColorCondition } , where the threshold measure of a formula-driven condition is a function call such as `measureFactory.average` over `DM.Commerce.Cost`."
    },
    "DataColorOptionsJSON": {
      "anyOf": [
        {
          "$ref": "#/definitions/Exclude%3CDataColorOptions%2CConditionalDataColorOptions%3E"
        },
        {
          "type": "object",
          "additionalProperties": false,
          "properties": {
            "conditions": {
              "type": "array",
              "items": {
                "$ref": "#/definitions/DataColorConditionJSON"
              }
            },
            "type": {
              "type": "string",
              "const": "conditional",
              "description": "Color options type."
            },
            "defaultColor": {
              "type": "string",
              "description": "Default color when no condition is met."
            }
          },
          "required": [
            "type"
          ]
        }
      ],
      "description": "JSON form of  {@link  DataColorOptions } , with conditional rules as  {@link  DataColorConditionJSON } ."
    },
    "DecimalScale": {
      "anyOf": [
        {
          "type": "number"
        },
        {
          "type": "string",
          "const": "auto"
        }
      ],
      "description": "The number of decimal places."
    },
    "Exclude<DataColorOptions,ConditionalDataColorOptions>": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "$ref": "#/definitions/UniformDataColorOptions"
        },
        {
          "$ref": "#/definitions/RangeDataColorOptions"
        }
      ],
      "description": "All possible color options for data."
    },
    "FunctionCall": {
      "type": "object",
      "properties": {
        "function": {
          "type": "string"
        },
        "args": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/Arg"
          }
        }
      },
      "required": [
        "function",
        "args"
      ],
      "additionalProperties": false,
      "description": "Type to represent the structure parsed from compose code."
    },
    "LineWidth": {
      "type": "object",
      "properties": {
        "width": {
          "type": "string",
          "enum": [
            "thin",
            "bold",
            "thick"
          ],
          "description": "Line width type."
        }
      },
      "required": [
        "width"
      ],
      "additionalProperties": false,
      "description": "Configuration that defines line width."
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
    "MeasureItemJSON": {
      "anyOf": [
        {
          "$ref": "#/definitions/FunctionCall"
        },
        {
          "$ref": "#/definitions/StyledMeasureColumnJSON"
        }
      ],
      "description": "Measure item in query JSON: plain function call or styled measure."
    },
    "NumberFormatConfig": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string",
          "enum": [
            "Numbers",
            "Currency",
            "Percent"
          ],
          "description": "Supported formats."
        },
        "decimalScale": {
          "$ref": "#/definitions/DecimalScale",
          "description": "The number of decimal places."
        },
        "trillion": {
          "type": "boolean",
          "description": "Boolean flag whether to show an abbreviation for a number greater than or equal one trillion - e.g. 1T."
        },
        "billion": {
          "type": "boolean",
          "description": "Boolean flag whether to show an abbreviation for a number greater than or equal one billion - e.g. 1B."
        },
        "million": {
          "type": "boolean",
          "description": "Boolean flag whether to show an abbreviation for a number greater than or equal one million - e.g. 1M."
        },
        "kilo": {
          "type": "boolean",
          "description": "Boolean flag whether to show an abbreviation for a number greater than or equal one thousand - e.g. 1K."
        },
        "thousandSeparator": {
          "type": "boolean",
          "description": "Boolean flag whether the thousand separator is shown.\n\nIf true, show the thousand separator, e.g. `1,000`. Otherwise, show `1000`."
        },
        "prefix": {
          "type": "boolean",
          "description": "Boolean flag whether `symbol` is shown in front of or after the number.\n\nIf true, append `symbol` in front of the number, e.g. show `$1000` when `symbol` is `$`.\n\nIf false, append `symbol` after the number, e.g. show `1000¥` when `symbol` is `¥`."
        },
        "symbol": {
          "type": "string",
          "description": "Symbol to show in front of or after the number depending on the value of `prefix`."
        }
      },
      "additionalProperties": false,
      "description": "Configuration for number formatting."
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
    "SeriesChartType": {
      "type": "string",
      "enum": [
        "auto",
        "line",
        "spline",
        "areaspline",
        "bar",
        "area",
        "column",
        "scatter",
        "arearange"
      ],
      "description": "Series chart type, which is used with  {@link  StyledMeasureColumn }  to customize series in a mixed chart."
    },
    "SeriesStyleOptions": {
      "type": "object",
      "properties": {
        "lineWidth": {
          "$ref": "#/definitions/LineWidth",
          "description": "Configuration that defines the line width of the series."
        },
        "markers": {
          "$ref": "#/definitions/Markers",
          "description": "Options that define the series markers – symbols or data points that highlight specific values."
        }
      },
      "additionalProperties": false,
      "description": "Specific style options to be applied to specific series in Chart. Supported only for cartesian and polar charts."
    },
    "SortDirection": {
      "type": "string",
      "enum": [
        "sortAsc",
        "sortDesc",
        "sortNone"
      ],
      "description": "Sorting direction: `'sortAsc'` for ascending, `'sortDesc'` for descending, or `'sortNone'` for no sorting."
    },
    "StyledMeasureColumnJSON": {
      "type": "object",
      "properties": {
        "seriesStyleOptions": {
          "$ref": "#/definitions/SeriesStyleOptions",
          "description": "Specific style options to be applied to specific series in Chart. Supported only for cartesian and polar charts."
        },
        "sortType": {
          "$ref": "#/definitions/SortDirection",
          "description": "{@inheritDoc SortDirection}"
        },
        "showOnRightAxis": {
          "type": "boolean",
          "description": "Boolean flag whether to show this value/measure on the right axis (`true`) or on the left axis (`false`)."
        },
        "numberFormatConfig": {
          "$ref": "#/definitions/NumberFormatConfig",
          "description": "{@inheritDoc NumberFormatConfig}"
        },
        "dateFormat": {
          "type": "string",
          "description": "Date format for a measure that produces a date, namely a `min` or `max` aggregation over a date column. Uses [date-fns `format` token syntax](https://date-fns.org/v2.29.3/docs/format), the same as  {@link  StyledColumn.dateFormat } . When it is not set, such a measure is displayed with the same format as a date column of the same granularity. It has no effect on a numeric measure.\n\nApplied by the `Table`, `IndicatorChart` and `PivotTable` components. Other charts do not use it."
        },
        "chartType": {
          "$ref": "#/definitions/SeriesChartType",
          "description": "{@inheritDoc SeriesChartType}"
        },
        "treatNullDataAsZeros": {
          "type": "boolean",
          "description": "Boolean flag whether null values are treated as zeros in the chart.\n\nOn the `value` of a KPI chart, it applies to the sparkline only: a null value is drawn as zero and, for a date `category`, so is every date bucket between the first and the last one that the query returned no row for. The headline value and its comparison are unaffected."
        },
        "connectNulls": {
          "type": "boolean",
          "description": "Boolean flag whether to connect a graph line across null points or render a gap."
        },
        "totalsCalculation": {
          "$ref": "#/definitions/TotalsCalculation",
          "description": "Calculation for the totals of this measure in the pivot table."
        },
        "dataBars": {
          "type": "boolean",
          "description": "Boolean flag whether to display data bars for this measure in the pivot table."
        },
        "dataBarsColor": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "$ref": "#/definitions/UniformDataColorOptions"
            },
            {
              "$ref": "#/definitions/ConditionalDataColorOptions"
            }
          ],
          "description": "Color options for data bars for this measure in the pivot table."
        },
        "name": {
          "type": "string",
          "description": "Name of the measure."
        },
        "column": {
          "$ref": "#/definitions/FunctionCall",
          "description": "Measure definition (function/args), e.g. `{ function: \"measureFactory.sum\", args: [...] }`."
        },
        "color": {
          "$ref": "#/definitions/DataColorOptionsJSON",
          "description": "Color options, where a conditional rule's threshold measure is a function call."
        }
      },
      "required": [
        "column"
      ],
      "additionalProperties": false,
      "description": "JSON-facing type for a styled measure. Reusable for query JSON and future chart JSON (translateChartFromJSON)."
    },
    "TotalsCalculation": {
      "type": "string",
      "enum": [
        "sum",
        "max",
        "min",
        "avg",
        "median"
      ],
      "description": "Aggregation used to calculate the totals and subtotals of a measure in a pivot table."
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

/** The pivot `grandTotals` data option, which the translator passes through. */
export const pivotGrandTotalsSchema: JsonSchema = {
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "rows": {
      "type": "boolean"
    },
    "columns": {
      "type": "boolean"
    }
  },
  "additionalProperties": false,
  "description": "Data options for grand totals of a pivot table."
};
