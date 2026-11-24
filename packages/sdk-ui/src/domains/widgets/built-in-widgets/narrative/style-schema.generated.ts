/* eslint-disable */
/**
 * JSON Schema of the public style options of the built-in `narrative` widget type.
 *
 * GENERATED FILE — do not edit. Run `yarn widget-schemas:generate` in `packages/sdk-ui`.
 */
import type { JsonSchema } from '@/domains/widgets/widget-metadata/types';

/** The style options of the `narrative` widget type, as JSON Schema. */
export const styleOptionsSchema: JsonSchema = {
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "additionalProperties": false,
  "properties": {
    "isAutoHeight": {
      "type": "boolean",
      "description": "Sizes the widget to its content — no scrolling, no empty space — instead of the size its container gives it. Inside a dashboard it applies to a row whose widgets all have it on."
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
  "description": "Style options of the dashboard narrative widget: its container and header, and whether its height follows the content.",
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
