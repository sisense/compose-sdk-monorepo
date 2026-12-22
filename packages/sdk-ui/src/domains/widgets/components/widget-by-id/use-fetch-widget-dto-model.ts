import { useEffect, useState } from 'react';

import { withWidgetSharedFormulas } from '@/domains/dashboarding/dashboard-model/translate-dashboard-utils.js';
import { TranslatableError } from '@/infra/translation/translatable-error';

import type { RestApi } from '../../../../infra/api/rest-api.js';
import { useRestApi } from '../../../../infra/api/rest-api.js';
import type { DashboardDto } from '../../../../infra/api/types/dashboard-dto.js';
import type { WidgetDto } from './types.js';

type FetchWidgetDtoModelOptions = {
  widgetOid: string;
  dashboardOid: string;
  includeDashboard?: boolean;
  api: RestApi;
};

/**
 * Fetches a Widget DTO model and, optionally, a Dashboard DTO model. Shared formulas the widget
 * references by `formulaRef` are resolved, as the dashboard loaders do.
 *
 * @param options - The options for fetching the DTO models: the OID of the widget (`widgetOid`)
 *   and of the dashboard it belongs to (`dashboardOid`), whether to also fetch that dashboard
 *   (`includeDashboard`, off by default), and the RestApi instance to fetch with (`api`).
 * @returns A promise that resolves to an object containing the Widget DTO and optionally the Dashboard DTO.
 */
export const fetchWidgetDtoModel = async (options: FetchWidgetDtoModelOptions) => {
  const { widgetOid, dashboardOid, includeDashboard, api } = options;
  const [widget, dashboard] = await Promise.all([
    api
      .getWidget(widgetOid, dashboardOid)
      .then((fetched) => (fetched ? withWidgetSharedFormulas(fetched, api) : fetched)),
    includeDashboard ? api.getDashboard(dashboardOid) : undefined,
  ]);
  return { widget, dashboard };
};

type UseFetchWidgetDtoModelOptions = Omit<FetchWidgetDtoModelOptions, 'api'>;

/**
 * Custom hook for fetching Widget DTO and Dashboard DTO models. It fetches once the REST API is
 * ready, and again whenever an option changes.
 *
 * @param options - The options for fetching the DTO models: the OID of the widget (`widgetOid`)
 *   and of the dashboard it belongs to (`dashboardOid`), and whether to also fetch that dashboard
 *   (`includeDashboard`, off by default).
 * @returns An object containing the Widget DTO (`widget`), optionally the Dashboard DTO
 *   (`dashboard`), and an error if fetching fails (`error`). Both DTOs are `undefined` until the
 *   fetch completes. An empty widget response is reported as an error.
 */
export const useFetchWidgetDtoModel = (options: UseFetchWidgetDtoModelOptions) => {
  const { widgetOid, dashboardOid, includeDashboard } = options;
  const [error, setError] = useState<Error | undefined>();
  const { restApi: api, isReady: apiIsReady } = useRestApi();

  const [fetchedDtoModels, setFetchedDtoModelsWidget] = useState<{
    widget: WidgetDto;
    dashboard?: DashboardDto;
  }>();

  useEffect(() => {
    if (!apiIsReady || !api) {
      return;
    }
    // A load that an option change replaced must not overwrite the current one
    let isCurrent = true;
    fetchWidgetDtoModel({ widgetOid, dashboardOid, includeDashboard, api })
      .then(({ widget, dashboard }) => {
        if (!isCurrent) {
          return;
        }
        if (!widget) {
          throw new TranslatableError('errors.widgetEmptyResponse', { widgetOid });
        }
        setFetchedDtoModelsWidget({
          widget,
          dashboard,
        });
      })
      .catch((asyncError: Error) => {
        if (!isCurrent) {
          return;
        }
        // set error state to trigger rerender and throw synchronous error
        setError(asyncError);
      });
    return () => {
      isCurrent = false;
    };
  }, [widgetOid, dashboardOid, api, apiIsReady, includeDashboard]);

  return {
    ...fetchedDtoModels,
    error,
  };
};
