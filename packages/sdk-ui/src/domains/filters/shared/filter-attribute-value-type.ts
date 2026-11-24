import type { Attribute, DimensionalCalculatedAttribute } from '@sisense/sdk-data';
import { isDatetime, isLevelAttribute, isNumber, isText, MetadataTypes } from '@sisense/sdk-data';

/**
 * Value type of a filterable attribute — which condition / editor catalogue applies.
 *
 * Shared by the dashboard filter editor and the FilterWidget so both resolve
 * text / numeric / datetime the same way (including calculated dimensions).
 */
export type FilterAttributeValueType = 'text' | 'numeric' | 'datetime';

/**
 * Resolves the value type of an attribute for filter editing and FilterWidget
 * condition UIs.
 *
 * @param attribute - Attribute to resolve.
 * @returns The value type, or `null` when none applies (attribute is not filterable
 *   with the standard editors / condition catalogues).
 */
export function getFilterAttributeValueType(attribute: Attribute): FilterAttributeValueType | null {
  // A calculated dimension reports the metadata kind `'calculatedattribute'` as its `type`, which
  // is not a value type; the value type of its formula is carried in `dataType` instead. One built
  // in code may carry no `dataType` (the type is optional), so an absent one defaults to text
  // rather than to non-editable, unless it is at a date level, which only a date has. A
  // `dataType` that is present but unrecognized falls through to `null`, as any other attribute
  // with an unrecognized type does.
  const isCalculated = MetadataTypes.isCalculatedAttribute(attribute);
  const valueType =
    (isCalculated
      ? (attribute as DimensionalCalculatedAttribute).dataType ??
        (isLevelAttribute(attribute) ? 'datetime' : 'text')
      : attribute.type) ?? '';

  if (isText(valueType)) {
    return 'text';
  }
  if (isNumber(valueType)) {
    return 'numeric';
  }
  if (isDatetime(valueType)) {
    // A date calculated dimension is not editable. A plain one has no level to change, and the
    // datetime editors are not verified for a leveled one (it has a formula, not a column), so
    // editing stays off for both.
    return isCalculated ? null : 'datetime';
  }
  return null;
}

/**
 * @deprecated Prefer {@link getFilterAttributeValueType}. Kept as the filter-editor name.
 */
export const getFilterEditorValueType = getFilterAttributeValueType;
