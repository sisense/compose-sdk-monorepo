/* eslint-disable */
/**
 * JSON Schema of the public style options of the built-in `calendar-heatmap` widget type.
 *
 * GENERATED FILE — do not edit. Run `yarn widget-schemas:generate` in `packages/sdk-ui`.
 */
import type { JsonSchema } from '@/domains/widgets/widget-metadata/types';

/** The style options of the `calendar-heatmap` widget type, as JSON Schema. */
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
    "subtype": {
      "$ref": "#/definitions/CalendarHeatmapSubtype",
      "description": "{@inheritDoc CalendarHeatmapSubtype}"
    },
    "viewType": {
      "$ref": "#/definitions/CalendarHeatmapViewType",
      "description": "{@inheritDoc CalendarHeatmapViewType}"
    },
    "startOfWeek": {
      "$ref": "#/definitions/CalendarDayOfWeek",
      "description": "Determines which day of the week to start the calendar with."
    },
    "cellLabels": {
      "$ref": "#/definitions/CalendarHeatmapCellLabels",
      "description": "Configuration for day numbers (1-31) in calendar cells."
    },
    "dayLabels": {
      "type": "object",
      "properties": {
        "enabled": {
          "type": "boolean",
          "description": "Boolean flag that defines if calendar weekday names should be shown."
        },
        "textStyle": {
          "$ref": "#/definitions/TextStyle",
          "description": "Style configuration for calendar weekday names."
        }
      },
      "additionalProperties": false,
      "description": "Configuration for weekday names in the header."
    },
    "monthLabels": {
      "type": "object",
      "properties": {
        "enabled": {
          "type": "boolean",
          "description": "Boolean flag that defines if month names should be shown."
        },
        "textStyle": {
          "$ref": "#/definitions/TextStyle",
          "description": "Style configuration for month names."
        }
      },
      "additionalProperties": false,
      "description": "Configuration for month names in multi-month view types."
    },
    "weekends": {
      "type": "object",
      "properties": {
        "enabled": {
          "type": "boolean",
          "description": "Boolean flag that enables/disables weekend highlighting."
        },
        "days": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/CalendarDayOfWeek"
          },
          "description": "Weekend days - defaults to ['saturday', 'sunday']."
        },
        "cellColor": {
          "type": "string",
          "description": "Calendar cell color for weekend days."
        },
        "hideValues": {
          "type": "boolean",
          "description": "Whether to hide values in tooltip for weekend days."
        }
      },
      "additionalProperties": false,
      "description": "Configuration for weekend days."
    },
    "pagination": {
      "type": "object",
      "properties": {
        "enabled": {
          "type": "boolean",
          "description": "Boolean flag that defines if pagination controls should be shown."
        },
        "textStyle": {
          "$ref": "#/definitions/TextStyle",
          "description": "Style configuration for pagination controls text."
        },
        "startMonth": {
          "type": "string",
          "format": "date-time",
          "description": "Start month to display when the chart is first rendered."
        }
      },
      "additionalProperties": false,
      "description": "Configuration for pagination controls in multi-month view types."
    }
  },
  "additionalProperties": false,
  "description": "Configuration options that define functional style of the various elements of calendar-heatmap chart.",
  "definitions": {
    "CalendarDayOfWeek": {
      "type": "string",
      "enum": [
        "sunday",
        "monday",
        "tuesday",
        "wednesday",
        "thursday",
        "friday",
        "saturday"
      ],
      "description": "Day of the week."
    },
    "CalendarHeatmapCellLabels": {
      "type": "object",
      "properties": {
        "enabled": {
          "type": "boolean",
          "description": "Boolean flag that defines if calendar day numbers should be shown in cells."
        },
        "textStyle": {
          "type": "object",
          "additionalProperties": false,
          "properties": {
            "color": {
              "type": "string",
              "description": "Color of the labels text.\n\nThe \"contrast\" color applies the maximum contrast between the background and the text."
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
          "description": "Style configuration for calendar day numbers in cells."
        }
      },
      "additionalProperties": false,
      "description": "Configuration for day numbers (1-31) labels in calendar-heatmap cells."
    },
    "CalendarHeatmapSubtype": {
      "type": "string",
      "enum": [
        "calendar-heatmap/split",
        "calendar-heatmap/continuous"
      ],
      "description": "Calendar heatmap chart subtype."
    },
    "CalendarHeatmapViewType": {
      "type": "string",
      "enum": [
        "month",
        "quarter",
        "half-year",
        "year"
      ],
      "description": "View type determines how many months to display: 'month' (1), 'quarter' (3), 'half-year' (6), 'year' (12)."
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
    }
  }
};
