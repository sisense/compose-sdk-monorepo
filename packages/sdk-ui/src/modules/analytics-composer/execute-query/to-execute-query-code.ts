import type {
  ExecutePivotQueryParams,
  ExecuteQueryParams,
} from '@/domains/query-execution/index.js';

import { generateCode } from '../code/generate-code.js';
import { stringifyFilters } from '../code/stringify-filters.js';
import { stringifyDataSource, stringifyExtraImports } from '../code/stringify-props';
import { stringifyProps } from '../code/stringify-props.js';
import { checkIfMeasuresExist } from '../common/utils.js';
import type {
  CodeTemplateKey,
  ExecutePivotQueryCodeParams,
  ExecutePivotQueryCodeProps,
  ExecuteQueryCodeParams,
  ExecuteQueryCodeProps,
  UiFramework,
} from '../types.js';

const executeQueryTemplateKey: CodeTemplateKey = 'executeQueryTmpl';
const executePivotQueryTemplateKey: CodeTemplateKey = 'executePivotQueryTmpl';

const getExecuteQueryCode = (
  queryParams: ExecuteQueryParams,
  uiFramework: UiFramework,
  templateKey: CodeTemplateKey,
): string => {
  const hasMeasures = checkIfMeasuresExist(queryParams);
  const codeProps: ExecuteQueryCodeProps = {
    dataSourceString: stringifyDataSource(queryParams.dataSource),
    dimensionsString: stringifyProps(queryParams.dimensions || []),
    measuresString: stringifyProps(queryParams.measures || []),
    filtersString: stringifyFilters(queryParams.filters),
    highlightsString: stringifyProps(queryParams.highlights || []),
    extraImportsString: stringifyExtraImports(queryParams.filters || [], hasMeasures),
  };
  return generateCode(templateKey, codeProps, uiFramework);
};

const getExecutePivotQueryCode = (
  pivotQueryParams: ExecutePivotQueryParams,
  uiFramework: UiFramework,
  templateKey: CodeTemplateKey,
): string => {
  const hasMeasures = checkIfMeasuresExist(pivotQueryParams);
  const pivotQueryProps: ExecutePivotQueryCodeProps = {
    dataSourceString: stringifyDataSource(pivotQueryParams.dataSource),
    rowsString: stringifyProps(pivotQueryParams.rows || []),
    valuesString: stringifyProps(pivotQueryParams.values || []),
    filtersString: stringifyFilters(pivotQueryParams.filters),
    extraImportsString: stringifyExtraImports(pivotQueryParams.filters || [], hasMeasures),
  };
  return generateCode(templateKey, pivotQueryProps, uiFramework);
};

/**
 * Generates the code that executes a query.
 *
 * @param params - The query params and the UI framework.
 * @returns The generated code.
 */
export const toExecuteQueryCode = (params: ExecuteQueryCodeParams): string => {
  const { queryParams, uiFramework = 'react' } = params;
  const templateKey = executeQueryTemplateKey;
  return getExecuteQueryCode(queryParams, uiFramework, templateKey);
};

/**
 * Generates the code that executes a pivot query.
 *
 * @param params - The pivot query params and the UI framework.
 * @returns The generated code.
 */
export const toExecutePivotQueryCode = (params: ExecutePivotQueryCodeParams): string => {
  const { pivotQueryParams, uiFramework = 'react' } = params;
  const templateKey = executePivotQueryTemplateKey;
  return getExecutePivotQueryCode(pivotQueryParams, uiFramework, templateKey);
};
