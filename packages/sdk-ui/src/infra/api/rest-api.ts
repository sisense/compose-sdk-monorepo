import { useMemo } from 'react';

import type { DataSourceField, DimensionalLevelAttribute } from '@sisense/sdk-data';
import {
  type DataSource,
  getColumnNameFromAttribute,
  getDataSourceName,
  getTableNameFromAttribute,
} from '@sisense/sdk-data';
import { type DisplayNameConfig, QueryApiDispatcher } from '@sisense/sdk-query-client/dispatcher';
import type { HttpClient } from '@sisense/sdk-rest-client';
import type { FeatureCollection as GeoJsonFeatureCollection } from 'geojson';
import isUndefined from 'lodash-es/isUndefined';

import type { GetHierarchiesOptions } from '@/domains/drilldown/hierarchy-model/types';
import type { PaletteDto } from '@/infra/api/types/palette-dto';

import type {
  HierarchyDto,
  SharedFormulaDto,
  WidgetDto,
} from '../../domains/widgets/components/widget-by-id/types';
import { useSisenseContext } from '../contexts/sisense-context/sisense-context';
import { TranslatableError } from '../translation/translatable-error';
import type { DashboardDto } from './types/dashboard-dto';

/** PATCH body for persisting Highcharts navigator scroller bounds on a dashboard widget. */
export type WidgetDashboardScrollerLocationPatch = {
  options: Partial<NonNullable<WidgetDto['options']>> & {
    previousScrollerLocation: { min: number; max: number };
  };
};

/** Supported PATCH bodies for `RestApi.patchWidgetInDashboard`. */
export type PatchWidgetInDashboardBody =
  | Partial<Pick<WidgetDto, 'title'>>
  | WidgetDashboardScrollerLocationPatch;

type GetDashboardsOptions = {
  searchByTitle?: string;
  fields?: string[];
  expand?: string[];
};

type GetDashboardOptions = {
  fields?: string[];
  /**
   * Resource names to expand in the response via the `expand` query parameter.
   * Currently only `'userAuth'` is used to retrieve dashboard authorization.
   */
  expand?: readonly string[];
  sharedMode?: boolean;
  adminAccess?: boolean;
  /**
   * Suppresses the error notification hook for this request. Used by best-effort
   * fallback lookups whose failures are intentionally swallowed by the caller.
   */
  skipErrorNotification?: boolean;
};

export class RestApi {
  private httpClient: HttpClient;

  private defaultDataSource?: DataSource;

  private readonly queryApi: QueryApiDispatcher;

  constructor(httpClient: HttpClient | undefined, defaultDataSource?: DataSource) {
    if (!httpClient) throw new TranslatableError('errors.httpClientNotFound');
    this.httpClient = httpClient;
    this.defaultDataSource = defaultDataSource;
    this.queryApi = new QueryApiDispatcher(httpClient);
  }

  /**
   * Get all dashboards.
   */
  public getDashboards = async (options: GetDashboardsOptions = {}) => {
    const { fields, expand, searchByTitle } = options;
    const queryParams = new URLSearchParams({
      ...(searchByTitle && { name: searchByTitle }),
      ...(fields?.length && { fields: fields?.join(',') }),
      ...(expand?.length && { expand: expand?.join(',') }),
    }).toString();

    const dashboards = await this.httpClient.get<DashboardDto[]>(
      `api/v1/dashboards?${queryParams}`,
    );

    if (!dashboards) return [];

    // fetch datasources that are not present in the dashboard object
    // a workaround for the API issue where the datasource is not returned in the dashboard object (WAT)
    const dashboardsPromises = dashboards.map(async (dashboard) => {
      if (dashboard.oid && !dashboard.datasource) {
        const dashboardInfo = await this.getDashboard(dashboard.oid, { fields: ['datasource'] });

        return dashboardInfo?.datasource
          ? { ...dashboard, datasource: dashboardInfo.datasource }
          : dashboard;
      }
      return dashboard;
    });

    return Promise.all(dashboardsPromises);
  };

  /**
   * Get a specific dashboard.
   */
  public getDashboard = (dashboardOid: string, options: GetDashboardOptions = {}) => {
    const { fields, expand, sharedMode, adminAccess } = options;
    const queryParams = new URLSearchParams({
      ...(fields?.length && { fields: fields?.join(',') }),
      ...(expand?.length && { expand: expand?.join(',') }),
      ...(sharedMode && { sharedMode: 'true' }),
      ...(adminAccess && { adminAccess: 'true' }),
    }).toString();
    return this.httpClient
      .get<DashboardDto>(`api/v1/dashboards/${dashboardOid}?${queryParams}`)
      .catch(() => {
        // when error is encountered, API may return only status code 422 without informative error message
        // to remedy, catch error and throw a more informative error message
        throw new TranslatableError('errors.dashboardInvalidIdentifier', { dashboardOid });
      });
  };

