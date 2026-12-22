import type { Attribute, LevelAttribute } from '@sisense/sdk-data';

import type { FunctionContext, ProcessedArg } from '../../types.js';
import { isDateLevelAttribute } from '../utils/attribute-helpers.js';
import { validateDatetimeMemberStrings } from '../validation/datetime-member-validation.js';
import {
  normalizeDatetimeRangeBound,
  validateDatetimeRange,
} from '../validation/datetime-range-validation.js';
import { validateDatetimeRelativeFilter } from '../validation/datetime-relative-validation.js';

function extractLevelAttribute(
  processedArgs: ProcessedArg[],
  context: FunctionContext,
): LevelAttribute {
  const attribute = processedArgs[0];
  if (!attribute || typeof attribute !== 'object' || !('granularity' in attribute)) {
    throw new Error(
      `${context.pathPrefix}args[0]: Expected date level attribute as first argument.`,
    );
  }
  return attribute as LevelAttribute;
}

/**
 * Validates the members of a `filterFactory.members` filter on a date level attribute.
 * Arguments of a filter on a non-date attribute, and an empty members list (include all),
 * pass through unchecked.
 *
 * @param processedArgs - The filter factory arguments: the attribute, then the members.
 * @param context - Processing context; its `pathPrefix` prefixes error messages.
 * @returns The arguments unchanged.
 * @throws Error if the members are not an array or a member is not valid for the level.
 */
export function processDatetimeMembersFilter(
  processedArgs: ProcessedArg[],
  context: FunctionContext,
): ProcessedArg[] {
  const attribute = processedArgs[0];
  if (
    !attribute ||
    typeof attribute !== 'object' ||
    !isDateLevelAttribute(attribute as Attribute)
  ) {
    return processedArgs;
  }

  const levelAttribute = attribute as LevelAttribute;
  const members = processedArgs[1];
  if (!Array.isArray(members)) {
    throw new Error(`${context.pathPrefix}args[1]: Expected string array of members.`);
  }
  // Empty members is an include-all no-op (Fusion "include all" date filter).
  if (members.length === 0) {
    return processedArgs;
  }
  validateDatetimeMemberStrings(members, levelAttribute.granularity, context.pathPrefix);
  return processedArgs;
}

/**
 * Validates the `from` and `to` bounds of a `filterFactory.dateRange` filter and normalizes them
 * for the attribute's level (period levels drop the time component).
 *
 * @param processedArgs - The filter factory arguments, led by the date level attribute.
 * @param context - Processing context; its `pathPrefix` prefixes error messages.
 * @returns A copy of the arguments with normalized bounds.
 * @throws Error if the first argument is not a date level attribute or the bounds are invalid.
 */
export function processDatetimeRangeFilter(
  processedArgs: ProcessedArg[],
  context: FunctionContext,
): ProcessedArg[] {
  const attribute = extractLevelAttribute(processedArgs, context);
  const from = processedArgs[1] as Date | string | undefined;
  const to = processedArgs[2] as Date | string | undefined;

  validateDatetimeRange(attribute.granularity, from, to, context.pathPrefix);

  const next = [...processedArgs] as ProcessedArg[];
  if (from !== undefined) {
    next[1] = normalizeDatetimeRangeBound(from, attribute.granularity);
  }
  if (to !== undefined) {
    next[2] = normalizeDatetimeRangeBound(to, attribute.granularity);
  }
  return next;
}

/**
 * Validates the `from` bound of a `filterFactory.dateFrom` filter and normalizes it for the
 * attribute's level.
 *
 * @param processedArgs - The filter factory arguments, led by the date level attribute.
 * @param context - Processing context; its `pathPrefix` prefixes error messages.
 * @returns A copy of the arguments with the normalized bound.
 * @throws Error if the first argument is not a date level attribute or the bound is invalid.
 */
export function processDatetimeFromFilter(
  processedArgs: ProcessedArg[],
  context: FunctionContext,
): ProcessedArg[] {
  const attribute = extractLevelAttribute(processedArgs, context);
  const from = processedArgs[1] as Date | string;

  validateDatetimeRange(attribute.granularity, from, undefined, context.pathPrefix);

  const next = [...processedArgs] as ProcessedArg[];
  next[1] = normalizeDatetimeRangeBound(from, attribute.granularity);
  return next;
}

/**
 * Validates the `to` bound of a `filterFactory.dateTo` filter and normalizes it for the
 * attribute's level.
 *
 * @param processedArgs - The filter factory arguments, led by the date level attribute.
 * @param context - Processing context; its `pathPrefix` prefixes error messages.
 * @returns A copy of the arguments with the normalized bound.
 * @throws Error if the first argument is not a date level attribute or the bound is invalid.
 */
export function processDatetimeToFilter(
  processedArgs: ProcessedArg[],
  context: FunctionContext,
): ProcessedArg[] {
  const attribute = extractLevelAttribute(processedArgs, context);
  const to = processedArgs[1] as Date | string;

  validateDatetimeRange(attribute.granularity, undefined, to, context.pathPrefix);

  const next = [...processedArgs] as ProcessedArg[];
  next[1] = normalizeDatetimeRangeBound(to, attribute.granularity);
  return next;
}

/**
 * Validates the level, offset, count and optional anchor of a relative date filter
 * (`filterFactory.dateRelative`, `dateRelativeFrom`, `dateRelativeTo`).
 *
 * @param processedArgs - The filter factory arguments, led by the date level attribute.
 * @param context - Processing context; its `pathPrefix` prefixes error messages.
 * @returns The arguments unchanged.
 * @throws Error if the first argument is not a date level attribute or an argument is invalid.
 */
export function processDatetimeRelativeFilter(
  processedArgs: ProcessedArg[],
  context: FunctionContext,
): ProcessedArg[] {
  const attribute = extractLevelAttribute(processedArgs, context);
  const offset = processedArgs[1] as number;
  const count = processedArgs[2] as number;
  const anchor = processedArgs[3] as Date | string | undefined;

  validateDatetimeRelativeFilter(attribute.granularity, offset, count, anchor, context.pathPrefix);

  return processedArgs;
}

/**
 * Runs a date-level filter processor on a date-measure filter, whose args lead with the measure
 * and then follow the plain date filter's layout from the level on.
 *
 * Errors raised by the wrapped processor name the plain filter's arg positions, so they are
 * shifted by one to match the date-measure filter's args.
 *
 * @param processor - Processor of the matching plain date filter.
 * @returns Processor for the date-measure filter.
 */
function forDateMeasure(
  processor: (processedArgs: ProcessedArg[], context: FunctionContext) => ProcessedArg[],
): (processedArgs: ProcessedArg[], context: FunctionContext) => ProcessedArg[] {
  return (processedArgs, context) => {
    const [measure, ...levelArgs] = processedArgs;
    try {
      return [measure, ...processor(levelArgs, context)];
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      const prefix = context.pathPrefix.replace(/\.$/, '');
      const { message } = error;
      const head = message.startsWith(prefix) ? prefix : '';
      const tail = message
        .slice(head.length)
        .replace(/args\[(\d+)\]/g, (_, index: string) => `args[${Number(index) + 1}]`);
      throw new Error(head + tail);
    }
  };
}

/** Validates the members of `filterFactory.dateMeasureMembers` against its level. */
export const processDateMeasureMembersFilter = forDateMeasure(processDatetimeMembersFilter);

/** Validates the period of `filterFactory.dateMeasureRelativeFrom` / `dateMeasureRelativeTo`. */
export const processDateMeasureRelativeFilter = forDateMeasure(processDatetimeRelativeFilter);
