import { act, renderHook, waitFor } from '@testing-library/react';

import {
  dashboardWithSharedFormulas,
  sharedFormulasDictionary,
} from '@/domains/dashboarding/dashboard-model/__mocks__/dashboard-with-shared-formulas.js';
import type { RestApi } from '@/infra/api/rest-api';

import type { WidgetDto } from './types.js';
import { fetchWidgetDtoModel, useFetchWidgetDtoModel } from './use-fetch-widget-dto-model.js';

const emptyWidget = { metadata: { panels: [] } };

// Mock the infra/api/rest-api.js module
const mockApi = {
  isReady: true,
  restApi: {
    getWidget: vi.fn(),
    getDashboard: vi.fn(),
    getSharedFormulas: vi.fn(),
  },
};
vi.mock('@/infra/api/rest-api', () => ({
  useRestApi: vi.fn(() => mockApi),
}));

describe('useFetchWidgetDtoModel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('should fetch widget DTO model', async () => {
    mockApi.restApi.getWidget.mockResolvedValueOnce(emptyWidget);
    mockApi.restApi.getDashboard.mockResolvedValueOnce({});

    const widgetOid = 'widget-123';
    const dashboardOid = 'dashboard-123';
    const { result } = renderHook(() => useFetchWidgetDtoModel({ widgetOid, dashboardOid }));

    await waitFor(() => {
      expect(result.current.widget).toBeDefined();
      expect(result.current.dashboard).toBeUndefined();
      expect(result.current.error).toBeUndefined();
    });
  });

  test('should fetch widget and dashboard DTO models', async () => {
    mockApi.restApi.getWidget.mockResolvedValueOnce(emptyWidget);
    mockApi.restApi.getDashboard.mockResolvedValueOnce({});

    const widgetOid = 'widget-678';
    const dashboardOid = 'dashboard-678';
    const { result } = renderHook(() =>
      useFetchWidgetDtoModel({ widgetOid, dashboardOid, includeDashboard: true }),
    );

    await waitFor(() => {
      expect(result.current.widget).toBeDefined();
      expect(result.current.dashboard).toBeDefined();
      expect(result.current.error).toBeUndefined();
    });
  });

  test('should handle empty fetch', async () => {
    mockApi.restApi.getWidget.mockResolvedValueOnce(undefined);
    mockApi.restApi.getDashboard.mockResolvedValueOnce({});

    const widgetOid = 'widget-456';
    const dashboardOid = 'dashboard-456';
    const { result } = renderHook(() => useFetchWidgetDtoModel({ widgetOid, dashboardOid }));

    await waitFor(() => {
      expect(result.current.widget).toBeUndefined();
      expect(result.current.dashboard).toBeUndefined();
      expect(result.current.error?.message).toBe('Empty response for widget with oid widget-456');
    });
  });

  test('should keep the current widget when an earlier load finishes later', async () => {
    const widgetA = { ...emptyWidget, oid: 'widget-a' };
    const widgetB = { ...emptyWidget, oid: 'widget-b' };
    let resolveA: (widget: unknown) => void = () => {};
    mockApi.restApi.getWidget
      .mockReturnValueOnce(new Promise((resolve) => (resolveA = resolve)))
      .mockResolvedValueOnce(widgetB);

    const { result, rerender } = renderHook(
      ({ widgetOid }) => useFetchWidgetDtoModel({ widgetOid, dashboardOid: 'dashboard-1' }),
      { initialProps: { widgetOid: 'widget-a' } },
    );
    rerender({ widgetOid: 'widget-b' });
    await waitFor(() => expect(result.current.widget).toEqual(widgetB));

    await act(async () => {
      resolveA(widgetA);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(result.current.widget).toEqual(widgetB);
  });

  test('should handle fetch error', async () => {
    mockApi.restApi.getWidget.mockRejectedValueOnce(new Error('Fetch error'));
    mockApi.restApi.getDashboard.mockResolvedValueOnce({});

    const widgetOid = 'widget-901';
    const dashboardOid = 'dashboard-901';
    const { result } = renderHook(() => useFetchWidgetDtoModel({ widgetOid, dashboardOid }));

    await waitFor(() => {
      expect(result.current.widget).toBeUndefined();
      expect(result.current.dashboard).toBeUndefined();
      expect(result.current.error).toEqual(new Error('Fetch error'));
    });
  });
});

describe('fetchWidgetDtoModel', () => {
  const [widgetWithSharedFormula] = dashboardWithSharedFormulas.widgets ?? [];
  const formulaRef = 'e78303f1-820c-4a02-91ab-6d2b8700abeb';

  const createApi = (
    widget: WidgetDto | undefined,
    dictionary: Record<string, unknown> = sharedFormulasDictionary,
  ) =>
    ({
      getWidget: vi.fn().mockResolvedValue(widget),
      getDashboard: vi.fn().mockResolvedValue({}),
      getSharedFormulas: vi.fn().mockResolvedValue(dictionary),
    } as unknown as RestApi & {
      getSharedFormulas: ReturnType<typeof vi.fn>;
    });

  const findContextValues = (widget: WidgetDto | undefined) =>
    (widget?.metadata.panels ?? [])
      .flatMap((panel) => panel.items)
      .flatMap((item) => ('context' in item.jaql ? Object.values(item.jaql.context ?? {}) : []));

  test('replaces shared formula references with their formulas', async () => {
    const api = createApi(widgetWithSharedFormula);

    const { widget } = await fetchWidgetDtoModel({
      widgetOid: 'widget-1',
      dashboardOid: 'dashboard-1',
      api,
    });

    expect(api.getSharedFormulas).toHaveBeenCalledWith(expect.arrayContaining([formulaRef]), {
      skipUnavailable: true,
    });
    const contextValues = findContextValues(widget);
    expect(contextValues).toContainEqual(sharedFormulasDictionary[formulaRef]);
    expect(contextValues).not.toContainEqual({ formulaRef });
  });

  test('does not fetch shared formulas when the widget has no references', async () => {
    const api = createApi(emptyWidget as unknown as WidgetDto);

    const { widget } = await fetchWidgetDtoModel({
      widgetOid: 'widget-1',
      dashboardOid: 'dashboard-1',
      api,
    });

    expect(api.getSharedFormulas).not.toHaveBeenCalled();
    expect(widget).toEqual(emptyWidget);
  });

  test('keeps a reference whose shared formula cannot be loaded', async () => {
    // e.g. the formula was deleted: the API leaves it out of the dictionary
    const api = createApi(widgetWithSharedFormula, {});

    const { widget } = await fetchWidgetDtoModel({
      widgetOid: 'widget-1',
      dashboardOid: 'dashboard-1',
      api,
    });

    expect(findContextValues(widget)).toContainEqual({ formulaRef });
    expect(findContextValues(widget)).not.toContain(undefined);
  });

  test('returns an empty response as is, without fetching shared formulas', async () => {
    const api = createApi(undefined);

    const { widget } = await fetchWidgetDtoModel({
      widgetOid: 'widget-1',
      dashboardOid: 'dashboard-1',
      api,
    });

    expect(widget).toBeUndefined();
    expect(api.getSharedFormulas).not.toHaveBeenCalled();
  });
});
