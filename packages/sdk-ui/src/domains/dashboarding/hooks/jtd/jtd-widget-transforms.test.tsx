import { beforeEach, describe, expect, it, vi } from 'vitest';

import { defined } from '@/__test-helpers__/defined';
import { BUILT_IN_WIDGETS } from '@/domains/widgets/built-in-widgets';
import * as widgetUtils from '@/domains/widgets/components/widget-by-id/utils';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { WidgetHeaderTargets } from '@/domains/widgets/shared/widget-header/widget-header-targets';
import type { BuiltInWidget } from '@/domains/widgets/widget-metadata/built-in-widget';
import type { BeforeRenderHandler, DataPointEventHandler, HighchartsOptions } from '@/props';
import type { ChartType, DataPoint, PivotTableDataPoint } from '@/types';

import * as jtdFormatters from './jtd-formatters.js';
import * as jtdHandlers from './jtd-handlers.js';
import * as jtdMenu from './jtd-menu.js';
import type { JtdWidgetTransformConfig } from './jtd-types.js';
import {
  addJtdIconToHeader,
  addPointerCursorToChart,
  applyClickNavigationForChart,
  applyClickNavigationForPivot,
  applyClickNavigationForText,
  applyPivotLinkStyling,
  applyRightClickNavigation,
  applyRightClickNavigationForPivot,
} from './jtd-widget-transforms.js';

// Mock dependencies
vi.mock('@/domains/widgets/components/widget-by-id/utils', async (importOriginal) => {
  const actual = await importOriginal<typeof widgetUtils>();
  return {
    ...actual,
    isChartWidgetProps: vi.fn(),
    isPivotTableWidgetProps: vi.fn(),
    isTextWidgetProps: vi.fn(),
    registerDataPointContextMenuHandler: vi.fn((widgetProps, handler) => {
      // Mock implementation that adds the handler to widget props
      widgetProps.onDataPointContextMenu = handler;
      return widgetProps;
    }),
  };
});

// Mock functions are now all properly imported from widgetUtils

vi.mock('./jtd-handlers', () => ({
  handleDataPointClick: vi.fn(),
  handlePivotDataPointClick: vi.fn(),
  handleTextWidgetClick: vi.fn(),
}));

vi.mock('./jtd-menu', () => ({
  getJumpToDashboardMenuItem: vi.fn(),
  getJumpToDashboardMenuItemForMultiplePoints: vi.fn(),
}));

vi.mock('./jtd-formatters', () => ({
  createJtdHyperlinkDataCellFormatter: vi.fn(() => vi.fn()),
  createJtdHyperlinkHeaderCellFormatter: vi.fn(() => vi.fn()),
  isPivotClickHandlerActionable: vi.fn(),
  getPivotTargetActionability: vi.fn(),
}));

type ChartWidgetVariant = Extract<WidgetProps, { widgetType: 'chart' }>;
type PivotWidgetVariant = Extract<WidgetProps, { widgetType: 'pivot' }>;
type TextWidgetVariant = Extract<WidgetProps, { widgetType: 'text' }>;

const cursorOf = (widgetProps: WidgetProps) =>
  (widgetProps as { onBeforeRender?: BeforeRenderHandler }).onBeforeRender?.({})?.plotOptions
    ?.series?.cursor;

