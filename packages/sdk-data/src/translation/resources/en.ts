/**
 * Translation dictionary for English language.
 */
export const translation = {
  errors: {
    measure: {
      noAttribute: 'Cannot determine attribute from measure {{measureName}}',
      unsupportedType: 'Unsupported measure type for measure: {{measureName}}',
      dimensionalCalculatedMeasure: {
        noContext: "DimensionalCalculatedMeasure {{measureName}} must have 'context' property",
      },
      dimensionalBaseMeasure: {
        noAttributeDimExpression:
          "DimensionalBaseMeasure {{measureName}} must have 'attribute'/'dim'/'expression' property",
        noAggAggregation:
          "DimensionalBaseMeasure {{measureName}} must have 'agg' or 'aggregation' property",
      },
    },
    attribute: {
      calculatedDateLevel: {
        unknownLevel:
          "Calculated attribute '{{title}}': '{{level}}' is not a date level. Use a level a date dimension offers, such as 'Months'.",
        notDatetime:
          "Calculated attribute '{{title}}': a date level needs the 'datetime' data type, not '{{dataType}}'.",
      },
    },
    dataModel: {
      noName: "'name' must be specified in config for DataModel",
      noMetadata: "'metadata' must be specified in config for DataModel",
    },
    filter: {
      unsupportedType: 'Unsupported filter type: {{filterType}}',
      unsupportedDatetimeLevel:
        'Filters do not support the following "datetime" levels: Hours, MinutesRoundTo30, MinutesRoundTo15, Minutes, Seconds',
      membersFilterNullMember: 'MembersFilter of {{attributeId}} - member cannot be null',
      unsupportedConditionFilter:
        'Jaql for {{attributeName}} contains unsupported condition filter: {{filter}}',
      invalidDateValue: 'Filter date value is an invalid Date',
      dateMeasure: {
        notADateMeasure:
          "'{{measure}}' is not a date measure, so the '{{level}}' level this filter needs has no meaning for it. Use measureGreaterThan and its family to filter a numeric measure by value.",
        levelDimensionMismatch:
          "The '{{level}}' level belongs to {{levelDimension}} but '{{measure}}' answers with a date from {{measureDimension}}. The filter would be applied to {{measureDimension}} and return rows that look right for the wrong dimension. Pass a level from {{measureDimension}}.",
      },
      unexpectedFilterRelationsModelNode: 'Unexpected filter relations model node: {{node}}',
    },
    unknownFilterInFilterRelations:
      'Filter relationship contains a filter {{filterGuid}} which could not be found in the provided filters',
    unsupportedDimensionalElement: 'Unsupported dimensional element type',
  },
};

/**
 * A reference type containing all currently used translation keys.
 * This type serves as a complete resource for creating custom translations,
 * ensuring that all required keys are present and included.
 * It can also be used as Partial to make sure custom translation does not contain any typos.
 *
 * @example
 * ```typescript
 * import { TranslationDictionary } from '@sisense/sdk-data';
 *
 * const customTranslationResources: Partial<TranslationDictionary> = {
 * ```
 * @internal
 */
export type TranslationDictionary = typeof translation;
