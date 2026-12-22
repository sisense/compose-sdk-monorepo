import { escapeSingleQuotes } from '@sisense/sdk-common';
import type { MetadataItemJaql } from '@sisense/sdk-data';
import {
  DimensionalBaseMeasure,
  DimensionalElement,
  JaqlElement,
  normalizeAttributeName,
} from '@sisense/sdk-data';
import type { DataSource, Filter, FilterRelations } from '@sisense/sdk-data';
import isEqual from 'lodash-es/isEqual';

import type { DynamicChartType } from '@/domains/visualizations/core/chart-options-processor/translations/types';
import type { ChartDataOptions } from '@/types';

import { CODE_TEMPLATES_INDENT } from '../common/constants';
import { isNonEmptyArray, quoteUnsafeKeys, toKebabCase } from '../common/utils';
import { getWidgetTypeDefaultDataOptions } from './default-options/data-options';
import { getWidgetTypeDefaultStyleOptions } from './default-options/style-options';

const NEW_LINE = '\n';
const VALUE_UNKNOWN = 'UNKNOWN';

/** JAQL of a members filter. */
export type MembersFilterJaql = {
  members: string[];
};

/** JAQL of a "from, not equal" filter. */
export type FromNotEqualFilterJaql = {
  fromNotEqual: number;
};

/** JAQL of a filter that `stringifyProps` can turn into code. */
export type FilterJaql = MembersFilterJaql | FromNotEqualFilterJaql;

const stringifyFormula = (jaql: MetadataItemJaql, indent: number): string => {
  let s = '';
  s += 'measureFactory.customFormula(\n';
  s += ' '.repeat(indent);
  s += `  '${escapeSingleQuotes(jaql.title)}',\n`;
  s += ' '.repeat(indent);
  s += `  '${jaql.formula}',\n`;
  s += ' '.repeat(indent);
  s += `  {\n`;

  const { context } = jaql;
  if (!context) {
    throw new Error(`Cannot stringify formula '${jaql.title}': it has no context`);
  }
  Object.entries(context).forEach(([key, value]) => {
    const attributeName = normalizeAttributeName(
      value.table || VALUE_UNKNOWN,
      value.column || VALUE_UNKNOWN,
      undefined,
      'DM',
    );
    s += ' '.repeat(indent);
    s += `    '${key.slice(1, -1)}': ${attributeName},\n`;
  });

  s += ' '.repeat(indent);
  s += `  }\n`;
  s += ' '.repeat(indent);
  s += `)`;
  return s;
};

const stringifyDimensionOrMeasure = (jaql: MetadataItemJaql): string => {
  const { level, table, column, agg, title } = jaql;
  let elementDef;

  // create dimension attribute
  if (table && column) {
    elementDef = normalizeAttributeName(table, column, level, 'DM');
  }

  // if agg exists, create measure on the attribute
  if (agg && table && column && title) {
    elementDef = `measureFactory.${DimensionalBaseMeasure.aggregationFromJAQL(
      agg,
    )}(${elementDef}, '${escapeSingleQuotes(title)}')`;
  }

  return elementDef || VALUE_UNKNOWN;
};

const stringifyJaqlElement = (jaqlElement: JaqlElement, indent: number): string => {
  const jaql = jaqlElement.jaql(false).jaql;

  if ('formula' in jaql) {
    return stringifyFormula(jaql, indent);
  } else {
    return stringifyDimensionOrMeasure(jaql);
  }
};

/**
 * Stringifies a props value as code.
 *
 * Strings become quoted strings, JAQL and dimensional elements become their factory code, and
 * arrays and objects are stringified recursively.
 *
 * @param props - The value to stringify.
 * @param indent - The indent of the value, in spaces.
 * @param wrapInQuotes - Whether to quote object keys.
 * @returns The code, or an empty string for a falsy value.
 */
export const stringifyProps = (
  props: object | string,
  indent = 0,
  wrapInQuotes = false,
): string => {
  if (!props) {
    return '';
  }

  if (typeof props === 'string') {
    return `'${escapeSingleQuotes(props)}'`;
  }

  if (props instanceof JaqlElement) {
    return stringifyJaqlElement(props, indent);
  }

  if (props instanceof DimensionalElement) {
    return props.composeCode || '';
  }

  let s = '';

  if (Array.isArray(props)) {
    s += `[${props.map((v) => stringifyProps(v, indent + 2))}${
      props.length ? NEW_LINE + ' '.repeat(indent + 2) : ''
    }]`;
  } else {
    s += `{${NEW_LINE}`;
    Object.entries(props).forEach(([key, value]) => {
      if (wrapInQuotes && typeof key === 'string') {
        key = `'${escapeSingleQuotes(key)}'`;
      }
      s += ' '.repeat(indent + 2);
      if (Array.isArray(value)) {
        s += `${key}: [${value.map((v) => stringifyProps(v, indent + 4, wrapInQuotes))}${
          value.length ? NEW_LINE + ' '.repeat(indent + 2) : ''
        }]`;
      } else if (typeof value === 'object' && value !== null) {
        const processedValue = Array.isArray(value) ? value : quoteUnsafeKeys(value);
        s += `${key}: ${stringifyProps(processedValue, indent + 2, wrapInQuotes)}`;
      } else if (['number', 'boolean', 'undefined'].includes(typeof value) || value === null) {
        s += `${key}: ${value}`;
      } else if (typeof value === 'string') {
        s += `${key}: '${escapeSingleQuotes(value)}'`;
      } else {
        s += `${key}: ${value}`;
      }
      s += `,${NEW_LINE}`;
    });
    s += ' '.repeat(indent);
    s += '}';
  }

  return s;
};

