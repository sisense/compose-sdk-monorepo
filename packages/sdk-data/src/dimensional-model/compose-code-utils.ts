import type { DimensionalElement } from './base.js';

/**
 * Escapes a value for a single-quoted compose-code string: backslashes first, so a trailing
 * backslash cannot escape the closing quote, then quotes.
 *
 * @param value - The raw string.
 * @returns The escaped string contents.
 */
function escapeStringLiteral(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

/**
 * Stringifies the argument, with an option to exclude specific properties from objects without a 'composeCode'.
 * Keys with spaces in objects will be enclosed in single quotes.
 *
 * @param arg - The argument to stringify.
 * @param excludeProps - Optional array of property names to exclude when stringifying objects (that don't have 'composeCode').
 * @returns The stringified representation of the argument.
 */
export function stringifyHelper(arg: unknown, excludeProps: string[] = []): string {
  try {
    if (arg === null || arg === undefined) {
      return String(arg);
    }

    if (typeof arg === 'string') {
      return `'${escapeStringLiteral(arg)}'`;
    }

    if (typeof arg === 'number' || typeof arg === 'boolean') {
      return String(arg);
    }

    if (arg instanceof Date) {
      return `new Date('${arg.toISOString()}')`;
    }

    if (Array.isArray(arg)) {
      return `[${arg.map((item) => stringifyHelper(item, excludeProps)).join(', ')}]`;
    }

    if (typeof arg === 'object' && arg !== null) {
      if ('composeCode' in arg) {
        return arg.composeCode as string;
      }

      const entries = Object.entries(arg)
        .filter(([key]) => !excludeProps.includes(key))
        .map(([key, value]) => {
          const formattedKey = /[^a-zA-Z0-9_$]/.test(key) ? `'${escapeStringLiteral(key)}'` : key;
          return `${formattedKey}: ${stringifyHelper(value, excludeProps)}`;
        });
      return `{ ${entries.join(', ')} }`;
    }
    // Fallback for anything else
    return JSON.stringify(arg);
  } catch (e) {
    console.error(e, JSON.stringify(arg, null, 2));
    return JSON.stringify(arg);
  }
}

function trimTrailingUndefined<T extends (...args: never[]) => unknown>(
  args: Parameters<T>,
): Parameters<T> {
  let i = args.length;
  while (i > 0 && args[i - 1] === undefined) {
    i--;
  }
  return args.slice(0, i) as Parameters<T>;
}

/**
 * Generic high order function to construct compose code for factory functions.
 *
 * @param factoryName - Name of the factory (e.g. 'filterFactory', 'measureFactory').
 * @param funcName - Name of the factory function. Needed if the function name is minified.
 * @param excludeProps - Object properties left out of the compose code.
 * @returns A wrapper that takes a factory function and returns a function that calls it and sets
 * the `composeCode` property on each result.
 */
function withComposeCode(
  factoryName: string,
  funcName?: string,
  excludeProps: string[] = ['guid'],
): <T extends (...args: never[]) => unknown>(func: T) => T {
  return function <T extends (...args: never[]) => unknown>(func: T): T {
    return function (...args: Parameters<T>): ReturnType<T> {
      const trimmedArgs = trimTrailingUndefined(args);
      const length = trimmedArgs.length;
      const argValues = trimmedArgs
        .map((arg) => stringifyHelper(arg, excludeProps))
        // Remove trivial arg values from the end of the array
        .filter(
          (str, index) =>
            !(['', '{  }', '{}', 'undefined', 'null'].includes(str) && index === length - 1),
        )
        .join(', ');
      const signature = `${factoryName}.${funcName ?? func.name}(${argValues})`;
      // Call the original function and get the result
      const result = func(...args) as ReturnType<T>;
      (result as DimensionalElement).composeCode = signature; // Type assertion needed here
      return result;
    } as T;
  };
}

/**
 * High order function to construct compose code for filter factory functions.
 *
 * @param func - Filter factory function.
 * @param funcName - Name of the filter factory function. Needed if the function name is minified.
 * @returns Filter factory function with composeCode property added to the filter.
 */
export function withComposeCodeForFilter<T extends (...args: never[]) => unknown>(
  func: T,
  funcName?: string,
): T {
  // the filter tile expand state is UI state, not part of the filter definition
  return withComposeCode('filterFactory', funcName, ['guid', 'collapsed'])(func);
}
/**
 * High order function to construct compose code for filter relations factory functions
 * (`filterFactory.logic`).
 *
 * @param func - Filter relations factory function.
 * @param funcName - Name of the filter relations factory function. Needed if the function name is minified.
 * @returns Filter relations factory function that sets the composeCode property on the returned
 * filter relations.
 */
export function withComposeCodeForFilterRelations<T extends (...args: never[]) => unknown>(
  func: T,
  funcName?: string,
): T {
  return withComposeCode('filterFactory.logic', funcName)(func);
}

/**
 * High order function to construct compose code for analytics factory functions.
 *
 * @param func - Analytics factory function.
 * @param funcName - Name of the analytics factory function. Needed if the function name is minified.
 * @returns Analytics factory function with composeCode property added to the analytics.
 */
export function withComposeCodeForAnalytics<T extends (...args: never[]) => unknown>(
  func: T,
  funcName?: string,
): T {
  return withComposeCode('analyticsFactory', funcName)(func);
}

/**
 * High order function to construct compose code for measure factory functions.
 *
 * @param func - Measure factory function.
 * @param funcName - Name of the measure factory function. Needed if the function name is minified.
 * @returns Measure factory function with composeCode property added to the measure.
 */
export function withComposeCodeForMeasure<T extends (...args: never[]) => unknown>(
  func: T,
  funcName?: string,
): T {
  return withComposeCode('measureFactory', funcName)(func);
}

/**
 * High order function to construct compose code for attribute factory functions.
 *
 * @param func - Attribute factory function.
 * @param funcName - Name of the attribute factory function. Needed if the function name is minified.
 * @returns Attribute factory function with composeCode property added to the attribute.
 */
export function withComposeCodeForAttribute<T extends (...args: never[]) => unknown>(
  func: T,
  funcName?: string,
): T {
  return withComposeCode('attributeFactory', funcName)(func);
}
