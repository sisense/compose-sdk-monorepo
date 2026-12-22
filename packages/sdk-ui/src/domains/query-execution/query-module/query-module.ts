import type { Module } from '@/infra/modules/types';

import type { ExecuteQuery } from '../components/execute-query';
import type { useExecuteCsvQuery } from '../hooks/use-execute-csv-query';
import type { useExecutePivotQuery } from '../hooks/use-execute-pivot-query';
import type { useExecuteQuery } from '../hooks/use-execute-query';
import type { useQueryCache } from '../hooks/use-query-cache';

/**
 * Name of the `query` module.
 *
 * @alpha
 */
export const QUERY_MODULE_NAME = 'query';

/**
 * The `query` module.
 *
 * Contains all query-sending functionality: {@link useExecuteQuery}, {@link useExecuteCsvQuery},
 * {@link useExecutePivotQuery}, {@link useQueryCache} and the {@link ExecuteQuery} component.
 * Declares no module API and no dependencies on other modules. Register it on
 * `SisenseContextProvider`'s `modules` prop when composing an app from module sub-bundles.
 *
 * @example
 * ```ts
 * <SisenseContextProvider modules={[QueryModule]} ... />
 * ```
 * @alpha
 */
export const QueryModule: Module = {
  name: QUERY_MODULE_NAME,
  version: __PACKAGE_VERSION__,
};
