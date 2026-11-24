/* eslint-disable */
/**
 * JSON Schema of the public style options of the built-in `indicator` widget type.
 *
 * GENERATED FILE — do not edit. Run `yarn widget-schemas:generate` in `packages/sdk-ui`.
 */
import type { JsonSchema } from '@/domains/widgets/widget-metadata/types';

/** The style options of the `indicator` widget type, as JSON Schema. */
export const styleOptionsSchema: JsonSchema = {
  "$schema": "http://json-schema.org/draft-07/schema#",
  "anyOf": [
    {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "width": {
          "type": "number",
          "description": "Total width of the component, which is considered in the following order of priority:\n\n1. Value passed to this property (in pixels). 2. Width of the container wrapping this component. 3. Default value of 200px."
        },
        "height": {
          "type": "number",
          "description": "Total height of the component, which is considered in the following order of priority:\n\n1. Value passed to this property (in pixels). 2. Height of the container wrapping this component. 3. Default value of 200px (for component without header) or 225px (for component with header)."
        },
        "indicatorComponents": {
          "$ref": "#/definitions/IndicatorComponents"
        },
        "forceTickerView": {
          "type": "boolean",
          "description": "Boolean flag to force render indicator in ticker mode regardless of display size."
        },
        "subtype": {
          "type": "string",
          "const": "indicator/numeric"
        },
        "numericSubtype": {
          "type": "string",
          "const": "numericSimple"
        },
        "skin": {
          "type": "string",
          "enum": [
            "vertical",
            "horizontal"
          ]
        }
      },
      "required": [
        "numericSubtype",
        "skin",
        "subtype"
      ]
    },
    {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "width": {
          "type": "number",
          "description": "Total width of the component, which is considered in the following order of priority:\n\n1. Value passed to this property (in pixels). 2. Width of the container wrapping this component. 3. Default value of 200px."
        },
        "height": {
          "type": "number",
          "description": "Total height of the component, which is considered in the following order of priority:\n\n1. Value passed to this property (in pixels). 2. Height of the container wrapping this component. 3. Default value of 200px (for component without header) or 225px (for component with header)."
        },
        "indicatorComponents": {
          "$ref": "#/definitions/IndicatorComponents"
        },
        "forceTickerView": {
          "type": "boolean",
          "description": "Boolean flag to force render indicator in ticker mode regardless of display size."
        },
        "subtype": {
          "type": "string",
          "const": "indicator/numeric"
        },
        "numericSubtype": {
          "type": "string",
          "const": "numericBar"
        }
      },
      "required": [
        "numericSubtype",
        "subtype"
      ]
    },
    {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "width": {
          "type": "number",
          "description": "Total width of the component, which is considered in the following order of priority:\n\n1. Value passed to this property (in pixels). 2. Width of the container wrapping this component. 3. Default value of 200px."
        },
        "height": {
          "type": "number",
          "description": "Total height of the component, which is considered in the following order of priority:\n\n1. Value passed to this property (in pixels). 2. Height of the container wrapping this component. 3. Default value of 200px (for component without header) or 225px (for component with header)."
        },
        "indicatorComponents": {
          "$ref": "#/definitions/IndicatorComponents"
        },
        "forceTickerView": {
          "type": "boolean",
          "description": "Boolean flag to force render indicator in ticker mode regardless of display size."
        },
        "subtype": {
          "type": "string",
          "const": "indicator/gauge"
        },
        "skin": {
          "type": "number",
          "enum": [
            1,
            2
          ]
        },
        "tickerBarHeight": {
          "type": "number",
          "description": "Bar height for gauge indicator in ticker mode."
        }
      },
      "required": [
        "skin",
        "subtype"
      ]
    }
  ],
  "description": "Configuration options that define functional style of the various elements of IndicatorChart.",
  "definitions": {
    "IndicatorComponents": {
      "type": "object",
      "properties": {
        "title": {
          "type": "object",
          "properties": {
            "shouldBeShown": {
              "type": "boolean",
              "description": "Whether the title should be shown."
            },
            "text": {
              "type": "string",
              "description": "The text of the title."
            }
          },
          "required": [
            "shouldBeShown"
          ],
          "additionalProperties": false,
          "description": "The main title of the indicator chart."
        },
        "secondaryTitle": {
          "type": "object",
          "properties": {
            "text": {
              "type": "string",
              "description": "The text of the secondary title."
            }
          },
          "additionalProperties": false,
          "description": "The secondary title of the indicator chart to be shown when `secondary` is specified in  {@link  IndicatorChartDataOptions  } ."
        },
        "ticks": {
          "type": "object",
          "properties": {
            "shouldBeShown": {
              "type": "boolean",
              "description": "Whether the ticks should be shown."
            }
          },
          "required": [
            "shouldBeShown"
          ],
          "additionalProperties": false,
          "description": "The ticks displayed on the indicator chart."
        },
        "labels": {
          "type": "object",
          "properties": {
            "shouldBeShown": {
              "type": "boolean",
              "description": "Whether the labels should be shown."
            }
          },
          "required": [
            "shouldBeShown"
          ],
          "additionalProperties": false,
          "description": "The value labels of the indicator chart."
        }
      },
      "additionalProperties": false,
      "description": "Configuration options that define components of an indicator chart."
    }
  }
};
