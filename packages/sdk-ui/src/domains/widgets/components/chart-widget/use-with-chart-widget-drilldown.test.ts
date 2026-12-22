import { attributeFactory, createAttribute } from '@sisense/sdk-data';
import { act, renderHook } from '@testing-library/react';

import type { useSyncedDrilldownPaths } from '@/domains/drilldown/hooks/use-synced-drilldown-paths.js';
import type { CartesianChartDataOptions } from '@/index.js';
import { MenuProvider } from '@/infra/contexts/menu-provider/menu-provider';
import type { DataPointEventHandler, DataPointsEventHandler } from '@/props';
import type { DataPoint, MenuItemSection } from '@/types.js';

import type { ChartWidgetProps } from './types';
import { useWithChartWidgetDrilldown } from './use-with-chart-widget-drilldown.js';

const { openMenuMock } = vi.hoisted(() => ({ openMenuMock: vi.fn() }));

vi.mock('@/infra/contexts/menu-provider/hooks/use-menu.js', () => ({
  useMenu: () => ({ openMenu: openMenuMock }),
}));

vi.mock('../../../drilldown/hooks/use-synced-drilldown-paths.js', () => ({
  useSyncedDrilldownPaths: (params: Parameters<typeof useSyncedDrilldownPaths>[0]) =>
    params.drilldownPaths,
}));

const ageRange = createAttribute({
  name: 'Age Range',
  type: 'text-attribute',
  expression: '[Commerce.Age Range]',
});

const gender = createAttribute({
  name: 'Gender',
  type: 'text-attribute',
  expression: '[Commerce.Gender]',
});

const category = createAttribute({
  name: 'Category',
  type: 'text-attribute',
  expression: '[Commerce.Category]',
});

const revenue = createAttribute({
  name: 'Revenue',
  type: 'numeric-attribute',
  expression: '[Commerce.Revenue]',
});

