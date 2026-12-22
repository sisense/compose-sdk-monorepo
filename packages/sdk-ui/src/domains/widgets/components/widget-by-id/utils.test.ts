import type { Filter, Jaql } from '@sisense/sdk-data';

import { applyWidgetFiltersToRelations } from '@/shared/utils/filter-relations.js';

import type { CommonWidgetProps } from '../common-widget/types.js';
import type { WidgetProps, WidgetType } from '../widget/types.js';
import { lineChartWidgetDTO } from './__mocks__/line-chart-widget-dto.js';
import { textWidgetDTO } from './__mocks__/text-widget-dto.js';
import type { PanelItem } from './types.js';
import {
  getFilterRelationsFromJaql,
  getFusionWidgetType,
  getRootPanelItem,
  getWidgetType,
  isCustomWidget,
  isCustomWidgetFusionWidget,
  isCustomWidgetProps,
  isNarrativeFusionWidget,
  isNarrativeWidgetProps,
  isSupportedWidgetType,
  isTextWidgetDtoStyle,
  mergeFilters,
  registerDataPointClickHandler,
  registerDataPointContextMenuHandler,
  registerDataPointsSelectedHandler,
} from './utils.js';

/** Partial widget props holding only what the register functions read and set. */
type HandlerTestDouble = {
  widgetType: WidgetType;
  onDataPointClick?: () => void;
  onDataPointContextMenu?: () => void;
  onDataPointsSelected?: () => void;
};

/**
 * Reads a handler test double as widget props. It lacks the props a real widget requires, so the
 * types do not overlap; the register functions read only its widget type and handlers.
 */
function asWidgetProps(double: HandlerTestDouble): WidgetProps {
  return double as unknown as WidgetProps;
}

