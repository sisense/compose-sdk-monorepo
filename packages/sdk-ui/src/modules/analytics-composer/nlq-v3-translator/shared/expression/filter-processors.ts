/**
 * Custom processors for filter functions that require cross-argument validation or normalization.
 *
 * These processors validate that attribute types are compatible with the expected value types, or
 * adjust arguments.
 */
import type { Attribute, Filter } from '@sisense/sdk-data';
import { isMembersFilter } from '@sisense/sdk-data';

import type { FunctionContext, ProcessedArg } from '../../types.js';
import {
  getAttributeTypeDisplayString,
  isNumericAttribute,
  isTextAttribute,
  isTextOrNumericAttribute,
} from '../utils/attribute-helpers.js';

/**
 * Safely extracts the first argument as an Attribute from processed args.
 *
 * @param processedArgs - Array of processed arguments.
 * @param context - Processing context for error messages.
 * @returns The first argument as an Attribute.
 * @throws Error if the first argument is not an Attribute.
 */
function extractAttribute(processedArgs: ProcessedArg[], context: FunctionContext): Attribute {
  const attribute = processedArgs[0];

  if (!attribute || typeof attribute !== 'object' || !('type' in attribute)) {
    throw new Error(`${context.pathPrefix}args[0]: Expected attribute as first argument`);
  }

  return attribute as Attribute;
}

/**
 * Processes filters that accept string | number values
 * Used by: equals, doesntEqual.
 *
 * @param processedArgs - [attribute, value, config?].
 * @param context - Processing context with error prefix and other metadata.
 * @returns Same `processedArgs` reference when validation succeeds.
 * @throws Error with descriptive message if validation fails.
 */
export function processStringOrNumericFilter(
  processedArgs: ProcessedArg[],
  context: FunctionContext,
): ProcessedArg[] {
  const attribute = extractAttribute(processedArgs, context);

  if (!isTextOrNumericAttribute(attribute)) {
    throw new Error(
      `${
        context.pathPrefix
      }args[0]: Attribute must be string or numeric type, got ${getAttributeTypeDisplayString(
        attribute,
      )} attribute`,
    );
  }

  return processedArgs;
}

/**
 * Processes filters that only accept numeric values
 * Used by: greaterThan, lessThan, between, etc.
 *
 * @param processedArgs - [attribute, value, config?].
 * @param context - Processing context with error prefix and other metadata.
 * @returns Same `processedArgs` reference when validation succeeds.
 * @throws Error with descriptive message if validation fails.
 */
export function processNumericFilter(
  processedArgs: ProcessedArg[],
  context: FunctionContext,
): ProcessedArg[] {
  const attribute = extractAttribute(processedArgs, context);

  if (!isNumericAttribute(attribute)) {
    throw new Error(
      `${
        context.pathPrefix
      }args[0]: Attribute must be numeric type, got ${getAttributeTypeDisplayString(
        attribute,
      )} attribute`,
    );
  }

  return processedArgs;
}

/**
 * Processes filters that only accept string values
 * Used by: contains, startsWith, endsWith, like, etc.
 *
 * @param processedArgs - [attribute, value, config?].
 * @param context - Processing context with error prefix and other metadata.
 * @returns Same `processedArgs` reference when validation succeeds.
 * @throws Error with descriptive message if validation fails.
 */
export function processStringFilter(
  processedArgs: ProcessedArg[],
  context: FunctionContext,
): ProcessedArg[] {
  const attribute = extractAttribute(processedArgs, context);

  if (!isTextAttribute(attribute)) {
    throw new Error(
      `${
        context.pathPrefix
      }args[0]: Attribute must be string type, got ${getAttributeTypeDisplayString(
        attribute,
      )} attribute`,
    );
  }

  return processedArgs;
}

/**
 * Safely extracts the first argument as a Filter from processed args.
 *
 * @param processedArgs - Array of processed arguments.
 * @param context - Processing context for error messages.
 * @returns The first argument as a Filter.
 * @throws Error if the first argument is not a Filter.
 */
function extractFilter(processedArgs: ProcessedArg[], context: FunctionContext): Filter {
  const filter = processedArgs[0];

  if (!filter || typeof filter !== 'object' || !('attribute' in filter)) {
    throw new Error(`${context.pathPrefix}args[0]: Expected filter as first argument`);
  }

  return filter as Filter;
}

/**
 * Processes exclude filter to validate that it only accepts members filters
 * Used by: exclude.
 *
 * @param processedArgs - [filter, inputFilter?, config?].
 * @param context - Processing context with error prefix and other metadata.
 * @returns Same `processedArgs` reference when validation succeeds.
 * @throws Error with descriptive message if validation fails.
 */
export function processExcludeFilter(
  processedArgs: ProcessedArg[],
  context: FunctionContext,
): ProcessedArg[] {
  const filter = extractFilter(processedArgs, context);

  if (!isMembersFilter(filter)) {
    throw new Error(
      `${context.pathPrefix}args[0]: exclude filter only accepts members filter, got ${
        filter.__serializable || 'unknown'
      } filter`,
    );
  }

  return processedArgs;
}