describe('useWithDrilldown', () => {
  beforeEach(() => {
    openMenuMock.mockClear();
  });

  it('should extend ChartWidget props with drilldown', () => {
    const { result } = renderHook(
      () =>
        useWithChartWidgetDrilldown({
          propsToExtend: {
            chartType: 'column',
            dataOptions: {
              category: [gender],
              value: [],
            },
            drilldownOptions: {
              drilldownSelections: [
                {
                  points: [
                    {
                      categoryValue: 'Male',
                    },
                  ],
                  nextDimension: category,
                },
              ],
              drilldownPaths: [ageRange],
            },
          },
        }),
      {
        wrapper: MenuProvider,
      },
    );

    const { propsWithDrilldown, isDrilldownEnabled, breadcrumbs } = result.current;

    expect(propsWithDrilldown.onDataPointContextMenu).toBeInstanceOf(Function);
    expect(propsWithDrilldown.onDataPointsSelected).toBeInstanceOf(Function);
    expect((propsWithDrilldown.dataOptions as CartesianChartDataOptions).category[0]).toStrictEqual(
      category,
    );
    expect(propsWithDrilldown.filters).toMatchObject([{ attribute: gender, members: ['Male'] }]);
    expect(breadcrumbs).toBeDefined();
    expect(isDrilldownEnabled).toBe(true);
  });

  it('keeps original data options (no dummy attribute) and disables drilldown for a calculated dimension', () => {
    const calcDim = attributeFactory.customFormula('Bucket', "IF([rev] > 1000, 'A', 'B')", {
      rev: revenue,
    });

    const { result } = renderHook(
      () =>
        useWithChartWidgetDrilldown({
          propsToExtend: {
            chartType: 'column',
            dataOptions: {
              category: [calcDim],
              value: [],
            },
            drilldownOptions: {
              drilldownPaths: [ageRange],
            },
          },
        }),
      {
        wrapper: MenuProvider,
      },
    );

    const { propsWithDrilldown, isDrilldownEnabled } = result.current;

    // The calculated dimension must be preserved as-is — the dim-less dummy drilldown
    // attribute must NOT replace it (which previously produced an invalid "no dim" query).
    expect((propsWithDrilldown.dataOptions as CartesianChartDataOptions).category[0]).toStrictEqual(
      calcDim,
    );
    expect(isDrilldownEnabled).toBe(false);
  });

  describe('data point handlers', () => {
    const dataOptions = { category: [gender], value: [] };
    const point: DataPoint = { value: 1, categoryValue: 'Male', categoryDisplayValue: 'Male' };
    // jsdom has no PointerEvent; a mouse event carries everything the handlers read
    const event = new MouseEvent('click', { clientX: 10, clientY: 20 }) as PointerEvent;

    const renderWithPaths = (propsToExtend: ChartWidgetProps) =>
      renderHook(
        (props: { propsToExtend: ChartWidgetProps }) => useWithChartWidgetDrilldown(props),
        { initialProps: { propsToExtend } },
      );

    // The handler props are unions over chart types; these tests drive a column chart's.
    const selectionHandler = (props: ChartWidgetProps) =>
      props.onDataPointsSelected as DataPointsEventHandler | undefined;
    const contextMenuHandler = (props: ChartWidgetProps) =>
      props.onDataPointContextMenu as DataPointEventHandler | undefined;

    const lastMenuCaptions = () =>
      (openMenuMock.mock.lastCall?.[0] as { itemSections: MenuItemSection[] }).itemSections
        .flatMap((section) => section.items ?? [])
        .map((item) => item.caption);

    it("opens the drilldown menu and calls the widget's own handlers with the same arguments", () => {
      const onDataPointsSelected = vi.fn();
      const onDataPointContextMenu = vi.fn();
      const { result } = renderWithPaths({
        chartType: 'column',
        dataOptions,
        drilldownOptions: { drilldownPaths: [ageRange] },
        onDataPointsSelected,
        onDataPointContextMenu,
      });

      act(() => selectionHandler(result.current.propsWithDrilldown)?.([point], event));
      expect(openMenuMock).toHaveBeenCalledTimes(1);
      expect(lastMenuCaptions()).toEqual([ageRange.name]);
      expect(onDataPointsSelected).toHaveBeenCalledWith([point], event);

      act(() => contextMenuHandler(result.current.propsWithDrilldown)?.(point, event));
      expect(openMenuMock).toHaveBeenCalledTimes(2);
      expect(onDataPointContextMenu).toHaveBeenCalledWith(point, event);
    });

    it('opens the drilldown menu when the widget has no handlers of its own', () => {
      const { result } = renderWithPaths({
        chartType: 'column',
        dataOptions,
        drilldownOptions: { drilldownPaths: [ageRange] },
      });

      act(() => contextMenuHandler(result.current.propsWithDrilldown)?.(point, event));

      expect(openMenuMock).toHaveBeenCalledTimes(1);
    });

    it('offers the latest drilldown paths from a handler created before they updated', () => {
      const { result, rerender } = renderWithPaths({
        chartType: 'column',
        dataOptions,
        drilldownOptions: { drilldownPaths: [ageRange] },
      });
      const onDataPointsSelected = selectionHandler(result.current.propsWithDrilldown);
      const onDataPointContextMenu = contextMenuHandler(result.current.propsWithDrilldown);

      rerender({
        propsToExtend: {
          chartType: 'column',
          dataOptions,
          drilldownOptions: { drilldownPaths: [category] },
        },
      });

      act(() => onDataPointsSelected?.([point], event));
      expect(lastMenuCaptions()).toEqual([category.name]);
      act(() => onDataPointContextMenu?.(point, event));
      expect(lastMenuCaptions()).toEqual([category.name]);
    });

    it("changes the handlers when the widget's own handlers change", () => {
      const { result, rerender } = renderWithPaths({
        chartType: 'column',
        dataOptions,
        drilldownOptions: { drilldownPaths: [ageRange] },
        onDataPointsSelected: vi.fn(),
      });
      const { onDataPointsSelected } = result.current.propsWithDrilldown;

      rerender({
        propsToExtend: {
          chartType: 'column',
          dataOptions,
          drilldownOptions: { drilldownPaths: [ageRange] },
          onDataPointsSelected: vi.fn(),
        },
      });

      expect(result.current.propsWithDrilldown.onDataPointsSelected).not.toBe(onDataPointsSelected);
    });
  });
});
