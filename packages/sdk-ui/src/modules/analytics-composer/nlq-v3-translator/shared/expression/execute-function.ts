import type { Attribute, Filter, FilterRelations, Measure } from '@sisense/sdk-data';
import { attributeFactory, filterFactory, measureFactory } from '@sisense/sdk-data';

import {
  isAttributeElement,
  isFilterElement,
  isFilterRelationsElement,
  isMeasureElement,
} from '../../types.js';
import type { FactoryFunction, ProcessedArg, QueryElement } from '../../types.js';

/**
 * Safe factory function lookup helper.
 *
 * @param factory - The factory object (or `filterFactory.logic`) to look the function up on.
 * @param functionName - Name of the function on the factory, without the factory prefix.
 * @returns The factory function.
 * @throws Error if the factory has no function with that name.
 */
function getFactoryFunction(
  factory:
    | typeof measureFactory
    | typeof filterFactory
    | typeof filterFactory.logic
    | typeof attributeFactory,
  functionName: string,
): FactoryFunction {
  // Use Reflect.get for clean dynamic property access
  const fn = Reflect.get(factory, functionName);

  if (typeof fn !== 'function') {
    throw new Error(`Function '${functionName}' not found or is not a function`);
  }

  return fn as FactoryFunction;
}

/**
 * Execute measureFactory functions directly.
 *
 * @param functionPath - Full factory path, for example `measureFactory.sum`.
 * @param args - Processed arguments to apply to the factory function.
 * @returns The measure the factory produced.
 * @throws Error if the function is unknown or does not return a measure.
 */
function executeMeasureFactoryFunction(functionPath: string, args: ProcessedArg[]): Measure {
  const functionName = functionPath.replace('measureFactory.', '');
  const factoryFunction = getFactoryFunction(measureFactory, functionName);
  const result = factoryFunction(...args);

  if (!isMeasureElement(result)) {
    throw new Error(`Function '${functionPath}' did not return a valid Measure`);
  }

  return result;
}

/**
 * Execute filterFactory.logic functions (and, or).
 *
 * @param functionPath - Full factory path, for example `filterFactory.logic.and`.
 * @param args - Processed arguments to apply to the logic function.
 * @returns The filter relations the function produced.
 * @throws Error if the function is unknown or does not return filter relations.
 */
function executeFilterLogicFunction(functionPath: string, args: ProcessedArg[]): FilterRelations {
  const logicFunction = functionPath.replace('filterFactory.logic.', '');
  const logicFactoryFunction = getFactoryFunction(filterFactory.logic, logicFunction);
  const result = logicFactoryFunction(...args);

  if (!isFilterRelationsElement(result)) {
    throw new Error(`Function '${functionPath}' did not return a valid FilterRelations`);
  }

  return result;
}

/**
 * Execute filterFactory functions directly, including nested logic functions.
 *
 * @param functionPath - Full factory path, for example `filterFactory.members`.
 * @param args - Processed arguments to apply to the factory function.
 * @returns The filter or filter relations the factory produced.
 * @throws Error if the function is unknown or returns neither a filter nor filter relations.
 */
function executeFilterFactoryFunction(
  functionPath: string,
  args: ProcessedArg[],
): Filter | FilterRelations {
  if (functionPath.startsWith('filterFactory.logic.')) {
    return executeFilterLogicFunction(functionPath, args);
  }

  const functionName = functionPath.replace('filterFactory.', '');
  const factoryFunction = getFactoryFunction(filterFactory, functionName);

  const result = factoryFunction(...args);

  if (!isFilterElement(result) && !isFilterRelationsElement(result)) {
    throw new Error(`Function '${functionPath}' did not return a valid Filter or FilterRelations`);
  }

  return result;
}

/**
 * Executes an `attributeFactory` function, used for calculated dimensions.
 *
 * @param functionPath - Full factory path, for example `attributeFactory.customFormula`.
 * @param args - Processed arguments to apply to the factory function.
 * @returns The attribute the factory produced.
 * @throws When the function is unknown or does not return an attribute.
 */
function executeAttributeFactoryFunction(functionPath: string, args: ProcessedArg[]): Attribute {
  const functionName = functionPath.replace('attributeFactory.', '');
  const factoryFunction = getFactoryFunction(attributeFactory, functionName);

  const result = factoryFunction(...args);

  if (!isAttributeElement(result)) {
    throw new Error(`Function '${functionPath}' did not return a valid Attribute`);
  }

  return result;
}

/**
 * Executes a factory function with validated arguments using direct factory access.
 *
 * @param functionPath - Full factory path; its first segment selects `measureFactory`,
 *   `filterFactory` or `attributeFactory`.
 * @param args - Processed (already validated) arguments to apply to the factory function.
 * @returns The query element the factory produced.
 * @throws Error if the factory is unsupported, or the function is unknown or returns an element
 *   of the wrong kind.
 */
export function executeFunction(functionPath: string, args: ProcessedArg[]): QueryElement {
  const parts = functionPath.split('.');
  const factoryName = parts[0];

  if (factoryName === 'measureFactory') {
    return executeMeasureFactoryFunction(functionPath, args);
  } else if (factoryName === 'filterFactory') {
    return executeFilterFactoryFunction(functionPath, args);
  } else if (factoryName === 'attributeFactory') {
    return executeAttributeFactoryFunction(functionPath, args);
  }

  throw new Error(
    `Unsupported factory: '${factoryName}'. Supported factories: measureFactory, filterFactory, attributeFactory`,
  );
}
