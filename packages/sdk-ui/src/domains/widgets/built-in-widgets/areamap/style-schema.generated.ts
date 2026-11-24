/* eslint-disable */
/**
 * JSON Schema of the public style options of the built-in `areamap` widget type.
 *
 * GENERATED FILE — do not edit. Run `yarn widget-schemas:generate` in `packages/sdk-ui`.
 */
import type { JsonSchema } from '@/domains/widgets/widget-metadata/types';

/** The style options of the `areamap` widget type, as JSON Schema. */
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
    "mapType": {
      "$ref": "#/definitions/AreamapType",
      "description": "Type of map to display on the AreamapChart component."
    }
  },
  "additionalProperties": false,
  "description": "Configuration options that define functional style of the various elements of the AreamapChart component.",
  "definitions": {
    "AreamapType": {
      "type": "string",
      "enum": [
        "world",
        "usa"
      ],
      "description": "Type of map to display on the AreamapChart component."
    }
  }
};
