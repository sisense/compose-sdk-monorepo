import { useEffect, useState } from 'react';

import { TranslatableError } from '@/infra/translation/translatable-error';

import type { RestApi } from '../../../../infra/api/rest-api.js';
import { useRestApi } from '../../../../infra/api/rest-api.js';
import type { DashboardDto } from '../../../../infra/api/types/dashboard-dto.js';
import type { WidgetDto } from './types.js';

/**
 * Fetches a Widget DTO model and, optionally, a Dashboard DTO model.
 *
 * @param {object} options - The options for fetching the DTO models.
 * @param {string} options.widgetOid - The OID of the widget to fetch.
 * @param {string} options.dashboardOid - The OID of the dashboard to which the widget belongs.
 * @param {boolean} [options.includeDashboard] - (Optional) Whether to include the associated dashboard.
 * @param {RestApi} options.api - The RestApi instance to use for fetching.
 * @returns {Promise<{widget: WidgetDto, dashboard?: DashboardDto}>} A promise that resolves to an object containing the Widget DTO and optionally the Dashboard DTO.
 */
export const fetchWidgetDtoModel = async ({
  widgetOid,
  dashboardOid,
  includeDashboard,
  api,
}: {
  widgetOid: string;
  dashboardOid: string;
  includeDashboard?: boolean;
  api: RestApi;
}) => {
  const [widget, dashboard] = await Promise.all([
    api.getWidget(widgetOid, dashboardOid),
    includeDashboard ? api.getDashboard(dashboardOid) : undefined,
  ]);
  return { widget, dashboard };
};

/**
 * Custom hook for fetching Widget DTO and Dashboard DTO models.
 *
 * @param {object} options - The options for fetching the DTO models.
 * @param {string} options.widgetOid - The OID of the widget to fetch.
 * @param {string} options.dashboardOid - The OID of the dashboard to which the widget belongs.
 * @param {boolean} [options.includeDashboard] - (Optional) Whether to include the associated dashboard.
 * @returns {{
 *   widget: WidgetDto,
 *   dashboard?: DashboardDto,
 *   error: Error
 * }} An object containing the Widget DTO, optionally the Dashboard DTO, and an error if fetching fails.
 */
export const useFetchWidgetDtoModel = ({
  widgetOid,
  dashboardOid,
  includeDashboard,
}: {
  widgetOid: string;
  dashboardOid: string;
  includeDashboard?: boolean;
}) => {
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
    fetchWidgetDtoModel({ widgetOid, dashboardOid, includeDashboard, api })
      .then(({ widget, dashboard }) => {
        if (!widget) {
          throw new TranslatableError('errors.widgetEmptyResponse', { widgetOid });
        }
        setFetchedDtoModelsWidget({
          widget,
          dashboard,
        });
      })
      .catch((asyncError: Error) => {
        // set error state to trigger rerender and throw synchronous error
        setError(asyncError);
      });
  }, [widgetOid, dashboardOid, api, apiIsReady, includeDashboard]);

  return {
    ...fetchedDtoModels,
    error,
  };
};
