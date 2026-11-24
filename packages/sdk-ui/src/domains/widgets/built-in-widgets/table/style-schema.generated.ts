/* eslint-disable */
/**
 * JSON Schema of the public style options of the built-in `table` widget type.
 *
 * GENERATED FILE — do not edit. Run `yarn widget-schemas:generate` in `packages/sdk-ui`.
 */
import type { JsonSchema } from '@/domains/widgets/widget-metadata/types';

/** The style options of the `table` widget type, as JSON Schema. */
export const styleOptionsSchema: JsonSchema = {
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "paddingVertical": {
      "type": "number",
      "description": "Vertical padding around whole table Default value is 8px."
    },
    "paddingHorizontal": {
      "type": "number",
      "description": "Horizontal padding around whole table Default value is 8px."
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
      "description": "Boolean flag whether the height of the component should be automatically adjusted to fit the content.\n\nWhen enabled, the table grows to fit all rows of the current page without an inner vertical scrollbar, and reports its height to the containing dashboard row.\n\nDefault value is `false`. Widgets loaded from a Fusion dashboard instead follow the dashboard's own setting."
    },
    "header": {
      "type": "object",
      "properties": {
        "color": {
          "$ref": "#/definitions/TableColorOptions",
          "description": "Color of header."
        },
        "wordWrap": {
          "type": "boolean",
          "description": "Boolean flag whether long column titles wrap onto several lines.\n\nWhen enabled, the header row grows to fit the tallest wrapped title. When disabled, a title that does not fit stays on one line and is cut off with an ellipsis.\n\nDefault value is `false`."
        }
      },
      "additionalProperties": false,
      "description": "Header options."
    },
    "columns": {
      "type": "object",
      "properties": {
        "alternatingColor": {
          "$ref": "#/definitions/TableColorOptions",
          "description": "Alternating color for columns."
        },
        "width": {
          "type": "string",
          "enum": [
            "auto",
            "content"
          ],
          "description": "Modes of columns width 'auto' - all columns will have the same width and fit the table width (no horizontal scroll) 'content' - columns width will be based on content (default option).\n\nIn `'auto'` mode the even column width takes precedence over any per-column `width` set in `dataOptions`, and interactive resizing is disabled regardless of `resizable` configuration."
        },
        "resizable": {
          "type": "boolean",
          "description": "Enables interactive resizing of column widths by dragging the column border. Default value is `true`. Set to `false` to disable.\n\nIgnored when `width` is `'auto'`, where resizing is always disabled."
        },
        "minWidth": {
          "type": "number",
          "description": "Minimum column width in pixels when resizing. Default value is 120."
        },
        "maxWidth": {
          "type": "number",
          "description": "Maximum column width in pixels when resizing. Default value is 350."
        },
        "widths": {
          "type": "array",
          "items": {
            "type": "number"
          },
          "description": "Current column pixel widths, in display order. Set by the dashboarding layer to make column widths controlled/persisted; not intended for direct use."
        },
        "onColumnsResize": {
          "type": "object",
          "properties": {
            "namedArgs": {
              "type": "object",
              "properties": {
                "widths": {
                  "type": "array",
                  "items": {
                    "type": "number"
                  }
                }
              },
              "required": [
                "widths"
              ],
              "additionalProperties": false
            }
          },
          "description": "Fired with the full set of column widths (pixels, in display order) whenever a column resize completes."
        }
      },
      "additionalProperties": false,
      "description": "Columns options."
    },
    "rows": {
      "type": "object",
      "properties": {
        "alternatingColor": {
          "$ref": "#/definitions/TableColorOptions",
          "description": "Alternating color for rows."
        },
        "wordWrap": {
          "type": "boolean",
          "description": "Boolean flag whether long cell values wrap onto several lines.\n\nWhen enabled, each row grows to fit its tallest wrapped value. When disabled, a value that does not fit stays on one line and is cut off with an ellipsis.\n\nDefault value is `false`."
        }
      },
      "additionalProperties": false,
      "description": "Rows options."
    },
    "borders": {
      "type": "object",
      "properties": {
        "outer": {
          "type": "boolean",
          "description": "Boolean flag whether to show the outer frame of the table (top of the header, left and right sides, bottom of the last row).\n\nDefault value is `true`."
        },
        "rows": {
          "type": "boolean",
          "description": "Boolean flag whether to show the horizontal borders between rows.\n\nDefault value is `true`."
        },
        "columns": {
          "type": "boolean",
          "description": "Boolean flag whether to show the vertical borders between columns.\n\nDefault value is `true`."
        }
      },
      "additionalProperties": false,
      "description": "Borders options.\n\nEvery border is shown by default. The line between the header and the first row is always shown."
    }
  },
  "additionalProperties": false,
  "description": "Configuration options that define functional style of the various elements of the Table Component.",
  "definitions": {
    "TableColorOptions": {
      "type": "object",
      "properties": {
        "enabled": {
          "type": "boolean",
          "description": "Boolean flag whether to fill with color."
        },
        "backgroundColor": {
          "type": "string",
          "description": "Color used for background fill."
        },
        "textColor": {
          "type": "string",
          "description": "Color used for text."
        }
      },
      "required": [
        "enabled"
      ],
      "additionalProperties": false,
      "description": "Configuration for Table color options."
    }
  }
};
