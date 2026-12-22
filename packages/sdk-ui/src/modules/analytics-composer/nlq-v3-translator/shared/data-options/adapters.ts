import type { Attribute, Measure } from '@sisense/sdk-data';

import type {
  StyledColumn,
  StyledMeasureColumn,
} from '@/domains/visualizations/core/chart-data-options/types.js';

import type { NlqTranslationError } from '../../../types.js';
import type {
  DimensionItemJSON,
  DimensionTranslationItem,
  MeasureItemJSON,
  MeasureTranslationItem,
} from '../../types.js';
import { dataOptionsPath, joinPathStrings } from '../utils/error-path.js';

/**
 * Shared adapters and utilities for data options translation.
 * Used by chart and pivot-table translators.
 */

/** Whether a data options axis holds dimensions or measures. */
export type AxisType = 'dimension' | 'measure';

/**
 * Converts translated dimensions to chart data options columns.
 *
 * @param items - Translated dimensions with optional style.
 * @returns The bare attribute for an unstyled item, or a styled column for a styled one.
 */
export function adaptDimensionsToStyledColumn(
  items: DimensionTranslationItem[],
): (Attribute | StyledColumn)[] {
  return items.map(({ attribute, style }) => (style ? { column: attribute, ...style } : attribute));
}

/**
 * Converts translated measures to chart data options measure columns.
 *
 * @param items - Translated measures with optional style.
 * @returns The bare measure for an unstyled item, or a styled measure column for a styled one.
 */
export function adaptMeasuresToStyledMeasureColumn(
  items: MeasureTranslationItem[],
): (Measure | StyledMeasureColumn)[] {
  return items.map(({ measure, style }) => (style ? { column: measure, ...style } : measure));
}

/**
 * Normalizes a dimension axis value to an array.
 *
 * @param value - A single dimension item or an array of them.
 * @returns The items as an array.
 */
export function toDimensionItemsJSON(
  value: DimensionItemJSON | DimensionItemJSON[],
): DimensionItemJSON[] {
  return Array.isArray(value) ? value : [value];
}

/**
 * Normalizes a measure axis value to an array.
 *
 * @param value - A single measure item or an array of them.
 * @returns The items as an array.
 */
export function toMeasureItemsJSON(value: MeasureItemJSON | MeasureItemJSON[]): MeasureItemJSON[] {
  return Array.isArray(value) ? value : [value];
}

/**
 * Normalizes a data options axis value of either kind to an array.
 *
 * @param value - A single dimension or measure item, or an array of them.
 * @returns The items as an array.
 */
export function toDataOptionItemsJSON(
  value: DimensionItemJSON | DimensionItemJSON[] | MeasureItemJSON | MeasureItemJSON[],
): (DimensionItemJSON | MeasureItemJSON)[] {
  return Array.isArray(value) ? value : [value];
}

// eslint-disable-next-line security/detect-unsafe-regex -- anchored, with no quantified group nested in another quantifier, so matching is linear.
const TOP_LEVEL_CONSTRUCT_PATH = /^(dimensions|measures|filters|highlights)(\[\d+\])?$/;

/**
 * Maps inner translation errors to dataOptions axis context.
 *
 * @param axisKey - The axis name, e.g. `category`.
 * @returns A mapper that rewrites an error's path: a top-level construct path (e.g.
 *   `measures[1]`) or a dataOptions path becomes the axis path (e.g. `dataOptions.value[1]`);
 *   any other path has its trailing index dropped and the axis path appended.
 */
export function withAxisContext(axisKey: string): (e: NlqTranslationError) => NlqTranslationError {
  return (e) => {
    const itemMatch = e.path.match(/\[(\d+)\]$/);
    const itemIndex = itemMatch ? Number(itemMatch[1]) : undefined;
    const axisSegment = dataOptionsPath(axisKey, itemIndex);

    if (TOP_LEVEL_CONSTRUCT_PATH.test(e.path) || e.path.startsWith('dataOptions')) {
      return { ...e, path: axisSegment };
    }

    const pathPrefix = e.path.replace(/\[\d+\]$/, '');

    return {
      ...e,
      path: joinPathStrings(pathPrefix, axisSegment),
    };
  };
}
