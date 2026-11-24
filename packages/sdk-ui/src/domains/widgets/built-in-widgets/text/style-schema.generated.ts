/* eslint-disable */
/**
 * JSON Schema of the public style options of the built-in `text` widget type.
 *
 * GENERATED FILE — do not edit. Run `yarn widget-schemas:generate` in `packages/sdk-ui`.
 */
import type { JsonSchema } from '@/domains/widgets/widget-metadata/types';

/** The style options of the `text` widget type, as JSON Schema. */
export const styleOptionsSchema: JsonSchema = {
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "html": {
      "type": "string"
    },
    "vAlign": {
      "type": "string",
      "enum": [
        "valign-middle",
        "valign-top",
        "valign-bottom"
      ]
    },
    "bgColor": {
      "type": "string"
    }
  },
  "required": [
    "html",
    "vAlign",
    "bgColor"
  ],
  "additionalProperties": false,
  "description": "Style settings defining the look and feel of TextWidget."
};
