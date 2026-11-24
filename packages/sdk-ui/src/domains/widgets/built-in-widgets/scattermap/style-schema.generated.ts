/* eslint-disable */
/**
 * JSON Schema of the public style options of the built-in `scattermap` widget type.
 *
 * GENERATED FILE — do not edit. Run `yarn widget-schemas:generate` in `packages/sdk-ui`.
 */
import type { JsonSchema } from '@/domains/widgets/widget-metadata/types';

/** The style options of the `scattermap` widget type, as JSON Schema. */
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
    "markers": {
      "$ref": "#/definitions/ScattermapMarkers"
    }
  },
  "additionalProperties": false,
  "description": "Configuration options that define functional style of the various elements of ScattermapChart.",
  "definitions": {
    "ScattermapMarkers": {
      "type": "object",
      "properties": {
        "fill": {
          "type": "string",
          "enum": [
            "filled",
            "filled-light",
            "hollow",
            "hollow-bold"
          ],
          "description": "Specifies the fill style of the markers."
        },
        "size": {
          "type": "object",
          "properties": {
            "defaultSize": {
              "type": "number",
              "description": "The default size of the markers."
            },
            "minSize": {
              "type": "number",
              "description": "The minimum size of the markers when using a \"size\" data field."
            },
            "maxSize": {
              "type": "number",
              "description": "The maximum size of the markers when using a \"size\" data field."
            }
          },
          "additionalProperties": false,
          "description": "Specifies the size configuration for the markers."
        }
      },
      "additionalProperties": false,
      "description": "Markers style configuration of Scattermap chart."
    }
  }
};
