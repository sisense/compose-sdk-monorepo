import type { HttpClient } from '@sisense/sdk-rest-client';
import { renderHook } from '@testing-library/react';
import type { Mock } from 'vitest';

import * as DM from '@/__test-helpers__/sample-ecommerce';

import { type ClientApplication } from '../app/types';
import { useSisenseContext } from '../contexts/sisense-context/sisense-context';
import { RestApi, useRestApi } from './rest-api';

const httpGetMock = vi.fn();
const httpPostMock = vi.fn();
const httpPutMock = vi.fn();
const httpClientMock = {
  get: httpGetMock,
  post: httpPostMock,
  put: httpPutMock,
} as unknown as HttpClient;

vi.mock('../contexts/sisense-context/sisense-context', async () => {
  const actual: typeof import('../contexts/sisense-context/sisense-context') =
    await vi.importActual('../contexts/sisense-context/sisense-context');

  return {
    ...actual,
    useSisenseContext: vi.fn(() => ({})),
  };
});
const useSisenseContextMock = useSisenseContext as Mock<typeof useSisenseContext>;

const restApi = new RestApi(httpClientMock, DM.DataSource);

describe('Rest API', () => {
  beforeEach(() => {
    httpGetMock.mockResolvedValue(undefined); // httpClient.get returns a promise
  });
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should throw an error when creating a RestApi without a HttpClient', () => {
    expect(() => new RestApi(undefined as unknown as HttpClient)).toThrow();
  });

  describe('getDashboards', () => {
    it('should not fail when options are not provided', async () => {
      await restApi.getDashboards();
      expect(httpGetMock).toHaveBeenCalledWith('api/v1/dashboards?');
    });

    it('should send correct request to fetch dashboards', async () => {
      await restApi.getDashboards({
        searchByTitle: 'title',
        fields: ['field1', 'field2'],
        expand: ['expand1', 'expand2'],
      });
      expect(httpGetMock).toHaveBeenCalledWith(
        'api/v1/dashboards?name=title&fields=field1%2Cfield2&expand=expand1%2Cexpand2',
      );
    });

    it('should send correct request to fetch dashboards and their datasources for wat', async () => {
      httpGetMock
        .mockResolvedValueOnce([{ oid: 'oid1', datasource: null }])
        .mockResolvedValueOnce({ datasource: 'someDatasource' });

      const result = await restApi.getDashboards({
        searchByTitle: 'title',
        fields: ['field1', 'field2'],
        expand: ['expand1', 'expand2'],
      });

      expect(httpGetMock).toHaveBeenNthCalledWith(
        1, // First call
        'api/v1/dashboards?name=title&fields=field1%2Cfield2&expand=expand1%2Cexpand2',
      );
      expect(httpGetMock).toHaveBeenNthCalledWith(
        2, // Second call
        'api/v1/dashboards/oid1?fields=datasource',
      );
      expect(result).toEqual([{ oid: 'oid1', datasource: 'someDatasource' }]);
    });
  });
  describe('getDashboard', () => {
    it('should send correct request to fetch particular dashboard', async () => {
      await restApi.getDashboard('dashboardOid', {
        fields: ['field1', 'field2'],
      });
      expect(httpGetMock).toHaveBeenCalledWith(
        'api/v1/dashboards/dashboardOid?fields=field1%2Cfield2',
      );
    });

    it('should include adminAccess query param when adminAccess is true', async () => {
      await restApi.getDashboard('dashboardOid', { adminAccess: true });
      expect(httpGetMock).toHaveBeenCalledWith('api/v1/dashboards/dashboardOid?adminAccess=true');
    });

    it('should include expand query param when expand is provided', async () => {
      await restApi.getDashboard('dashboardOid', { expand: ['userAuth'] });
      expect(httpGetMock).toHaveBeenCalledWith('api/v1/dashboards/dashboardOid?expand=userAuth');
    });

    it('should throw an error when fetching a dashboard with an invalid identifier', async () => {
      httpGetMock.mockRejectedValueOnce({ status: 400 });
      await expect(restApi.getDashboard('invalid-id')).rejects.toThrow();
    });
  });

  describe('getDashboardLegacy', () => {
    it('should send correct request to fetch a dashboard via legacy API', async () => {
      await restApi.getDashboardLegacy('dashboardOid');
      expect(httpGetMock).toHaveBeenCalledWith(
        'api/dashboards/dashboardOid?',
        {},
        { skipErrorNotification: undefined },
      );
    });

    it('should include adminAccess query param when adminAccess is true', async () => {
      await restApi.getDashboardLegacy('dashboardOid', { adminAccess: true });
      expect(httpGetMock).toHaveBeenCalledWith(
        'api/dashboards/dashboardOid?adminAccess=true',
        {},
        { skipErrorNotification: undefined },
      );
    });

    it('should pass skipErrorNotification to httpClient.get when requested', async () => {
      await restApi.getDashboardLegacy('dashboardOid', { skipErrorNotification: true });
      expect(httpGetMock).toHaveBeenCalledWith(
        'api/dashboards/dashboardOid?',
        {},
        { skipErrorNotification: true },
      );
    });
  });

  describe('getWidget', () => {
    it('should send correct request to fetch a widget', async () => {
      await restApi.getWidget('widgetOid', 'dashboardOid');
      expect(httpGetMock).toHaveBeenCalledWith('api/v1/dashboards/dashboardOid/widgets/widgetOid?');
    });

    it('should throw an error when fetching a widget with an invalid identifier', async () => {
      httpGetMock.mockRejectedValueOnce({ status: 400 });
      await expect(restApi.getWidget('invalid-id', 'invalid-id')).rejects.toThrow();
    });
  });

  describe('getCountriesGeoJson', () => {
    it('should send correct request to fetch countries geo json', async () => {
      await restApi.getCountriesGeoJson();
      expect(httpGetMock).toHaveBeenCalledWith('api/v1/geo/geojson/world');
    });
  });

  describe('getUsaStatesGeoJson', () => {
    it('should send correct request to fetch USA states geo json', async () => {
      await restApi.getUsaStatesGeoJson();
      expect(httpGetMock).toHaveBeenCalledWith('api/v1/geo/geojson/usa');
    });
  });

  describe('getHierarchies', () => {
    it('should send correct request to fetch hierarchies', async () => {
      await restApi.getHierarchies({
        dataSource: DM.DataSource,
        dimension: DM.Commerce.AgeRange,
      });
      expect(httpGetMock).toHaveBeenCalledWith(
        'api/elasticubes/hierarchies?elasticube=Sample+ECommerce&table=Commerce&column=Age+Range',
      );
    });

    it('should send correct request to fetch hierarchies specified by ids', async () => {
      await restApi.getHierarchies({
        dataSource: DM.DataSource,
        dimension: DM.Commerce.AgeRange,
        ids: ['1', '2'],
      });
      expect(httpGetMock).toHaveBeenCalledWith(
        'api/elasticubes/hierarchies?elasticube=Sample+ECommerce&table=Commerce&column=Age+Range&ids=1%2C2',
      );
    });

    it('should send correct request to fetch hierarchies with "alwaysIncluded" field equal "true"', async () => {
      await restApi.getHierarchies({
        dataSource: DM.DataSource,
        dimension: DM.Commerce.AgeRange,
        alwaysIncluded: true,
      });
      expect(httpGetMock).toHaveBeenCalledWith(
        'api/elasticubes/hierarchies?elasticube=Sample+ECommerce&table=Commerce&column=Age+Range&alwaysIncluded=true',
      );
    });

    it('should send correct request to fetch hierarchies with default datasource', async () => {
      await restApi.getHierarchies({
        dimension: DM.Commerce.AgeRange,
      });
      expect(httpGetMock).toHaveBeenCalledWith(
        'api/elasticubes/hierarchies?elasticube=Sample+ECommerce&table=Commerce&column=Age+Range',
      );
    });

    it('should throw an error when fetching hierarchies without a provided or default datasource', () => {
      const restApi = new RestApi(httpClientMock);
      expect(() => restApi.getHierarchies({ dimension: DM.Commerce.AgeRange })).toThrow();
    });
  });

  describe('addWidgetToDashboard', () => {
    it('should send correct post to add a widget with correct dashboardId', async () => {
      const dashboardId = '123';
      await restApi.addWidgetToDashboard(
        dashboardId,
        {} as Parameters<RestApi['addWidgetToDashboard']>[1],
      );
      expect(httpPostMock).toHaveBeenCalledWith(`api/v1/dashboards/${dashboardId}/widgets?`, {});
    });
  });

  describe('updateWidgetInDashboardLegacy', () => {
    const body = {
      metadata: { panels: [] },
      style: { createdByCrossFiltering: true },
    } as Parameters<RestApi['updateWidgetInDashboardLegacy']>[2];

    it('should put the metadata and style to the legacy widget endpoint', async () => {
      await restApi.updateWidgetInDashboardLegacy('dash-1', 'widget-1', body);
      expect(httpPutMock).toHaveBeenCalledWith('api/dashboards/dash-1/widgets/widget-1?', body);
    });

    it('should add sharedMode to the query when the dashboard is in shared mode', async () => {
      await restApi.updateWidgetInDashboardLegacy('dash-1', 'widget-1', body, true);
      expect(httpPutMock).toHaveBeenCalledWith(
        'api/dashboards/dash-1/widgets/widget-1?sharedMode=true',
        body,
      );
    });

    it('should resolve with the widget the server returns', async () => {
      const saved = { oid: 'widget-1' };
      httpPutMock.mockResolvedValueOnce(saved);
      await expect(
        restApi.updateWidgetInDashboardLegacy('dash-1', 'widget-1', body, false),
      ).resolves.toBe(saved);
      expect(httpPutMock).toHaveBeenCalledWith('api/dashboards/dash-1/widgets/widget-1?', body);
    });
  });

  describe('exportJaqlToXlsx', () => {
    it('should post JAQL export body to the xlsx endpoint with returnBlob', async () => {
      const body = { widgetId: 'w1', jaql: {} };
      await restApi.exportJaqlToXlsx(body);
      expect(httpPostMock).toHaveBeenCalledWith('api/v1/export/jaql/xlsx', body, {}, undefined, {
        returnBlob: true,
      });
    });

    it('should resolve with the Blob returned by the http client', async () => {
      const blob = new Blob(['xlsx-bytes']);
      httpPostMock.mockResolvedValueOnce(blob);
      await expect(restApi.exportJaqlToXlsx({ widgetId: 'w1', jaql: {} })).resolves.toBe(blob);
    });

    it('should propagate errors from the http client', async () => {
      const error = new Error('export failed');
      httpPostMock.mockRejectedValueOnce(error);
      await expect(restApi.exportJaqlToXlsx({ widgetId: 'w1', jaql: {} })).rejects.toBe(error);
    });
  });

  describe('getSharedFormula', () => {
    it('should send correct request to fetch shared formula with flat=true', async () => {
      httpGetMock.mockResolvedValueOnce({ oid: '1' });
      const sharedFormula = await restApi.getSharedFormula('sharedFormulaId');
      expect(httpGetMock).toHaveBeenCalledWith('api/v1/formulas/sharedFormulaId?flat=true');
      expect(sharedFormula).toEqual({ oid: '1' });
    });
  });

  describe('getSharedFormulas', () => {
    it('should send correct request to fetch shared formulas', async () => {
      httpGetMock.mockResolvedValueOnce({ oid: '1' }).mockResolvedValueOnce({ oid: '2' });
      const sharedFormulas = await restApi.getSharedFormulas(['1', '2']);
      expect(httpGetMock).toHaveBeenCalledWith('api/v1/formulas/1?flat=true');
      expect(httpGetMock).toHaveBeenCalledWith('api/v1/formulas/2?flat=true');
      expect(sharedFormulas).toEqual({ 1: { oid: '1' }, 2: { oid: '2' } });
    });

    it('should reject when a formula fails to load', async () => {
      const error = new Error('404');
      httpGetMock.mockResolvedValueOnce({ oid: '1' }).mockRejectedValueOnce(error);
      await expect(restApi.getSharedFormulas(['1', '2'])).rejects.toBe(error);
    });

    it('should leave out a formula that fails to load, without a notification, with skipUnavailable', async () => {
      const error = new Error('404');
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      httpGetMock.mockResolvedValueOnce({ oid: '1' }).mockRejectedValueOnce(error);
      const sharedFormulas = await restApi.getSharedFormulas(['1', '2'], { skipUnavailable: true });
      expect(warnSpy).toHaveBeenCalledWith('Loading shared formula 2 failed:', error);
      warnSpy.mockRestore();
      expect(httpGetMock).toHaveBeenCalledWith(
        'api/v1/formulas/2?flat=true',
        {},
        { skipErrorNotification: true },
      );
      expect(sharedFormulas).toEqual({ 1: { oid: '1' } });
    });
  });

  describe('useRestApi', () => {
    it('useRestApi should load and return restApi', () => {
      useSisenseContextMock.mockReturnValueOnce({
        app: {
          httpClient: httpClientMock,
          settings: {},
        } as ClientApplication,
        isInitialized: true,
        tracking: {
          enabled: false,
          packageName: 'sdk-ui',
        },
        errorBoundary: {
          showErrorBox: true,
        },
      });
      const { result } = renderHook(() => useRestApi());
      expect(result.current.restApi).toBeTruthy();
    });

    it('useRestApi should wait until clientApp initialized', () => {
      const { result } = renderHook(() => useRestApi());
      expect(result.current.isReady).toBeFalsy();
    });
  });
});
