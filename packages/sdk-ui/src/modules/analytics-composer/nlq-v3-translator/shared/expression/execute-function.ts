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
