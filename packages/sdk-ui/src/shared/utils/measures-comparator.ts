import type {
  CalculatedMeasure,
  Element,
  Filter,
  Measure,
  MeasureContext,
} from '@sisense/sdk-data';
import isEqual from 'lodash-es/isEqual';

import { areFiltersEqual } from './filters-comparator';

/**
 * Checks if the measures have changed by deep comparison.
 *
 * @param prevMeasures - Previous measures.
 * @param newMeasures - New measures.
 * @returns Whether the measures have changed.
 */
export const areMeasuresChanged = (
  prevMeasures: Measure[] | undefined,
  newMeasures: Measure[] | undefined,
): boolean => {
  // if both measures are undefined, nothing has changed
  if (prevMeasures === undefined && newMeasures === undefined) {
    return false;
  }
  // if one of the measures is undefined, and other not - changed
  if (prevMeasures === undefined || newMeasures === undefined) {
    return true;
  }
  // if the length of the measures is different - changed
  if (prevMeasures.length !== newMeasures.length) {
    return true;
  }
  // if both measures are empty - nothing has changed
  if (prevMeasures.length === 0 && newMeasures.length === 0) {
    return false;
  }

  const wasChangesDetectedPerMeasure: boolean[] = prevMeasures.map((prevMeasure, i) => {
    const newMeasure = newMeasures[i];
    return !areMeasuresEqual(prevMeasure, newMeasure);
  });
  return wasChangesDetectedPerMeasure.includes(true);
};

function isCalculatedMeasure(measure: Measure): measure is CalculatedMeasure {
  return 'context' in measure && 'expression' in measure;
}

/**
 * Compares two measures.
 *
 * @param measureA - The first measure.
 * @param measureB - The second measure.
 * @returns `true` if the measures are equal.
 */
function areMeasuresEqual(measureA: Measure, measureB: Measure): boolean {
  // calculated measures can contain filters in their contexts so need to be compared separately
  if (isCalculatedMeasure(measureA) && isCalculatedMeasure(measureB)) {
    return areCalculatedMeasuresEqual(measureA, measureB);
  }

  return isEqual(measureA, measureB);
}

/**
 * Compares two calculated measures.
 *
 * @param measureA - The first calculated measure.
 * @param measureB - The second calculated measure.
 * @returns `true` if the measures are equal, comparing filters in their contexts as filters.
 */
function areCalculatedMeasuresEqual(
  measureA: CalculatedMeasure,
  measureB: CalculatedMeasure,
): boolean {
  // calculated measures can contain filters in their contexts
  // so we need to compare contexts separately with considering filters comparison rules
  const { context: contextA, ...restA } = measureA;
  const { context: contextB, ...restB } = measureB;

  return areContextsEqual(contextA, contextB) && isEqual(restA, restB);
}

/**
 * Checks if the provided entity is an Element.
 *
 * @param maybeElement - Value to check.
 * @returns `true` if the value is an element.
 */
const isElement = (maybeElement: unknown): maybeElement is Element => {
  return typeof maybeElement === 'object' && !!maybeElement && 'type' in maybeElement;
};

/**
 * Checks if the provided entity is a Filter.
 *
 * @param maybeFilter - Value to check.
 * @returns `true` if the value is a filter.
 */
const isFilter = (maybeFilter: unknown): maybeFilter is Filter => {
  return isElement(maybeFilter) && maybeFilter.type === 'filter';
};

/**
 * Compares two contexts of calculated measures.
 *
 * @param contextA - The first context.
 * @param contextB - The second context.
 * @returns `true` if the contexts have the same keys, in the same order, and equal values.
 */
function areContextsEqual(contextA: MeasureContext, contextB: MeasureContext): boolean {
  // compare keys first
  const contextAKeys = Object.keys(contextA);
  const contextBKeys = Object.keys(contextB);
  const areKeysEqual = isEqual(contextAKeys, contextBKeys);
  if (!areKeysEqual) {
    return false;
  }
  // compare values
  return contextAKeys.every((key) => {
    const valueA = contextA[key];
    const valueB = contextB[key];
    // MeasureContext of calculated measure can recursively contain other calculated measures
    if (isCalculatedMeasure(valueA) && isCalculatedMeasure(valueB)) {
      return areCalculatedMeasuresEqual(valueA, valueB);
    }
    // compare filters with special rules
    if (isFilter(valueA) && isFilter(valueB)) {
      return areFiltersEqual(valueA, valueB);
    }
    return isEqual(valueA, valueB);
  });
}
