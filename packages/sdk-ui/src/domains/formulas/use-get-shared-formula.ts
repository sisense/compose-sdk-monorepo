import { useEffect, useReducer } from 'react';

import type {
  CalculatedMeasure,
  DataSource,
  DimensionalCalculatedMeasure,
} from '@sisense/sdk-data';

import { useSisenseContext } from '../../infra/contexts/sisense-context/sisense-context';
import { withTracking } from '../../infra/decorators/hook-decorators';
import { TranslatableError } from '../../infra/translation/translatable-error';
import type { DataState } from '../../shared/hooks/data-load-state-reducer';
import { dataLoadStateReducer } from '../../shared/hooks/data-load-state-reducer';
import type { HookEnableParam } from '../../shared/hooks/types';
import { useHasChanged } from '../../shared/hooks/use-has-changed';
import { useShouldLoad } from '../../shared/hooks/use-should-load';
import { fetchFormula, fetchFormulaByOid } from './fetch-formula';

/**
 * Params of the {@link useGetSharedFormula} hook.
 *
 * Can consist either of an oid or a name/dataSource pair.
 *
 * @public
 */
export interface UseGetSharedFormulaParams extends HookEnableParam {
  /**
   * Formula identifier.
   */
  oid?: string;
  /**
   * Formula name.
   */
  name?: string;
  /**
   * Data source - e.g. `Sample ECommerce`.
   */
  dataSource?: DataSource;
}

/**
 * Parameters for {@link useGetSharedFormula} hook.
 *
 * @public
 */
export interface GetSharedFormulaParams extends UseGetSharedFormulaParams, HookEnableParam {
  /**
   * Dashboard identifier.
   */
  dashboardOid: string;
}

/**
 * States of a shared formula load.
 *
 * @public
 */
export type SharedFormulaState =
  | SharedFormulaLoadingState
  | SharedFormulaErrorState
  | SharedFormulaSuccessState;

/**
 * State of a shared formula loading.
 *
 * @public
 */
export type SharedFormulaLoadingState = {
  /** Whether the shared formula is loading. */
  isLoading: true;
  /** Whether the shared formula load has failed. */
  isError: false;
  /** Whether the shared formula load has succeeded. */
  isSuccess: false;
  /** The error if any occurred. */
  error: undefined;
  /** The result shared formula if the load has succeeded. */
  formula: CalculatedMeasure | null;
  /** The status of the shared formula load. */
  status: 'loading';
};

/**
 * State of a shared formula load that has failed.
 *
 * @public
 */
export type SharedFormulaErrorState = {
  /** Whether the shared formula is loading. */
  isLoading: false;
  /** Whether the shared formula load has failed. */
  isError: true;
  /** Whether the shared formula load has succeeded. */
  isSuccess: false;
  /** The error if any occurred. */
  error: Error;
  /** The result shared formula if the load has succeeded. */
  formula: undefined;
  /** The status of the shared formula load. */
  status: 'error';
};

/**
 * State of a shared formula load that has succeeded.
 *
 * @public
 */
export type SharedFormulaSuccessState = {
  /** Whether the shared formula is loading. */
  isLoading: false;
  /** Whether the shared formula load has failed. */
  isError: false;
  /** Whether the shared formula load has succeeded. */
  isSuccess: true;
  /** The error if any occurred. */
  error: undefined;
  /** The result shared formula if the load has succeeded. */
  formula: CalculatedMeasure | null;
  /** The status of the shared formula load. */
  status: 'success';
};

/**
 * Fetch a [shared formula](https://docs.sisense.com/main/SisenseLinux/shared-formulas.htm) from a Fusion instance.
 *
 * The formula can be identified either by `oid` or by name and data source pair.
 *
 * When the retrieval is successful but the shared formula is not found, the resulting `formula` is `null`. When the retrieval is not successful the resulting `formula` is `undefined`.
 *
 * @example
 * An example of retrieving a shared formula by oid:
 * ```tsx
 * const { formula, isLoading, isError } = useGetSharedFormula({ oid: 'd61c337b-fabc-4e9e-b4cc-a30116857153' })
 * ```
 * @example
 * An example of retrieving a shared formula by name and data source:
 * ```tsx
 * const { formula, isLoading, isError } = useGetSharedFormula({ name: 'My Shared Formula', dataSource: DM.DataSource })
 * ```
 * @returns Formula load state that contains the status of the execution, the result formula, or the error if any.
 * @group Fusion Assets
 * @fusionEmbed
 * @public
 */
export const useGetSharedFormula = withTracking('useGetSharedFormula')(useGetSharedFormulaInternal);

/**
 * {@link useGetSharedFormula} without tracking to be used inside other hooks or components in Compose SDK.
 *
 * @param params - {@link UseGetSharedFormulaParams}.
 * @returns Formula load state that contains the status of the execution, the result formula, or the
 *   error if any.
 * @internal
 */
export function useGetSharedFormulaInternal(params: UseGetSharedFormulaParams) {
  const { name, dataSource, oid } = params;

  if (!(oid || (name && dataSource)))
    throw new TranslatableError('errors.sharedFormula.identifierExpected', {
      name: name ?? '',
      dataSource: dataSource?.toString() ?? '',
      oid: oid ?? '',
    });

  const isParamsChanged = useHasChanged(params, ['oid', 'name', 'dataSource']);
  const shouldLoad = useShouldLoad(params, isParamsChanged);
  const [dataState, dispatch] = useReducer(dataLoadStateReducer<CalculatedMeasure | null>, {
    isLoading: true,
    isError: false,
    isSuccess: false,
    status: 'loading',
    error: undefined,
    data: undefined,
  });
  const { isInitialized, app } = useSisenseContext();

  useEffect(() => {
    if (!isInitialized) {
      dispatch({
        type: 'error',
        error: new TranslatableError('errors.noSisenseContext'),
      });
    }
    if (shouldLoad(app)) {
      dispatch({ type: 'loading' });

      let fetchPromise: Promise<DimensionalCalculatedMeasure | null> = Promise.resolve(null);
      if (oid) {
        fetchPromise = fetchFormulaByOid(oid, app);
      } else if (name && dataSource) {
        fetchPromise = fetchFormula(name, dataSource, app);
      }
      fetchPromise
        .then((data) => {
          dispatch({ type: 'success', data });
        })
        .catch((error: Error) => {
          dispatch({ type: 'error', error });
        });
    }
  }, [app, isInitialized, name, dataSource, oid, shouldLoad]);

  // Return the loading state on the first render, before the loading action is
  // dispatched in useEffect().
  if (dataState.data && isParamsChanged) {
    return translateToFormulaResponse(dataLoadStateReducer(dataState, { type: 'loading' }));
  }

  return translateToFormulaResponse(dataState);
}

function translateToFormulaResponse(dataState: DataState<CalculatedMeasure | null>) {
  const { data, ...rest } = dataState;

  return {
    ...rest,
    formula: data,
  } as SharedFormulaState;
}