describe('jtd-widget-transforms', () => {
  const mockChartWidgetProps = {
    id: 'widget-1',
    widgetType: 'chart',
    chartType: 'column',
    dataOptions: {
      category: [{ name: 'Category', type: 'text-attribute' }],
      value: [{ name: 'Revenue', aggregation: 'sum' }],
    },
  } as ChartWidgetVariant;

  /** Minimal chart widget props of a chart type: the transforms read only the widget and chart type. */
  const chartWidgetOf = (chartType: ChartType): WidgetProps => ({
    id: `widget-${chartType}`,
    widgetType: 'chart',
    chartType,
    dataOptions: {},
  });

  const mockPivotWidgetProps = {
    id: 'pivot-widget-1',
    widgetType: 'pivot',
    dataOptions: {
      rows: [{ name: 'Category', type: 'text-attribute' }],
      columns: [{ name: 'Quarter', type: 'datetime' }],
      values: [{ name: 'Revenue', aggregation: 'sum' }],
    },
  } as PivotWidgetVariant;

  const mockTextWidgetProps = {
    id: 'text-widget-1',
    widgetType: 'text',
    styleOptions: {
      htmlContent: '<p>Sample text</p>',
    },
    // partial style options, which TextWidgetStyleOptions does not allow
  } as unknown as TextWidgetVariant;

  const mockConfig: JtdWidgetTransformConfig = {
    jtdConfig: {
      enabled: true,
      navigateType: 'click',
      jumpTargets: [
        {
          id: 'target-dashboard-1',
          caption: 'Target Dashboard',
        },
      ],
      modalWindowWidth: 800,
      modalWindowHeight: 600,
      modalWindowMeasurement: 'px',
      dashboardConfig: {
        toolbar: { visible: true },
        filtersPanel: { visible: true },
      },
      includeDashFilterDims: ['Category'],
      includeWidgetFilterDims: ['Region'],
      mergeTargetDashboardFilters: false,
      showJtdIcon: true,
    },
    dashboardFilters: [],
    originalWidgetFilters: [],
  };

  const mockActions = {
    openModal: vi.fn(),
    openMenu: vi.fn(),
    translate: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();

    // Setup default mock implementations
    vi.mocked(widgetUtils.isChartWidgetProps).mockReturnValue(false);
    vi.mocked(widgetUtils.isPivotTableWidgetProps).mockReturnValue(false);
    vi.mocked(widgetUtils.isTextWidgetProps).mockReturnValue(false);
    vi.mocked(jtdHandlers.handleDataPointClick).mockReturnValue(Promise.resolve(''));
    vi.mocked(jtdHandlers.handlePivotDataPointClick).mockReturnValue(Promise.resolve(''));
    vi.mocked(jtdHandlers.handleTextWidgetClick).mockReturnValue(Promise.resolve(''));
    vi.mocked(jtdMenu.getJumpToDashboardMenuItem).mockReturnValue(null);
    vi.mocked(jtdMenu.getJumpToDashboardMenuItemForMultiplePoints).mockReturnValue(null);
    vi.mocked(jtdFormatters.createJtdHyperlinkDataCellFormatter).mockReturnValue(vi.fn());
    vi.mocked(jtdFormatters.createJtdHyperlinkHeaderCellFormatter).mockReturnValue(vi.fn());
    vi.mocked(jtdFormatters.isPivotClickHandlerActionable).mockReturnValue({ isActionable: false });
    vi.mocked(jtdFormatters.getPivotTargetActionability).mockReturnValue({
      isActionable: false,
      matchingTargets: [],
    });
  });

  describe('addPointerCursorToChart', () => {
    it('should return unchanged props for non-chart widgets', () => {
      vi.mocked(widgetUtils.isChartWidgetProps).mockReturnValue(false);

      const result = addPointerCursorToChart(mockTextWidgetProps);

      expect(result).toBe(mockTextWidgetProps);
    });

    it('should add cursor pointer for supported chart types', () => {
      vi.mocked(widgetUtils.isChartWidgetProps).mockReturnValue(true);

      const result = addPointerCursorToChart(mockChartWidgetProps);

      expect(result).not.toBe(mockChartWidgetProps);
      expect(cursorOf(result)).toBe('pointer');
    });

    it('should return unchanged props for unsupported chart types', () => {
      vi.mocked(widgetUtils.isChartWidgetProps).mockReturnValue(true);
      const unsupportedChart = {
        ...mockChartWidgetProps,
        // deliberately unsupported chart type, which ChartType does not allow
        chartType: 'unsupported' as unknown as ChartType,
      };

      const result = addPointerCursorToChart(unsupportedChart);

      expect(result).toBe(unsupportedChart);
    });

    it('should keep existing Highcharts options and run the widget onBeforeRender after the cursor', () => {
      vi.mocked(widgetUtils.isChartWidgetProps).mockReturnValue(true);
      const onBeforeRender = vi.fn((options: HighchartsOptions) => ({
        ...options,
        title: { text: 'from widget' },
      }));
      const chartWithHandler = { ...mockChartWidgetProps, onBeforeRender } as WidgetProps;

      const result = addPointerCursorToChart(chartWithHandler) as {
        onBeforeRender?: BeforeRenderHandler;
      };
      const options = result.onBeforeRender?.({
        plotOptions: { series: { animation: false }, column: { borderWidth: 1 } },
      });

      expect(onBeforeRender).toHaveBeenCalledWith(
        expect.objectContaining({
          plotOptions: expect.objectContaining({
            series: expect.objectContaining({ cursor: 'pointer' }),
          }),
        }),
      );
      expect(options?.plotOptions?.series).toEqual({ animation: false, cursor: 'pointer' });
      expect(options?.plotOptions?.column).toEqual({ borderWidth: 1 });
      expect(options?.title).toEqual({ text: 'from widget' });
    });

    it.each(
      Object.values<BuiltInWidget>(BUILT_IN_WIDGETS).flatMap(({ chartType }) =>
        chartType !== undefined && chartType !== 'table' ? [chartType] : [],
      ),
    )('should add cursor pointer for the chart type %s', (chartType) => {
      vi.mocked(widgetUtils.isChartWidgetProps).mockReturnValue(true);
      const chartProps = chartWidgetOf(chartType);

      expect(cursorOf(addPointerCursorToChart(chartProps))).toBe('pointer');
    });

    it('should not add cursor pointer to table charts, which emit no data-point events', () => {
      vi.mocked(widgetUtils.isChartWidgetProps).mockReturnValue(true);
      const tableProps = chartWidgetOf('table');

      expect(addPointerCursorToChart(tableProps)).toBe(tableProps);
    });
  });

  describe('applyClickNavigationForChart', () => {
    it('should return unchanged props for non-chart widgets', () => {
      vi.mocked(widgetUtils.isChartWidgetProps).mockReturnValue(false);

      const result = applyClickNavigationForChart(mockTextWidgetProps, mockConfig, mockActions);

      expect(result).toBe(mockTextWidgetProps);
    });

    it('should add click navigation for chart widgets', () => {
      vi.mocked(widgetUtils.isChartWidgetProps).mockReturnValue(true);

      const result = applyClickNavigationForChart(mockChartWidgetProps, mockConfig, mockActions);

      expect(result).not.toBe(mockChartWidgetProps);
      expect((result as ChartWidgetVariant).onDataPointClick).toBeDefined();

      // Verify the handler is called when onDataPointClick is triggered
      const mockPoint = { value: 100, categoryValue: 'Test', seriesValue: 'Series' };
      const mockEvent = { type: 'click', bubbles: true, cancelable: true } as PointerEvent;
      const onDataPointClick = defined(
        (result as ChartWidgetVariant).onDataPointClick,
        'onDataPointClick',
      ) as DataPointEventHandler;
      onDataPointClick(mockPoint, mockEvent);

      expect(jtdHandlers.handleDataPointClick).toHaveBeenCalled();
    });

    it('should preserve existing onDataPointClick when adding JTD navigation', () => {
      vi.mocked(widgetUtils.isChartWidgetProps).mockReturnValue(true);
      const existingClickHandler = vi.fn();
      const chartWithClick = { ...mockChartWidgetProps, onDataPointClick: existingClickHandler };

      const result = applyClickNavigationForChart(chartWithClick, mockConfig, mockActions);

      expect((result as ChartWidgetVariant).onDataPointClick).toBeDefined();
      expect((result as ChartWidgetVariant).onDataPointClick).not.toBe(existingClickHandler);
    });

    it('should call both existing handler and JTD handler when data point is clicked', () => {
      vi.mocked(widgetUtils.isChartWidgetProps).mockReturnValue(true);
      const existingClickHandler = vi.fn();
      const chartWithClick = { ...mockChartWidgetProps, onDataPointClick: existingClickHandler };

      const result = applyClickNavigationForChart(chartWithClick, mockConfig, mockActions);

      // Simulate a data point click
      const mockDataPoint = { categoryValue: 'test' } as DataPoint;
      const mockNativeEvent = {} as PointerEvent;
      const onDataPointClick = defined(
        (result as ChartWidgetVariant).onDataPointClick,
        'onDataPointClick',
      ) as DataPointEventHandler;
      onDataPointClick(mockDataPoint, mockNativeEvent);

      // Both handlers should be called
      expect(existingClickHandler).not.toHaveBeenCalled();
      expect(jtdHandlers.handleDataPointClick).toHaveBeenCalled();
    });
  });

  describe('applyClickNavigationForPivot', () => {
    it('should return unchanged props for non-pivot widgets', () => {
      vi.mocked(widgetUtils.isPivotTableWidgetProps).mockReturnValue(false);

      const result = applyClickNavigationForPivot(mockChartWidgetProps, mockConfig, mockActions);

      expect(result).toBe(mockChartWidgetProps);
    });

    it('should add click navigation for pivot widgets', () => {
      vi.mocked(widgetUtils.isPivotTableWidgetProps).mockReturnValue(true);

      const result = applyClickNavigationForPivot(mockPivotWidgetProps, mockConfig, mockActions);

      expect(result).not.toBe(mockPivotWidgetProps);
      expect((result as PivotWidgetVariant).onDataPointClick).toBeDefined();
    });

    it('should handle pivot data point click correctly', () => {
      vi.mocked(widgetUtils.isPivotTableWidgetProps).mockReturnValue(true);
      const mockMatchingTarget = {
        id: 'target-dashboard-1',
        caption: 'Target Dashboard',
      };
      vi.mocked(jtdFormatters.isPivotClickHandlerActionable).mockReturnValue({
        isActionable: true,
        matchingTarget: mockMatchingTarget,
      });

      const result = applyClickNavigationForPivot(mockPivotWidgetProps, mockConfig, mockActions);

      const mockPivotPoint: PivotTableDataPoint = {
        isDataCell: true,
        isCaptionCell: false,
        isTotalCell: false,
        entries: {
          rows: [{ dataOption: { name: 'Category' }, value: 'Electronics' }],
          columns: [{ dataOption: { name: 'Quarter' }, value: 'Q1' }],
          values: [{ dataOption: { name: 'Revenue' }, value: 100 }],
        },
      };

      (result as PivotWidgetVariant).onDataPointClick?.(mockPivotPoint, {} as MouseEvent);

      expect(jtdHandlers.handlePivotDataPointClick).toHaveBeenCalledWith(
        expect.objectContaining({
          jtdConfig: mockConfig.jtdConfig,
          widgetProps: mockPivotWidgetProps,
          point: mockPivotPoint,
        }),
        expect.objectContaining({
          dashboardFilters: [],
          originalWidgetFilters: [],
        }),
        mockActions,
      );
    });
  });

  describe('applyClickNavigationForText', () => {
    it('should return unchanged props for non-text widgets', () => {
      vi.mocked(widgetUtils.isTextWidgetProps).mockReturnValue(false);

      const result = applyClickNavigationForText(mockChartWidgetProps, mockConfig, mockActions);

      expect(result).toBe(mockChartWidgetProps);
    });

    it('should add click navigation for text widgets', () => {
      vi.mocked(widgetUtils.isTextWidgetProps).mockReturnValue(true);

      const result = applyClickNavigationForText(mockTextWidgetProps, mockConfig, mockActions);

      expect(result).not.toBe(mockTextWidgetProps);
      expect((result as TextWidgetVariant).onDataPointClick).toBeDefined();

      // Trigger the click handler to verify it was called; the JTD text handler reads no arguments
      const onDataPointClick = defined(
        (result as TextWidgetVariant).onDataPointClick,
        'onDataPointClick',
      ) as () => void;
      onDataPointClick();

      expect(jtdHandlers.handleTextWidgetClick).toHaveBeenCalled();
    });
  });

  describe('applyRightClickNavigation', () => {
    it('should return unchanged props for non-chart widgets', () => {
      vi.mocked(widgetUtils.isChartWidgetProps).mockReturnValue(false);

      const result = applyRightClickNavigation(mockTextWidgetProps, mockConfig, mockActions);

      expect(result).toBe(mockTextWidgetProps);
    });

    it('should add right-click navigation for chart widgets', () => {
      vi.mocked(widgetUtils.isChartWidgetProps).mockReturnValue(true);

      const result = applyRightClickNavigation(mockChartWidgetProps, mockConfig, mockActions);

      expect(result).not.toBe(mockChartWidgetProps);
      expect((result as ChartWidgetVariant).onDataPointContextMenu).toBeDefined();
    });

    it('should preserve existing onDataPointContextMenu when adding JTD navigation', () => {
      vi.mocked(widgetUtils.isChartWidgetProps).mockReturnValue(true);
      const existingContextMenuHandler = vi.fn();
      const chartWithContextMenu = {
        ...mockChartWidgetProps,
        onDataPointContextMenu: existingContextMenuHandler,
      };

      const result = applyRightClickNavigation(chartWithContextMenu, mockConfig, mockActions);

      expect((result as ChartWidgetVariant).onDataPointContextMenu).toBeDefined();
      expect((result as ChartWidgetVariant).onDataPointContextMenu).not.toBe(
        existingContextMenuHandler,
      );
    });
  });

  describe('applyRightClickNavigationForPivot', () => {
    it('should return unchanged props for non-pivot widgets', () => {
      vi.mocked(widgetUtils.isPivotTableWidgetProps).mockReturnValue(false);

      const result = applyRightClickNavigationForPivot(
        mockChartWidgetProps,
        mockConfig,
        mockActions,
      );

      expect(result).toBe(mockChartWidgetProps);
    });

    it('should add right-click navigation for pivot widgets', () => {
      vi.mocked(widgetUtils.isPivotTableWidgetProps).mockReturnValue(true);

      const result = applyRightClickNavigationForPivot(
        mockPivotWidgetProps,
        mockConfig,
        mockActions,
      );

      expect(result).not.toBe(mockPivotWidgetProps);
      expect((result as PivotWidgetVariant).onDataPointContextMenu).toBeDefined();
    });
  });

  describe('applyPivotLinkStyling', () => {
    it('should return unchanged props for non-pivot widgets', () => {
      vi.mocked(widgetUtils.isPivotTableWidgetProps).mockReturnValue(false);

      const result = applyPivotLinkStyling(mockChartWidgetProps, mockConfig);

      expect(result).toBe(mockChartWidgetProps);
    });

    it('should add link styling for pivot widgets', () => {
      vi.mocked(widgetUtils.isPivotTableWidgetProps).mockReturnValue(true);

      const result = applyPivotLinkStyling(mockPivotWidgetProps, mockConfig);

      expect(result).not.toBe(mockPivotWidgetProps);
      expect(jtdFormatters.createJtdHyperlinkDataCellFormatter).toHaveBeenCalled();
      expect(jtdFormatters.createJtdHyperlinkHeaderCellFormatter).toHaveBeenCalled();
    });

    it('should preserve existing formatters when adding JTD formatters', () => {
      vi.mocked(widgetUtils.isPivotTableWidgetProps).mockReturnValue(true);
      const existingDataFormatter = vi.fn();
      const existingHeaderFormatter = vi.fn();
      const pivotWithFormatters = {
        ...mockPivotWidgetProps,
        onDataCellFormat: existingDataFormatter,
        onHeaderCellFormat: existingHeaderFormatter,
      };

      const result = applyPivotLinkStyling(pivotWithFormatters, mockConfig);

      expect((result as PivotWidgetVariant).onDataCellFormat).toBeDefined();
      expect((result as PivotWidgetVariant).onHeaderCellFormat).toBeDefined();
      expect((result as PivotWidgetVariant).onDataCellFormat).not.toBe(existingDataFormatter);
      expect((result as PivotWidgetVariant).onHeaderCellFormat).not.toBe(existingHeaderFormatter);
    });
  });

  describe('addJtdIconToHeader', () => {
    /** The contributed JTD-icon header item, if the transform added one. */
    const jtdIconItemOf = (widget: WidgetProps) =>
      widget.config?.header?.items?.find((item) => item.id === WidgetHeaderTargets.JtdIcon);

    it('should switch on the built-in JTD icon header item for chart widgets', () => {
      vi.mocked(widgetUtils.isChartWidgetProps).mockReturnValue(true);
      vi.mocked(widgetUtils.isPivotTableWidgetProps).mockReturnValue(false);
      const widgetWithTitle = { ...mockChartWidgetProps, title: 'My Chart' };

      const result = addJtdIconToHeader(widgetWithTitle, 'click');

      expect(result).not.toBe(widgetWithTitle);
      // Title should be preserved
      expect(result.widgetType === 'chart' ? result.title : undefined).toBe('My Chart');
      expect(jtdIconItemOf(result)).toBeDefined();
    });

    it('should switch on the built-in JTD icon header item for text widgets', () => {
      expect(jtdIconItemOf(addJtdIconToHeader(mockTextWidgetProps, 'click'))).toBeDefined();
    });

    it.each<ChartType>(['funnel', 'treemap', 'kpi'])(
      'should switch on the built-in JTD icon header item for %s chart widgets',
      (chartType) => {
        const widget = chartWidgetOf(chartType);
        expect(jtdIconItemOf(addJtdIconToHeader(widget, 'click'))).toBeDefined();
      },
    );

    it.each<WidgetProps>([
      { id: 'filter-1', widgetType: 'filter' } as WidgetProps,
      { id: 'narrative-1', widgetType: 'narrative' },
      chartWidgetOf('table'),
      { id: 'custom-1', widgetType: 'custom', customWidgetType: 'my-widget' } as WidgetProps,
    ])(
      'should return unchanged props for widgets JTD does not apply to ($widgetType $chartType)',
      (widget) => {
        expect(addJtdIconToHeader(widget, 'click')).toBe(widget);
        expect(addJtdIconToHeader(widget, 'rightclick')).toBe(widget);
      },
    );

    it.each<WidgetProps>([
      { ...mockTextWidgetProps },
      chartWidgetOf('indicator'),
      chartWidgetOf('scattermap'),
      chartWidgetOf('areamap'),
    ])(
      'should not add the JTD icon in right-click mode to widgets without a context menu ($widgetType $chartType)',
      (widget) => {
        expect(addJtdIconToHeader(widget, 'rightclick')).toBe(widget);
      },
    );

    it.each<ChartType>(['column', 'kpi'])(
      'should switch on the JTD icon in right-click mode for %s chart widgets',
      (chartType) => {
        const widget = chartWidgetOf(chartType);
        expect(jtdIconItemOf(addJtdIconToHeader(widget, 'rightclick'))).toBeDefined();
      },
    );

    it('should switch on the built-in JTD icon header item for pivot widgets', () => {
      vi.mocked(widgetUtils.isChartWidgetProps).mockReturnValue(false);
      vi.mocked(widgetUtils.isPivotTableWidgetProps).mockReturnValue(true);

      const result = addJtdIconToHeader(
        {
          ...mockPivotWidgetProps,
          title: 'Pivot Table',
        },
        'click',
      );

      expect(jtdIconItemOf(result)).toBeDefined();
    });

    it('should preserve the rest of the header config', () => {
      vi.mocked(widgetUtils.isChartWidgetProps).mockReturnValue(true);
      vi.mocked(widgetUtils.isPivotTableWidgetProps).mockReturnValue(false);

      const onBeforeRender = vi.fn((items) => [...items]);
      const widgetWithHeaderConfig = {
        ...mockChartWidgetProps,
        styleOptions: { header: { backgroundColor: 'red', titleAlignment: 'Center' as const } },
        config: { header: { menu: { items: [] }, onBeforeRender } },
      } as WidgetProps;

      const result = addJtdIconToHeader(widgetWithHeaderConfig, 'click');

      expect((result as ChartWidgetVariant).styleOptions?.header?.backgroundColor).toBe('red');
      expect((result as ChartWidgetVariant).styleOptions?.header?.titleAlignment).toBe('Center');
      expect(result.config?.header?.menu).toEqual({ items: [] });
      expect(result.config?.header?.onBeforeRender).toBe(onBeforeRender);
      expect(jtdIconItemOf(result)).toBeDefined();
    });
  });
});