const mockFilter1 = {
  config: {
    guid: 'mockFilter1',
  },
  attribute: {
    expression: 'mockExpression1',
  },
  jaql: () => ({
    jaql: 'mockJaql1',
  }),
} as Filter;
const mockFilter2 = {
  config: {
    guid: 'mockFilter2',
  },
  attribute: {
    expression: 'mockExpression2',
  },
  jaql: () => ({
    jaql: 'mockJaql2',
  }),
} as Filter;
const mockFilter3 = {
  config: {
    guid: 'mockFilter3',
  },
  attribute: {
    expression: 'mockExpression3',
  },
  jaql: () => ({
    jaql: 'mockJaql3',
  }),
} as Filter;
const mockFilter4 = {
  config: {
    guid: 'mockFilter4',
  },
  attribute: {
    expression: 'mockExpression4',
  },
  jaql: () => ({
    jaql: 'mockJaql4',
  }),
} as Filter;
describe('widget-by-id utils', () => {
  describe('getRootPanelItem', () => {
    const mockPanelItem = { jaql: 'mockJaql' as unknown as Jaql } as PanelItem;

    it('should return panel item if only one item exist', () => {
      expect(getRootPanelItem(mockPanelItem)).toEqual(mockPanelItem);
    });

    it('should return root panel item', () => {
      const mockPanel = {
        parent: {
          parent: mockPanelItem,
        },
      } as PanelItem;
      expect(getRootPanelItem(mockPanel)).toEqual(mockPanelItem);
    });
  });

  describe('mergeFilters', () => {
    it('should merge filters in correct order', () => {
      const filters1 = [mockFilter1, mockFilter2];
      const filters2 = [mockFilter3, mockFilter4];
      expect(mergeFilters(filters1, filters2)).toEqual([
        mockFilter1,
        mockFilter2,
        mockFilter3,
        mockFilter4,
      ]);
    });

    it('should skip duplicate filters', () => {
      const filters1 = [mockFilter1, mockFilter2];
      const filters2 = [mockFilter2, mockFilter1, mockFilter3];
      expect(mergeFilters(filters2, filters1)).toEqual([mockFilter2, mockFilter1, mockFilter3]);
    });
  });

  describe('getFilterRelationsFromJaql', () => {
    const incomingFilterRelationsJaql = {
      operator: 'AND' as const,
      left: { instanceid: mockFilter1.config.guid },
      right: {
        operator: 'OR' as const,
        left: { instanceid: mockFilter2.config.guid },
        right: {
          operator: 'OR' as const,
          left: { instanceid: mockFilter3.config.guid },
          right: { instanceid: mockFilter4.config.guid },
        },
      },
    };
    const expectedFilterRelations = {
      operator: 'AND' as const,
      left: mockFilter1,
      right: {
        operator: 'OR' as const,
        left: mockFilter2,
        right: {
          operator: 'OR' as const,
          left: mockFilter3,
          right: mockFilter4,
        },
      },
    };

    it('should return filters if relations are undefined', () => {
      const filters = [mockFilter1, mockFilter2];
      expect(getFilterRelationsFromJaql(filters, [], undefined)).toEqual(filters);
    });

    it('should replace filter relations nodes with filters', () => {
      const filters = [mockFilter1, mockFilter2, mockFilter3, mockFilter4];
      expect(getFilterRelationsFromJaql(filters, [], incomingFilterRelationsJaql)).toEqual(
        expectedFilterRelations,
      );
    });

    it('should throw an error if filter relations contain unknown filter', () => {
      const filters = [mockFilter1, mockFilter2];
      expect(() => getFilterRelationsFromJaql(filters, [], incomingFilterRelationsJaql)).toThrow();
    });

    it('should return filters if filter relations and highlights exist', () => {
      const filters = [mockFilter1, mockFilter2];
      const highlights = [mockFilter3, mockFilter4];
      expect(getFilterRelationsFromJaql(filters, highlights, incomingFilterRelationsJaql)).toEqual(
        filters,
      );
    });
  });

  describe('applyWidgetFiltersToRelations', () => {
    const mockDimFilter = {
      config: { guid: 'dimGuid' },
      attribute: {
        expression: 'dimExpression',
      },
      jaql: () => ({
        jaql: {},
      }),
    } as Filter;
    const mockSameDimFilter = {
      config: { guid: 'sameDimGuid' },
      attribute: {
        expression: 'dimExpression',
      },
      jaql: () => ({
        jaql: {},
      }),
    } as Filter;
    const filterRelationsJaql = {
      operator: 'OR' as const,
      left: { instanceid: mockFilter1.config.guid },
      right: { instanceid: mockDimFilter.config.guid },
    };

    const replacedRelaationsJaql = {
      ...filterRelationsJaql,
      right: { instanceid: mockSameDimFilter.config.guid },
    };

    it('should return undefined if relations are not defined', () => {
      const updatedFilterRelations = applyWidgetFiltersToRelations([], [mockFilter1], undefined);
      expect(updatedFilterRelations).toBeUndefined();
    });

    it('should return relations unchanged if widget filters are not provided', () => {
      const updatedFilterRelations = applyWidgetFiltersToRelations(
        undefined as unknown as Filter[],
        [mockFilter1],
        filterRelationsJaql,
      );
      expect(updatedFilterRelations).toStrictEqual(filterRelationsJaql);
    });

    it('should return relations unchanged if there are no widget filters', () => {
      const updatedFilterRelations = applyWidgetFiltersToRelations(
        [] as Filter[],
        [mockFilter1],
        filterRelationsJaql,
      );
      expect(updatedFilterRelations).toStrictEqual(filterRelationsJaql);
    });

    it('should replace dashboard filter with widget filter for same dimension', () => {
      const updatedFilterRelations = applyWidgetFiltersToRelations(
        [mockSameDimFilter],
        [mockFilter1, mockDimFilter],
        filterRelationsJaql,
      );
      expect(updatedFilterRelations).toStrictEqual(replacedRelaationsJaql);
    });

    it('should not replace any filters with different dimensions', () => {
      const updatedFilterRelations = applyWidgetFiltersToRelations(
        [mockFilter2],
        [mockFilter1, mockDimFilter],
        filterRelationsJaql,
      );
      expect(updatedFilterRelations).toStrictEqual(filterRelationsJaql);
    });
  });

  describe('isTextWidgetDtoStyle', () => {
    it('should return true if widget is a TextWidget style', () => {
      expect(isTextWidgetDtoStyle(textWidgetDTO.style)).toBe(true);
    });

    it('should return false if widget type is not a TextWidget style', () => {
      expect(isTextWidgetDtoStyle(lineChartWidgetDTO.style)).toBe(false);
    });
  });

  describe('getFusionWidgetType', () => {
    it('should return "custom" for custom widget type', () => {
      expect(getFusionWidgetType('custom')).toBe('custom');
    });

    it('should return "pivot2" for pivot widget type', () => {
      expect(getFusionWidgetType('pivot')).toBe('pivot2');
    });

    it('should return "richtexteditor" for text widget type', () => {
      expect(getFusionWidgetType('text')).toBe('richtexteditor');
    });

    it('should return fusion widget type for chart widget type', () => {
      expect(getFusionWidgetType('chart', 'line')).toBe('chart/line');
    });

    it('should return "filter" for filter widget type, the inverse of getWidgetType', () => {
      expect(getFusionWidgetType('filter')).toBe('filter');
      expect(getWidgetType(getFusionWidgetType('filter'))).toBe('filter');
    });

    it('should throw error for unsupported widget type', () => {
      expect(() => getFusionWidgetType('unsupported' as unknown as WidgetType)).toThrow();
    });

    it('maps the official tabber plugin and passes other custom widget types through', () => {
      expect(getFusionWidgetType('custom', undefined, 'tabber-buttons')).toBe('WidgetsTabber');
      expect(getFusionWidgetType('custom', undefined, 'my-plugin')).toBe('my-plugin');
    });

    it('throws when a chart widget has no chart type', () => {
      expect(() => getFusionWidgetType('chart')).toThrow(
        'chartType is required for chart widget type',
      );
    });
  });

  describe('getWidgetType', () => {
    it('should return "custom" for "custom" fusion widget type', () => {
      expect(getWidgetType('custom')).toBe('custom');
    });

    it('should return "pivot" for "pivot" or "pivot2" fusion widget type', () => {
      expect(getWidgetType('pivot')).toBe('pivot');
      expect(getWidgetType('pivot2')).toBe('pivot');
    });

    it('should return "text" for "richtexteditor" fusion widget type', () => {
      expect(getWidgetType('richtexteditor')).toBe('text');
    });

    it('should return "chart" for chart fusion widget types', () => {
      expect(getWidgetType('chart/line')).toBe('chart');
      expect(getWidgetType('indicator')).toBe('chart');
    });

    it('reads filter, narrative and table aliases', () => {
      expect(getWidgetType('filter')).toBe('filter');
      expect(getWidgetType('dashboardnarrative')).toBe('narrative');
      expect(getWidgetType('tablewidgetagg')).toBe('chart');
    });

    it('reads unknown fusion widget types as chart', () => {
      expect(getWidgetType('unknown-widget')).toBe('chart');
    });
  });

  describe('isCustomWidgetFusionWidget', () => {
    it('should return true if fusion widget type is "custom"', () => {
      expect(isCustomWidgetFusionWidget('custom')).toBe(true);
    });

    it('should return false if fusion widget type is not "custom"', () => {
      expect(isCustomWidgetFusionWidget('chart/line')).toBe(false);
    });
  });

  describe('isCustomWidget', () => {
    it('should return true if widget type is "custom"', () => {
      expect(isCustomWidget('custom')).toBe(true);
    });

    it('should return false if widget type is not "custom"', () => {
      expect(isCustomWidget('chart')).toBe(false);
    });
  });

  describe('isCustomWidgetProps', () => {
    it('should return true if widgetType is "custom"', () => {
      expect(isCustomWidgetProps({ widgetType: 'custom' } as CommonWidgetProps)).toBe(true);
    });

    it('should return false if widgetType is not "custom"', () => {
      expect(isCustomWidgetProps({ widgetType: 'chart' } as CommonWidgetProps)).toBe(false);
    });
  });

  describe('registerDataPointClickHandler', () => {
    it('should register handler for chart widget', () => {
      const widgetProps: HandlerTestDouble = { widgetType: 'chart' };
      const handler = vi.fn();
      registerDataPointClickHandler(asWidgetProps(widgetProps), handler);
      expect(widgetProps.onDataPointClick).toBeDefined();
      widgetProps.onDataPointClick?.();
      expect(handler).toHaveBeenCalled();
    });

    it('should register handler for pivot widget', () => {
      const widgetProps: HandlerTestDouble = { widgetType: 'pivot' };
      const handler = vi.fn();
      registerDataPointClickHandler(asWidgetProps(widgetProps), handler);
      expect(widgetProps.onDataPointClick).toBeDefined();
      widgetProps.onDataPointClick?.();
      expect(handler).toHaveBeenCalled();
    });

    it('should register handler for custom widget', () => {
      const widgetProps: HandlerTestDouble = { widgetType: 'custom' };
      const handler = vi.fn();
      registerDataPointClickHandler(asWidgetProps(widgetProps), handler);
      expect(widgetProps.onDataPointClick).toBeDefined();
      widgetProps.onDataPointClick?.();
      expect(handler).toHaveBeenCalled();
    });

    it('should combine handlers if one already exists', () => {
      const existingHandler = vi.fn();
      const widgetProps: HandlerTestDouble = {
        widgetType: 'chart',
        onDataPointClick: existingHandler,
      };
      const newHandler = vi.fn();
      registerDataPointClickHandler(asWidgetProps(widgetProps), newHandler);
      widgetProps.onDataPointClick?.();
      expect(existingHandler).toHaveBeenCalled();
      expect(newHandler).toHaveBeenCalled();
    });

    it('should not register handler for text widget', () => {
      const widgetProps: HandlerTestDouble = { widgetType: 'text' };
      const handler = vi.fn();
      registerDataPointClickHandler(asWidgetProps(widgetProps), handler);
      expect(widgetProps.onDataPointClick).toBeUndefined();
    });
  });

  describe('registerDataPointContextMenuHandler', () => {
    it('should register handler for chart widget', () => {
      const widgetProps: HandlerTestDouble = { widgetType: 'chart' };
      const handler = vi.fn();
      registerDataPointContextMenuHandler(asWidgetProps(widgetProps), handler);
      expect(widgetProps.onDataPointContextMenu).toBeDefined();
      widgetProps.onDataPointContextMenu?.();
      expect(handler).toHaveBeenCalled();
    });

    it('should register handler for pivot widget', () => {
      const widgetProps: HandlerTestDouble = { widgetType: 'pivot' };
      const handler = vi.fn();
      registerDataPointContextMenuHandler(asWidgetProps(widgetProps), handler);
      expect(widgetProps.onDataPointContextMenu).toBeDefined();
      widgetProps.onDataPointContextMenu?.();
      expect(handler).toHaveBeenCalled();
    });

    it('should register handler for custom widget', () => {
      const widgetProps: HandlerTestDouble = { widgetType: 'custom' };
      const handler = vi.fn();
      registerDataPointContextMenuHandler(asWidgetProps(widgetProps), handler);
      expect(widgetProps.onDataPointContextMenu).toBeDefined();
      widgetProps.onDataPointContextMenu?.();
      expect(handler).toHaveBeenCalled();
    });
  });

  describe('registerDataPointsSelectedHandler', () => {
    it('should register handler for chart widget', () => {
      const widgetProps: HandlerTestDouble = { widgetType: 'chart' };
      const handler = vi.fn();
      registerDataPointsSelectedHandler(asWidgetProps(widgetProps), handler);
      expect(widgetProps.onDataPointsSelected).toBeDefined();
      widgetProps.onDataPointsSelected?.();
      expect(handler).toHaveBeenCalled();
    });

    it('should not register handler for pivot widget', () => {
      const widgetProps: HandlerTestDouble = { widgetType: 'pivot' };
      const handler = vi.fn();
      registerDataPointsSelectedHandler(asWidgetProps(widgetProps), handler);
      expect(widgetProps.onDataPointsSelected).toBeUndefined();
    });
  });
});

describe('dashboard narrative widget type', () => {
  it('maps the Fusion type to the CSDK type and back', () => {
    expect(getWidgetType('dashboardnarrative')).toBe('narrative');
    expect(getFusionWidgetType('narrative')).toBe('dashboardnarrative');
  });

  it('is a supported first-class Fusion widget type, not a chart and not a custom widget', () => {
    expect(isSupportedWidgetType('dashboardnarrative')).toBe(true);
    expect(isNarrativeFusionWidget('dashboardnarrative')).toBe(true);
    expect(isNarrativeFusionWidget('chart/line')).toBe(false);
    expect(isCustomWidgetFusionWidget('dashboardnarrative')).toBe(false);
  });

  it('recognizes narrative widget props', () => {
    expect(isNarrativeWidgetProps({ widgetType: 'narrative' })).toBe(true);
    expect(
      isNarrativeWidgetProps({
        widgetType: 'text',
        styleOptions: { html: '', vAlign: 'valign-middle', bgColor: '#FFFFFF' },
      }),
    ).toBe(false);
  });
});