  /**
   * Get a specific dashboard using the legacy API version.
   */
  public getDashboardLegacy = (dashboardOid: string, options: GetDashboardOptions = {}) => {
    const { adminAccess, skipErrorNotification } = options;
    const queryParams = new URLSearchParams({
      ...(adminAccess && { adminAccess: 'true' }),
    }).toString();
    const url = `api/dashboards/${dashboardOid}?${queryParams}`;
    return this.httpClient.get<DashboardDto>(url, {}, { skipErrorNotification }).catch(() => {
      // when error is encountered, API may return only status code 422 without informative error message
      // to remedy, catch error and throw a more informative error message
      throw new TranslatableError('errors.dashboardInvalidIdentifier', { dashboardOid });
    });
  };

  /**
   * Get all widgets of a specific dashboard.
   */
  public getDashboardWidgets = (dashboardOid: string, sharedMode?: boolean) => {
    const queryParams = new URLSearchParams({
      ...(sharedMode && { sharedMode: 'true' }),
    }).toString();

    return this.httpClient
      .get<WidgetDto[]>(`api/v1/dashboards/${dashboardOid}/widgets?${queryParams}`)
      .catch(() => {
        // when error is encountered, API may return only status code 422 without informative error message
        // to remedy, catch error and throw a more informative error message
        throw new TranslatableError('errors.dashboardWidgetsInvalidIdentifiers', { dashboardOid });
      });
  };

  /**
   * Get a specific widget from a dashboard.
   */
  public getWidget = (widgetOid: string, dashboardOid: string, sharedMode?: boolean) => {
    const queryParams = new URLSearchParams({
      ...(sharedMode && { sharedMode: 'true' }),
    }).toString();

    return this.httpClient
      .get<WidgetDto>(`api/v1/dashboards/${dashboardOid}/widgets/${widgetOid}?${queryParams}`)
      .catch(() => {
        // when error is encountered, API may return only status code 422 without informative error message
        // to remedy, catch error and throw a more informative error message
        throw new TranslatableError('errors.widgetByIdInvalidIdentifier', {
          dashboardOid,
          widgetOid,
        });
      });
  };

  /**
   * Get a GeoJSON data for all countries.
   */
  public getCountriesGeoJson = () => {
    return this.httpClient.get<GeoJsonFeatureCollection>(`api/v1/geo/geojson/world`);
  };

  /**
   * Get a GeoJSON data for all USA states.
   */
  public getUsaStatesGeoJson = () => {
    return this.httpClient.get<GeoJsonFeatureCollection>(`api/v1/geo/geojson/usa`);
  };

  /**
   * Get all palettes.
   */
  public getPalettes = () => {
    return this.httpClient.get<PaletteDto[]>(`api/palettes`);
  };

  /**
   * Get hierarchies.
   */
  public getHierarchies = ({
    dataSource = this.defaultDataSource,
    dimension,
    ids,
    alwaysIncluded,
  }: GetHierarchiesOptions) => {
    const isDateDimension = 'granularity' in dimension;
    let dateLevel = '';

    if (!dataSource) {
      throw new TranslatableError('errors.missingDataSource');
    }

    if (isDateDimension) {
      const { level, dateTimeLevel, dateTimePart } = (
        dimension as DimensionalLevelAttribute
      ).translateGranularityToJaql();
      dateLevel = level ?? dateTimeLevel ?? dateTimePart ?? '';
    }

    const queryParams = new URLSearchParams({
      elasticube: getDataSourceName(dataSource),
      table: getTableNameFromAttribute(dimension),
      column: getColumnNameFromAttribute(dimension),
      ...(dateLevel && { dateLevel }),
      ...(alwaysIncluded && { alwaysIncluded: `${alwaysIncluded}` }),
      ...(ids?.length && { ids: ids.join(',') }),
    }).toString();

    return this.httpClient
      .get<HierarchyDto[]>(`api/elasticubes/hierarchies?${queryParams}`)
      .then((rawHierarchies = []) => {
        /**
         * Note: fixes an API issue where the 'ids' parameter does not work correctly
         * when the 'alwaysIncluded' parameter is not provided.
         */
        const isFiltedOnlyByIds = isUndefined(alwaysIncluded) && ids?.length;
        return isFiltedOnlyByIds
          ? rawHierarchies.filter(({ _id }) => ids.includes(_id))
          : rawHierarchies;
      });
  };

  /**
   * Partially update a dashboard.
   */
  public patchDashboard = (
    dashboardOid: string,
    dashboard: Partial<DashboardDto>,
    sharedMode?: boolean,
  ) => {
    const queryParams = new URLSearchParams({
      ...(sharedMode && { sharedMode: 'true' }),
    }).toString();

    return this.httpClient.patch<DashboardDto>(
      `api/v1/dashboards/${dashboardOid}?${queryParams}`,
      dashboard,
    );
  };

  /**
   * Add widget to a dashboard.
   */
  public addWidgetToDashboard = (
    dashboardOid: string,
    widgetDto: WidgetDto,
    sharedMode?: boolean,
  ) => {
    const queryParams = new URLSearchParams({
      ...(sharedMode && { sharedMode: 'true' }),
    }).toString();

    return this.httpClient.post<WidgetDto>(
      `api/v1/dashboards/${dashboardOid}/widgets?${queryParams}`,
      widgetDto,
    );
  };