/**
 * Reads a key off any value, as `value?.[key]` does.
 *
 * @param value - The value to read from.
 * @param key - The key.
 * @returns The value at the key, or `undefined` for a nullish value.
 */
const readKey = (value: unknown, key: string): unknown =>
  value === null || value === undefined ? undefined : (value as Record<string, unknown>)[key];

/**
 * Removes, deeply, the values of an object that equal their defaults.
 *
 * @param obj - The value to strip.
 * @param defaults - The default values.
 * @returns The stripped value, or `undefined` when everything equals its default.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- callers rely on the untyped result; typing it needs a wider refactor
export function stripDefaultsDeep(obj: unknown, defaults: unknown): any {
  if (defaults === undefined) return obj;

  if (
    defaults &&
    typeof defaults === 'object' &&
    !Array.isArray(defaults) &&
    Object.keys(defaults).length === 0
  ) {
    return obj;
  }

  if (isEqual(obj, defaults)) return undefined;

  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(obj)) {
      const value = readKey(obj, key);
      const pruned = stripDefaultsDeep(value, readKey(defaults, key));

      const defaultHasKey = defaults && Object.prototype.hasOwnProperty.call(defaults, key);
      const defaultValue = defaultHasKey ? readKey(defaults, key) : undefined;

      const shouldKeep =
        pruned !== undefined ||
        !defaultHasKey ||
        (value === undefined && defaultValue !== undefined);

      if (shouldKeep) {
        result[key] = pruned;
      }
    }
    return Object.keys(result).length ? result : undefined;
  }

  return obj;
}

/**
 * Removes the style options that equal the defaults of a widget type.
 *
 * @param styleOptions - The style options.
 * @param chartType - The chart type, or `'pivot'` / `'pivot2'` for a pivot table.
 * @returns The style options that differ from the defaults, or `{}` when none do.
 */
export function removeDefaultStyleOptionsProps(
  styleOptions: object,
  chartType: DynamicChartType | 'pivot' | 'pivot2',
) {
  if (!styleOptions || Object.keys(styleOptions).length === 0) {
    return {};
  }

  const defaults = getWidgetTypeDefaultStyleOptions(chartType);

  if (isEqual(styleOptions, defaults)) {
    return {};
  }

  const stripped = stripDefaultsDeep(styleOptions, defaults);

  // Return {} if all properties matched defaults and were removed
  return stripped ?? {};
}

/**
 * Removes the data options that equal the defaults of a widget type.
 *
 * @param dataOptions - The data options.
 * @param chartType - The chart type, or `'pivot'` / `'pivot2'` for a pivot table.
 * @returns The data options that differ from the defaults. When all of them equal the defaults,
 *   the data options are returned unchanged.
 */
export function removeDefaultDataOptionsProps(
  dataOptions: object,
  chartType: DynamicChartType | 'pivot' | 'pivot2',
) {
  const defaults = getWidgetTypeDefaultDataOptions(chartType);

  if (isEqual(dataOptions, defaults)) {
    return dataOptions;
  }

  const stripped = stripDefaultsDeep(dataOptions, defaults);

  // Return {} if all properties matched defaults and were removed
  return stripped ?? {};
}

/**
 * Stringifies chart data options as code.
 *
 * @param dataOptions - The data options.
 * @returns The code.
 */
export function stringifyDataOptions(dataOptions: ChartDataOptions): string {
  return stringifyProps(dataOptions, CODE_TEMPLATES_INDENT);
}

/**
 * Stringifies a data source as the kebab-case name used in generated code.
 *
 * @param dataSource - The data source.
 * @param defaultDataSourceString - The name to use when there is no data source.
 * @returns The data source name.
 */
export function stringifyDataSource(
  dataSource: DataSource | undefined,
  defaultDataSourceString = 'data-source-placeholder',
): string {
  if (!dataSource) {
    return defaultDataSourceString;
  }

  const dataSourceString =
    typeof dataSource === 'object' && 'title' in dataSource ? dataSource.title : dataSource;

  return toKebabCase(dataSourceString);
}

/**
 * Builds the `@sisense/sdk-data` import line that generated code needs.
 *
 * @param filters - The filters; a non-empty array adds `filterFactory`.
 * @param importMeasureFactory - Whether to import `measureFactory`.
 * @returns The import line, or an empty string when nothing is imported.
 */
export function stringifyExtraImports(
  filters: Filter[] | FilterRelations,
  importMeasureFactory = true,
): string {
  const importNames = [];

  if (importMeasureFactory) {
    importNames.push('measureFactory');
  }

  if (isNonEmptyArray(filters as Filter[])) {
    importNames.push('filterFactory');
  }

  return importNames.length > 0
    ? `import { ${importNames.join(', ')} } from '@sisense/sdk-data';`
    : '';
}
