import { TranslatableError } from '../translation/translatable-error.js';
import { createAttribute } from './attributes/attributes.js';
import type { DimensionalElement } from './base.js';
import { createDimension } from './dimensions/index.js';
import { createFilter } from './filters/filters.js';
import type { Element } from './interfaces.js';
import { createMeasure } from './measures/measures.js';
import { MetadataTypes } from './types.js';

/**
 * Generate an array of dimension model instances out of the given JSON array.
 *
 * @param items - A JSON array to create elements from.
 * @returns An array of dimensional model instances.
 * @internal
 */
export function createAll(items: Array<any>): Element[] {
  return items.map((e) => create(e) as DimensionalElement);
}

/**
 * Generate a dimension model instance out of the given JSON object, or an array of instances out
 * of the given JSON array.
 *
 * @param item - A JSON object to create an Element from, or a JSON array to create elements from.
 * @returns A dimensional model instance, or an array of instances when `item` is an array.
 * @internal
 */
export function create(item: any): Element | Element[] {
  if (Array.isArray(item)) {
    return createAll(item);
  }

  // todo: implement filter generation
  if (MetadataTypes.isFilter(item)) {
    return createFilter(item);
  } else if (MetadataTypes.isCalculatedAttribute(item)) {
    // A calculated dimension shares the formula/context shape with a calculated measure and its
    // JAQL `type` is not in the attribute-type list, so it must be matched explicitly here.
    return createAttribute(item);
  } else if (MetadataTypes.isMeasure(item)) {
    return createMeasure(item);
  } else if (MetadataTypes.isAttribute(item)) {
    return createAttribute(item);
  }

  // dimension
  else if (
    MetadataTypes.isDimension(item) ||
    item.dim ||
    item.id ||
    item.type === 'dimension' ||
    item.attributes ||
    item.dimtype
  ) {
    return createDimension(item);
  }

  throw new TranslatableError('errors.unsupportedDimensionalElement');
}