  /**
   * Delete widget from a dashboard.
   */
  public deleteWidgetFromDashboard = (
    dashboardOid: string,
    widgetOid: string,
    sharedMode?: boolean,
  ) => {
    const queryParams = new URLSearchParams({
      ...(sharedMode && { sharedMode: 'true' }),
    }).toString();

    return this.httpClient.delete(
      `api/v1/dashboards/${dashboardOid}/widgets/${widgetOid}?${queryParams}`,
    );
  };

  /**
   * Partially update a widget in a dashboard.
   */
  public patchWidgetInDashboard = (
    dashboardOid: string,
    widgetOid: string,
    patch: PatchWidgetInDashboardBody,
    sharedMode?: boolean,
  ) => {
    const queryParams = new URLSearchParams({
      ...(sharedMode && { sharedMode: 'true' }),
    }).toString();

    return this.httpClient.patch<WidgetDto>(
      `api/v1/dashboards/${dashboardOid}/widgets/${widgetOid}?${queryParams}`,
      patch,
    );
  };

  /**
   * Replaces a widget's metadata and style with the legacy API, which writes to the current user's
   * own copy of the dashboard — whoever owns it, unlike the v1 widget PATCH.
   *
   * @param dashboardOid - The dashboard OID.
   * @param widgetOid - The widget OID.
   * @param body - The widget's whole `metadata` and `style`.
   * @param sharedMode - Whether the dashboard is in shared mode.
   * @returns The updated widget.
   */
  public updateWidgetInDashboardLegacy = (
    dashboardOid: string,
    widgetOid: string,
    body: Partial<Pick<WidgetDto, 'metadata' | 'style'>>,
    sharedMode?: boolean,
  ) => {
    const queryParams = new URLSearchParams({
      ...(sharedMode && { sharedMode: 'true' }),
    }).toString();

    return this.httpClient.put<WidgetDto>(
      `api/dashboards/${dashboardOid}/widgets/${widgetOid}?${queryParams}`,
      body,
    );
  };

  /**
   * Get shared formulas by ids.
   *
   * @param sharedFormulasIds - An array of shared formulas ids.
   * @returns A dictionary of shared formulas.
   */
  public getSharedFormulas = async (
    sharedFormulasIds: string[],
  ): Promise<Record<string, SharedFormulaDto>> => {
    const sharedFormulas = await Promise.all(sharedFormulasIds.map(this.getSharedFormula));
    return sharedFormulas
      .filter(isSharedFormulaDto)
      .reduce<Record<string, SharedFormulaDto>>((acc, sharedFormula) => {
        acc[sharedFormula.oid] = sharedFormula;
        return acc;
      }, {});
  };

  /**
   * Get a shared formula by id.
   * Uses flat=true so nested formula references are inlined in the response context.
   *
   * @param sharedFormulaId - A shared formula id.
   * @returns A shared formula.
   */
  public getSharedFormula = async (sharedFormulaId: string) => {
    return this.httpClient.get<SharedFormulaDto>(`api/v1/formulas/${sharedFormulaId}?flat=true`);
  };

  /**
   * Gets legacy Fusion datasource fields.
   *
   * Delegates to {@link QueryApiDispatcher}. Pass `displayNameConfig` from
   * app settings (`AppSettings.displayNameConfig`) at the call site when available.
   *
   * @param dataSource - A datasource name.
   * @param options - Paging, search term, and optional live / displayNameConfig.
   * @returns A list of datasource fields.
   */
  public getDataSourceFields = (
    dataSource: string,
    options?: {
      offset?: number;
      count?: number;
      searchValue?: string;
      live?: boolean;
      displayNameConfig?: DisplayNameConfig;
    },
  ): Promise<DataSourceField[] | undefined> => {
    const { offset = 0, count = 9999, searchValue, live, displayNameConfig } = options || {};
    return this.queryApi.getDataSourceFields(dataSource, {
      offset,
      count,
      term: searchValue,
      live,
      displayNameConfig,
    });
  };

  /**
   * Get the data sources the current user can query.
   *
   * @returns The data source list, with blank display names dropped.
   */
  public getDataSourceList = () => {
    return this.queryApi.getDataSourceList();
  };

  /**
   * Export JAQL query results as an XLSX file (binary response).
   *
   * @param body - JSON payload for the JAQL export API.
   * @returns XLSX file as a {@link Blob}.
   */
  public exportJaqlToXlsx = (body: object) => {
    return this.httpClient.post<Blob>('api/v1/export/jaql/xlsx', body, {}, undefined, {
      returnBlob: true,
    });
  };
}

function isSharedFormulaDto(
  sharedFormula: SharedFormulaDto | undefined,
): sharedFormula is SharedFormulaDto {
  return !!sharedFormula;
}

export const useRestApi = () => {
  const { app } = useSisenseContext();
  return {
    restApi: useMemo(() => app && new RestApi(app.httpClient, app.defaultDataSource), [app]),
    isReady: !!app,
  };
};

export class RestApiNotReadyError extends TranslatableError {
  constructor() {
    super('errors.restApiNotReady');
  }
}
