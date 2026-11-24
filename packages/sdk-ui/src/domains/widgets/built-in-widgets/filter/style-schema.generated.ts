/* eslint-disable */
/**
 * JSON Schema of the public style options of the built-in `filter` widget type.
 *
 * GENERATED FILE — do not edit. Run `yarn widget-schemas:generate` in `packages/sdk-ui`.
 */
import type { JsonSchema } from '@/domains/widgets/widget-metadata/types';

/** The style options of the `filter` widget type, as JSON Schema. */
export const styleOptionsSchema: JsonSchema = {
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "additionalProperties": false,
  "properties": {
    "control": {
      "$ref": "#/definitions/FilterWidgetControlStyleOptions",
      "description": "Styling of the filter control."
    },
    "spaceAround": {
      "$ref": "#/definitions/SpaceSizes",
      "description": "Space between widget container edge and the chart."
    },
    "cornerRadius": {
      "$ref": "#/definitions/RadiusSizes",
      "description": "Corner radius of the widget container."
    },
    "shadow": {
      "$ref": "#/definitions/ShadowsTypes",
      "description": "Shadow level of the widget container.\n\nEffective only when spaceAround is defined."
    },
    "border": {
      "type": "boolean",
      "description": "Widget container border toggle."
    },
    "borderColor": {
      "type": "string",
      "description": "Widget container border color."
    },
    "backgroundColor": {
      "type": "string",
      "description": "Widget background color.\n\nAffects chart background color as well."
    },
    "header": {
      "type": "object",
      "properties": {
        "hidden": {
          "type": "boolean",
          "description": "Header visibility toggle."
        },
        "titleTextColor": {
          "type": "string",
          "description": "Header title text color."
        },
        "titleAlignment": {
          "$ref": "#/definitions/AlignmentTypes",
          "description": "Header title alignment."
        },
        "dividerLine": {
          "type": "boolean",
          "description": "Toggle of the divider line between widget header and chart."
        },
        "dividerLineColor": {
          "type": "string",
          "description": "Divider line color."
        },
        "backgroundColor": {
          "type": "string",
          "description": "Header background color."
        }
      },
      "additionalProperties": false,
      "description": "Widget header styles."
    }
  },
  "description": "Styling of a filter widget: the container, plus the filter control inside it.",
  "definitions": {
    "AlignmentTypes": {
      "type": "string",
      "enum": [
        "Left",
        "Center",
        "Right"
      ],
      "description": "Possible types of text alignment."
    },
    "FilterWidgetControlAlignHorizontal": {
      "type": "string",
      "enum": [
        "left",
        "center",
        "right"
      ],
      "description": "Horizontal placement of the filter control inside the widget."
    },
    "FilterWidgetControlAlignVertical": {
      "type": "string",
      "enum": [
        "top",
        "middle",
        "bottom"
      ],
      "description": "Vertical placement of the filter control inside the widget."
    },
    "FilterWidgetControlCornerRadius": {
      "type": "string",
      "enum": [
        "none",
        "xs",
        "s",
        "m",
        "l",
        "xl"
      ],
      "description": "Corner roundness of the filter control, as a step rather than a pixel value. Maps to pixel radii: `none`=0, `xs`=2, `s`=4, `m`=6, `l`=8, `xl`=20."
    },
    "FilterWidgetControlSize": {
      "type": "string",
      "enum": [
        "xs",
        "s",
        "m",
        "l",
        "xl"
      ],
      "description": "Height of the filter control, as a step rather than a pixel value. Maps to pixel heights: `xs`=24, `s`=28, `m`=32, `l`=36, `xl`=40."
    },
    "FilterWidgetControlStyleOptions": {
      "type": "object",
      "properties": {
        "primaryText": {
          "type": "string",
          "description": "Selected value, chevron, and option text in the open list."
        },
        "secondaryText": {
          "type": "string",
          "description": "Placeholder, search icon, `+N`, disabled and empty copy."
        },
        "background": {
          "type": "string",
          "description": "Fill of the control and of the open list."
        },
        "borderEnabled": {
          "type": "boolean",
          "description": "When false, the control has no border. The open list has no border either way."
        },
        "borderColor": {
          "type": "string",
          "description": "Border color of the control, when `borderEnabled` is true."
        },
        "accentColor": {
          "type": "string",
          "description": "Brand / accent for the control's primary action — the date panel's Apply button — and for any selection highlight the design fills with the brand color."
        },
        "size": {
          "$ref": "#/definitions/FilterWidgetControlSize",
          "description": "Height of the control. Rows in the open list stay 30px."
        },
        "cornerRadius": {
          "$ref": "#/definitions/FilterWidgetControlCornerRadius",
          "description": "Corner roundness of the control and of the open list."
        },
        "alignHorizontal": {
          "$ref": "#/definitions/FilterWidgetControlAlignHorizontal"
        },
        "alignVertical": {
          "$ref": "#/definitions/FilterWidgetControlAlignVertical"
        }
      },
      "additionalProperties": false,
      "description": "Styling of the filter control itself — the field the user picks values in — as opposed to the widget container around it.\n\nOmitted properties fall back to the dashboard theme, and then to the SDK defaults (`size` and `cornerRadius` `'s'`, left/middle alignment, standard light palette)."
    },
    "RadiusSizes": {
      "type": "string",
      "enum": [
        "None",
        "Large",
        "Medium",
        "Small"
      ],
      "description": "Possible sizes for border radius."
    },
    "ShadowsTypes": {
      "type": "string",
      "enum": [
        "None",
        "Light",
        "Medium",
        "Dark"
      ],
      "description": "Possible types of shadows."
    },
    "SpaceSizes": {
      "type": "string",
      "enum": [
        "None",
        "Large",
        "Medium",
        "Small"
      ],
      "description": "Possible sizes for spacing."
    }
  }
};
