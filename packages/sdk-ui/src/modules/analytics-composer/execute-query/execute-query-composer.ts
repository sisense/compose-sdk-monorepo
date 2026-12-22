import type { ExecutePivotQueryCodeParams, ExecuteQueryCodeParams } from '../types.js';
import {
  toExecutePivotQueryCode as importedToExecutePivotQueryCode,
  toExecuteQueryCode as importedToExecuteQueryCode,
} from './to-execute-query-code.js';

/**
 * Converts query params to CSDK code.
 *
 * @param executeQueryCodeParams - The query params and the UI framework.
 * @returns CSDK code string.
 */
export const toExecuteQueryCode = (executeQueryCodeParams: ExecuteQueryCodeParams): string => {
  return importedToExecuteQueryCode(executeQueryCodeParams);
};

/**
 * Converts pivot query params to CSDK code.
 *
 * @param executePivotQueryCodeParams - The pivot query params.
 * @returns CSDK code string.
 */
export const toExecutePivotQueryCode = (
  executePivotQueryCodeParams: ExecutePivotQueryCodeParams,
): string => {
  return importedToExecutePivotQueryCode(executePivotQueryCodeParams);
};
