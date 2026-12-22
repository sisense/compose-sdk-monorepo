import { useEffect, useReducer } from 'react';

import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { useThemeContext } from '@/infra/contexts/theme-provider';
import { withTracking } from '@/infra/decorators/hook-decorators';
import { TranslatableError } from '@/infra/translation/translatable-error';
import type { DataState } from '@/shared/hooks/data-load-state-reducer';
import { dataLoadStateReducer } from '@/shared/hooks/data-load-state-reducer';
import type { HookEnableParam } from '@/shared/hooks/types';
import { useHasChanged } from '@/shared/hooks/use-has-changed';
import { useShouldLoad } from '@/shared/hooks/use-should-load';

import type { DashboardModel } from './dashboard-model';
import type { GetDashboardModelOptions } from './get-dashboard-model';
import { getDashboardModel } from './get-dashboard-model';

/**
 * Parameters for {@link useGetDashboardModel} hook.
 *
 * @public
 */
export interface GetDashboardModelParams extends GetDashboardModelOptions, HookEnableParam {
  /**
   * Dashboard identifier.
   */
  dashboardOid: string;
}

/**
 * States of a dashboard model load.
 *
 * @public
 */
export type DashboardModelState =
  | DashboardModelLoadingState
  | DashboardModelErrorState
  | DashboardModelSuccessState;

/**
 * State of a dashboard model loading.
 *
 * @public
 */
export type DashboardModelLoadingState = {
  /** Whether the dashboard model is loading. */
  isLoading: true;
  /** Whether the dashboard model load has failed. */
  isError: false;
  /** Whether the dashboard model load has succeeded. */
  isSuccess: false;
  /** The error if any occurred. */
  error: undefined;
  /** The result dashboard model if the load has succeeded. */
  dashboard: DashboardModel | undefined;
  /** The status of the dashboard model load. */
  status: 'loading';
};

/**
 * State of a dashboard model load that has failed.
 *
 * @public
 */
export type DashboardModelErrorState = {
  /** Whether the dashboard model is loading. */
  isLoading: false;
  /** Whether the dashboard model load has failed. */
  isError: true;
  /** Whether the dashboard model load has succeeded. */
  isSuccess: false;
  /** The error if any occurred. */
  error: Error;
  /** The result dashboard model if the load has succeeded. */
  dashboard: undefined;
  /** The status of the dashboard model load. */
  status: 'error';
};

/**
 * State of a dashboard model load that has succeeded.
 *
 * @public
 */
export type DashboardModelSuccessState = {
  /** Whether the dashboard model is loading. */
  isLoading: false;
  /** Whether the dashboard model load has failed. */
  isError: false;
  /** Whether the dashboard model load has succeeded. */
  isSuccess: true;
  /** The error if any occurred. */
  error: undefined;
  /** The result dashboard model if the load has succeeded. */
  dashboard: DashboardModel;
  /** The status of the dashboard model load. */
  status: 'success';
};

/**
 * React hook that retrieves an existing dashboard model from the Sisense instance.
 *
 * **Note:** Dashboard and Widget extensions based on JS scripts and add-ons in Fusion – for example, Blox and Jump To Dashboard – are not supported.
 *
 * @example
 * An example of retrieving an existing dashboard model from the Sisense instance and render its widgets with component `WidgetById`:
 * ```tsx
 * const { dashboard, isLoading, isError } = useGetDashboardModel({
 *   dashboardOid: '6448665edac1920034bce7a8',
 *   includeWidgets: true,
 * });
 * if (isLoading) {
 *   return <div>Loading...</div>;
 * }
 * if (isError) {
 *   return <div>Error</div>;
 * }
 * if (dashboard) {
 *   return (
 *     <div>
 *       {`Dashboard Title - ${dashboard.title}`}
 *       {dashboard.widgets?.map((widget) => (
 *         <WidgetById key={widget.oid} widgetOid={widget.oid} dashboardOid={dashboard.oid} />
 *       ))}
 *     </div>
 *   );
 * }
 * return null;
 * ```
 * @returns Dashboard load state that contains the status of the execution, the result dashboard model, or the error if any.
 * @group Fusion Assets
 * @fusionEmbed
 * @public
 */
export const useGetDashboardModel = withTracking('useGetDashboardModel')(
  useGetDashboardModelInternal,
);

/**
 * {@link useGetDashboardModel} without tracking to be used inside other hooks or components in Compose SDK.
 *
 * @param params - Parameters of the dashboard to be retrieved.
 * @returns Dashboard load state that contains the status of the execution, the result dashboard
 *   model, or the error if any.
 */
export function useGetDashboardModelInternal(params: GetDashboardModelParams): DashboardModelState {
  const isParamsChanged = useHasChanged(params, ['dashboardOid', 'sharedMode', 'adminAccess']);
  const shouldLoad = useShouldLoad(params, isParamsChanged);
  const [dataState, dispatch] = useReducer(dataLoadStateReducer<DashboardModel>, {
    isLoading: true,
    isError: false,
    isSuccess: false,
    status: 'loading',
    error: undefined,
    data: undefined,
  });
  const { isInitialized, app } = useSisenseContext();
  const { themeSettings } = useThemeContext();

  useEffect(() => {
    if (!isInitialized) {
      dispatch({
        type: 'error',
        error: new TranslatableError('errors.noSisenseContext'),
      });
    }
    if (shouldLoad(app)) {
      dispatch({ type: 'loading' });

      const {
        dashboardOid,
        includeWidgets,
        includeFilters,
        sharedMode,
        useLegacyApiVersion,
        adminAccess,
      } = params;
      void getDashboardModel(
        app.httpClient,
        dashboardOid,
        {
          includeWidgets,
          includeFilters,
          sharedMode,
          useLegacyApiVersion,
          adminAccess,
        },
        themeSettings,
        app.settings,
      )
        .then((data) => {
          dispatch({ type: 'success', data });
        })
        .catch((error: Error) => {
          dispatch({ type: 'error', error });
        });
    }
  }, [app, isInitialized, params, shouldLoad, themeSettings]);

  // Return the loading state on the first render, before the loading action is
  // dispatched in useEffect().
  if (dataState.data && isParamsChanged) {
    return translateToDashboardResponse(dataLoadStateReducer(dataState, { type: 'loading' }));
  }

  return translateToDashboardResponse(dataState);
}

/**
 * Translates the data state to the dashboard model state.
 *
 * @param dataState - The data state to be translated.
 * @returns The dashboard model state, with the loaded data under `dashboard`.
 * @internal
 */
export function translateToDashboardResponse(dataState: DataState<DashboardModel>) {
  const { data, ...rest } = dataState;

  return {
    ...rest,
    dashboard: data,
  } as DashboardModelState;
}
