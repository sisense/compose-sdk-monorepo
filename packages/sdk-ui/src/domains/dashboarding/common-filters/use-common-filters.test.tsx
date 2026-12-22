import { act, useState } from 'react';

import type { Filter, FilterRelations, MembersFilter } from '@sisense/sdk-data';
import {
  attributeFactory,
  filterFactory,
  isIncludeAllMembersFilter,
  measureFactory,
  MetadataTypes,
} from '@sisense/sdk-data';
import { fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';

import { defined } from '@/__test-helpers__/defined';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { ChartWidgetProps } from '@/domains/widgets/components/chart-widget/types';
import type { FilterWidgetProps } from '@/domains/widgets/components/filter-widget/types';
import {
  isChartWidgetProps,
  isFilterWidgetProps,
  isTextWidgetProps,
} from '@/domains/widgets/components/widget-by-id/utils';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { WidgetHeaderTargets } from '@/domains/widgets/shared/widget-header/widget-header-targets';
import { WIDGET_DEFINITION_REGISTRY_MISSING_MESSAGE } from '@/domains/widgets/widget-definitions';
import { OFFICIAL_PLUGIN_WIDGETS, TABBER_FUSION_TYPE } from '@/domains/widgets/widget-identity';
import type { MenuOptions } from '@/infra/contexts/menu-provider/types';
import {
  builtInWidgetProps,
  CLICK_ONLY_PLUGIN,
  createTestWidgetRegistry,
  customWidgetProps,
  DEFAULT_PLUGIN,
  MEMBERS_PLUGIN,
  NO_HIGHLIGHTS_PLUGIN,
  NO_INTERACTIONS_PLUGIN,
  STATIC_PLUGIN,
  withWidgetRegistry,
} from '@/infra/plugins/__test-helpers__/widget-abilities-registry';
import type { DataPointEventHandler, DataPointsEventHandler } from '@/props';
import { getFiltersArray } from '@/shared/utils/filter-relations';
import type { CartesianChartDataOptions, DataPoint, KpiDataPoint } from '@/types';

import { useCommonFilters } from './use-common-filters.js';

/**
 * Holds the filters the controlled hook reports, as the dashboard store does, so a change is
 * visible on the next render.
 */
function useControlledCommonFilters({
  initialFilters = [],
  openMenu,
  onBeforeMenuOpen,
  setFiltersFromSelection,
}: {
  initialFilters?: Filter[] | FilterRelations;
} & Omit<Parameters<typeof useCommonFilters>[0] & object, 'filters' | 'setFilters'> = {}) {
  const [filters, setFilters] = useState(initialFilters);
  return useCommonFilters({
    filters,
    setFilters,
    openMenu,
    onBeforeMenuOpen,
    setFiltersFromSelection,
  });
}

const renderUseCommonFilters = (props?: Parameters<typeof useControlledCommonFilters>[0]) =>
  renderHook(() => useControlledCommonFilters(props), {
    wrapper: withWidgetRegistry(createTestWidgetRegistry()),
  });

describe('useCommonFilters', () => {
  it('should initialize with initial filters', () => {
    const initialFilters = [filterFactory.members(DM.Commerce.AgeRange, ['0-18'])];
    const { result } = renderUseCommonFilters({ initialFilters });

    expect(result.current.filters).toEqual(initialFilters);
  });

  describe('setFilters()', () => {
    it('should set all filters', async () => {
      const { result } = renderUseCommonFilters();
      const newFilters = [filterFactory.members(DM.Commerce.Gender, ['Male'])];
      act(() => {
        result.current.setFilters(newFilters);
      });
      await waitFor(() => {
        expect(result.current.filters).toEqual(newFilters);
      });
    });
  });

  describe('addFilters()', () => {
    it('should add new filter', () => {
      const initialFilters = [filterFactory.members(DM.Commerce.AgeRange, ['0-18'])];
      const { result } = renderUseCommonFilters({ initialFilters });
      const newFilter = filterFactory.members(DM.Commerce.Gender, ['Male']);
      act(() => {
        result.current.addFilter(newFilter);
      });

      expect(result.current.filters).toEqual([...initialFilters, newFilter]);
    });

    it('should replace existing filter by a new one with the same dimension', () => {
      const initialFilters = [filterFactory.members(DM.Commerce.AgeRange, ['0-18'])];
      const { result } = renderUseCommonFilters({ initialFilters });
      const newFilter = filterFactory.members(DM.Commerce.AgeRange, ['19-24']);
      act(() => {
        result.current.addFilter(newFilter);
      });

      expect(result.current.filters).toEqual([newFilter]);
    });
  });

  /**
   * Helper function to get property from widget props
   */
  const getProperty = <K extends keyof ChartWidgetProps>(
    widget: WidgetProps,
    key: K,
  ): ChartWidgetProps[K] => {
    return isTextWidgetProps(widget)
      ? ((key === 'dataOptions' ? {} : []) as ChartWidgetProps[K])
      : // Dynamic property access across the widget-props union, read as chart-widget props.
        (widget as ChartWidgetProps)[key];
  };

  /**
   * Helper function to get data point related callback from chart widget props
   */
  const getChartDataPointHandler = <H extends DataPointEventHandler | DataPointsEventHandler>(
    widget: WidgetProps,
    key: 'onDataPointClick' | 'onDataPointsSelected',
  ): H | undefined => {
    // The chart-widget handler props are unions over chart types; the caller names the one it uses.
    return isChartWidgetProps(widget) ? (widget[key] as H | undefined) : undefined;
  };

  /**
   * Helper reading the "clear selection" built-in header item input off connected widget props.
   */
  const getClearSelectionButtonItem = (widget: WidgetProps) =>
    isChartWidgetProps(widget)
      ? widget.config?.header?.items?.find(
          (item) => item.id === WidgetHeaderTargets.ClearSelectionButton,
        )
      : undefined;

  describe('connectToWidgetProps()', () => {
    let widgetPropsMock: WidgetProps;
    beforeEach(() => {
      widgetPropsMock = {
        id: 'widget-1',
        widgetType: 'chart',
        chartType: 'column',
        dataOptions: {
          category: [DM.Commerce.AgeRange, DM.Commerce.Gender],
          value: [],
          breakBy: [],
        } as CartesianChartDataOptions,
        filters: [],
        highlights: [],
      };
    });

    const tableWidgetProps: WidgetProps = {
      id: 'table-widget-1',
      widgetType: 'chart',
      chartType: 'table',
      dataOptions: { columns: [DM.Commerce.AgeRange] },
      filters: [],
      highlights: [],
    };

    it('should connect common filters as highlights to widget props by default', () => {
      const initialFilters = [filterFactory.members(DM.Commerce.AgeRange, ['0-18'])];
      const { result } = renderUseCommonFilters({ initialFilters });
      const connectedWidget = result.current.connectToWidgetProps(widgetPropsMock);

      expect(getProperty(connectedWidget, 'highlights')).toEqual(initialFilters);
      expect(getProperty(connectedWidget, 'filters')).toEqual(
        getProperty(widgetPropsMock, 'filters'),
      );
    });

    it("should ignore 'Include all' filters as highlights", () => {
      const widgetPropsWithTwoCategories = {
        ...widgetPropsMock,
        dataOptions: {
          ...(getProperty(widgetPropsMock, 'dataOptions') as CartesianChartDataOptions),
          category: [DM.Commerce.AgeRange, DM.Commerce.Gender],
        },
      } as WidgetProps;
      const emptyIncludeAllFilter = filterFactory.members(DM.Commerce.Gender, []);
      const meaningfulFilter = filterFactory.members(DM.Commerce.AgeRange, ['0-18']);
      const { result } = renderUseCommonFilters({
        initialFilters: [emptyIncludeAllFilter, meaningfulFilter],
      });
      const connectedWidget = result.current.connectToWidgetProps(widgetPropsWithTwoCategories);

      expect(getProperty(connectedWidget, 'highlights')).toEqual([meaningfulFilter]);
      expect(getProperty(connectedWidget, 'filters')).toEqual([]);
    });

    it('should connect common filters as filters to table widget props by default', () => {
      const initialFilters = [filterFactory.members(DM.Commerce.AgeRange, ['0-18'])];
      const { result } = renderUseCommonFilters({ initialFilters });
      const connectedWidget = result.current.connectToWidgetProps({
        ...widgetPropsMock,
        widgetType: 'chart',
        chartType: 'table',
        dataOptions: {
          columns: [DM.Commerce.AgeRange],
        },
      } as WidgetProps);

      expect(getProperty(connectedWidget, 'highlights')).toEqual(
        getProperty(widgetPropsMock, 'highlights'),
      );
      expect(getProperty(connectedWidget, 'filters')).toEqual(initialFilters);
    });

    it("should apply filters (not highlights) to a table widget even when applyMode is 'highlight'", () => {
      const initialFilters = [filterFactory.members(DM.Commerce.AgeRange, ['0-18'])];
      const { result } = renderUseCommonFilters({ initialFilters });
      const connectedWidget = result.current.connectToWidgetProps(tableWidgetProps, {
        applyMode: 'highlight',
      });

      expect(getProperty(connectedWidget, 'highlights')).toEqual([]);
      expect(getProperty(connectedWidget, 'filters')).toEqual(initialFilters);
    });

    it('should force-apply background filters to a table widget', () => {
      const backgroundFilter = filterFactory.members(DM.Commerce.AgeRange, [
        '0-18',
        '19-24',
        '25-34',
      ]);
      const filter = filterFactory.members(DM.Commerce.AgeRange, ['0-18'], {
        guid: '123',
        backgroundFilter,
        disabled: true,
      });
      const { result } = renderUseCommonFilters({ initialFilters: [filter] });
      const connectedWidget = result.current.connectToWidgetProps(tableWidgetProps);

      expect(getProperty(connectedWidget, 'highlights')).toEqual([]);
      expect(getProperty(connectedWidget, 'filters')).toEqual([backgroundFilter]);
    });

    describe('pivot header filters', () => {
      const ownFilter = filterFactory.members(DM.Commerce.Condition, ['New']);
      const dashboardFilter = filterFactory.members(DM.Commerce.AgeRange, ['0-18']);
      const pivotProps = (props: object = {}) =>
        ({
          id: 'pivot-1',
          widgetType: 'pivot',
          dataOptions: { rows: [DM.Commerce.Condition], values: [] },
          filters: [ownFilter],
          ...props,
        } as WidgetProps);
      const widgetFiltersOf = (widget: WidgetProps) =>
        (widget as { widgetFilters?: Filter[] }).widgetFilters;
      const connect = (props: WidgetProps) =>
        renderUseCommonFilters({
          initialFilters: [dashboardFilter],
        }).result.current.connectToWidgetProps(props, { applyMode: 'filter' });

      it('gives a pivot that allows header filters its own filters as widgetFilters', () => {
        const connected = connect(pivotProps({ allowHeaderFilters: true }));

        expect(widgetFiltersOf(connected)).toEqual([ownFilter]);
        expect(getProperty(connected, 'filters')).toEqual([dashboardFilter, ownFilter]);
      });

      it('keeps the widgetFilters the host passes', () => {
        const hostFilters = [filterFactory.members(DM.Commerce.Gender, ['Male'])];
        const connected = connect(
          pivotProps({ allowHeaderFilters: true, widgetFilters: hostFilters }),
        );

        expect(widgetFiltersOf(connected)).toEqual(hostFilters);
      });

      it('turns header filters off on a pivot whose own filters are a relations tree', () => {
        const relations = filterFactory.logic.or(
          ownFilter,
          filterFactory.members(DM.Commerce.Gender, ['Male']),
        );
        const connected = connect(pivotProps({ allowHeaderFilters: true, filters: relations }));

        expect((connected as { allowHeaderFilters?: boolean }).allowHeaderFilters).toBe(false);
        expect(widgetFiltersOf(connected)).toBeUndefined();
      });

      it('sets no widgetFilters on a pivot without header filters', () => {
        expect(widgetFiltersOf(connect(pivotProps()))).toBeUndefined();
      });
    });

    it('should connect common filters as filters to widget props', () => {
      const initialFilters = [filterFactory.members(DM.Commerce.AgeRange, ['0-18'])];
      const { result } = renderUseCommonFilters({ initialFilters });
      const connectedWidget = result.current.connectToWidgetProps(widgetPropsMock, {
        applyMode: 'filter',
      });

      expect(getProperty(connectedWidget, 'filters')).toEqual(initialFilters);
      expect(getProperty(connectedWidget, 'highlights')).toEqual(
        getProperty(widgetPropsMock, 'highlights'),
      );
    });

    it("should keep the widget's own filter relations, ANDed with the common filters", () => {
      const conditionFilter = filterFactory.members(DM.Commerce.Condition, ['New']);
      const widgetRelations = filterFactory.logic.or(
        filterFactory.members(DM.Brand.Brand, ['Apple']),
        filterFactory.members(DM.Commerce.Cost, ['10']),
      );
      const { result } = renderUseCommonFilters({ initialFilters: [conditionFilter] });
      const connectedWidget = result.current.connectToWidgetProps(
        { ...tableWidgetProps, filters: widgetRelations },
        { applyMode: 'filter' },
      );

      expect(getProperty(connectedWidget, 'filters')).toMatchObject({
        operator: 'AND',
        left: conditionFilter,
        right: widgetRelations,
      });
    });

    it('should ignore connected filter by id', () => {
      const initialFilters = [
        filterFactory.members(DM.Commerce.AgeRange, ['0-18'], { guid: '123' }),
      ];
      const { result } = renderUseCommonFilters({ initialFilters });
      const connectedWidget = result.current.connectToWidgetProps(widgetPropsMock, {
        ignoreFilters: { ids: ['123'] },
      });

      expect(getProperty(connectedWidget, 'highlights')).toEqual(
        getProperty(widgetPropsMock, 'highlights'),
      );
      expect(getProperty(connectedWidget, 'filters')).toEqual(
        getProperty(widgetPropsMock, 'filters'),
      );
    });

    it('should ignore all connected filters', () => {
      const initialFilters = [
        filterFactory.members(DM.Commerce.AgeRange, ['0-18'], { guid: '123' }),
      ];
      const { result } = renderUseCommonFilters({ initialFilters });
      const connectedWidget = result.current.connectToWidgetProps(widgetPropsMock, {
        ignoreFilters: { all: true },
      });

      expect(getProperty(connectedWidget, 'highlights')).toEqual(
        getProperty(widgetPropsMock, 'highlights'),
      );
      expect(getProperty(connectedWidget, 'filters')).toEqual(
        getProperty(widgetPropsMock, 'filters'),
      );
    });

    it('should select new filter via connected onDataPointClick handler', () => {
      const initialFilters = [
        filterFactory.members(DM.Commerce.AgeRange, ['0-18'], { guid: '123' }),
      ];
      const { result } = renderUseCommonFilters({ initialFilters });
      let connectedWidget = result.current.connectToWidgetProps(widgetPropsMock, {
        shouldAffectFilters: true,
      });

      const onDataPointClickHandler = getChartDataPointHandler<DataPointEventHandler>(
        connectedWidget,
        'onDataPointClick',
      );

      expect(onDataPointClickHandler).toBeDefined();

      act(() => {
        onDataPointClickHandler?.(
          {
            entries: {
              category: [
                {
                  attribute: DM.Commerce.AgeRange,
                  value: '65+',
                },
              ],
            },
          } as DataPoint,
          {} as PointerEvent,
        );
      });
      // need to reconnect widget to get the latest changes
      connectedWidget = result.current.connectToWidgetProps(widgetPropsMock, {
        shouldAffectFilters: true,
      });

      expect((getProperty(connectedWidget, 'highlights')?.[0] as MembersFilter).members).toEqual([
        '65+',
      ]);
      expect(
        (getProperty(connectedWidget, 'highlights')?.[0] as MembersFilter).config.guid,
      ).toEqual(initialFilters[0].config.guid);
      expect(getProperty(connectedWidget, 'filters')).toEqual(
        getProperty(widgetPropsMock, 'filters'),
      );
    });

    it('hands the filters a selection gives to the selection setter, not to the common setter', () => {
      const initialFilters = [
        filterFactory.members(DM.Commerce.AgeRange, ['0-18'], { guid: '123' }),
      ];
      const setFiltersFromSelection = vi.fn();
      const { result } = renderUseCommonFilters({ initialFilters, setFiltersFromSelection });
      const connectedWidget = result.current.connectToWidgetProps(widgetPropsMock, {
        shouldAffectFilters: true,
      });
      const onDataPointClickHandler = getChartDataPointHandler<DataPointEventHandler>(
        connectedWidget,
        'onDataPointClick',
      );

      act(() => {
        onDataPointClickHandler?.(
          {
            entries: { category: [{ attribute: DM.Commerce.AgeRange, value: '65+' }] },
          } as DataPoint,
          {} as PointerEvent,
        );
      });

      expect(setFiltersFromSelection).toHaveBeenCalledOnce();
      // Nothing was applied: the dashboard decides what to do with it.
      expect(result.current.filters).toEqual(initialFilters);
    });

    it('creates a calculated-dimension cross-filter via connected onDataPointClick handler', () => {
      const cdAgeRange = attributeFactory.customFormula(
        'left([Age Range], 2)',
        'left([ageRange], 2)',
        { ageRange: DM.Commerce.AgeRange },
      );
      const cdWidgetProps = {
        ...widgetPropsMock,
        dataOptions: {
          ...(getProperty(widgetPropsMock, 'dataOptions') as CartesianChartDataOptions),
          category: [cdAgeRange],
        },
      } as WidgetProps;

      const { result } = renderUseCommonFilters();
      let connectedWidget = result.current.connectToWidgetProps(cdWidgetProps, {
        shouldAffectFilters: true,
      });

      const onDataPointClickHandler = getChartDataPointHandler<DataPointEventHandler>(
        connectedWidget,
        'onDataPointClick',
      );

      // A widget backed by a calculated dimension must still participate in cross-filtering,
      // so the click handler is registered.
      expect(onDataPointClickHandler).toBeDefined();

      act(() => {
        onDataPointClickHandler?.(
          {
            entries: {
              category: [{ dataOption: cdAgeRange, attribute: cdAgeRange, value: '65' }],
              value: [],
            },
          },
          {} as PointerEvent,
        );
      });
      // reconnect to observe the resulting filter state
      connectedWidget = result.current.connectToWidgetProps(cdWidgetProps, {
        shouldAffectFilters: true,
      });

      // Matches the widget's own dimension, so it applies as a highlight (like a regular field).
      const highlight = getProperty(connectedWidget, 'highlights')?.[0] as MembersFilter;
      expect(highlight.members).toEqual(['65']);
      // The created filter is a real calculated-dimension filter.
      expect(MetadataTypes.isCalculatedAttribute(highlight.attribute)).toBe(true);
      expect(highlight.attribute.expression).toEqual(cdAgeRange.expression);
      expect(highlight.jaql().jaql.type).toBe('calculated_dimension');
    });

    it('should select new filter via connected onDataPointsSelected handler', () => {
      const initialFilters = [
        filterFactory.members(DM.Commerce.AgeRange, ['0-18'], { guid: '123' }),
      ];

      // openMenu mock that automatically makes the selections
      const openMenu = (options: MenuOptions) => options.itemSections[1].items?.[0].onClick?.();

      const { result } = renderUseCommonFilters({ initialFilters, openMenu });
      let connectedWidget = result.current.connectToWidgetProps(widgetPropsMock, {
        shouldAffectFilters: true,
      });

      const onDataPointsSelectedHandler = getChartDataPointHandler<DataPointsEventHandler>(
        connectedWidget,
        'onDataPointsSelected',
      );

      expect(onDataPointsSelectedHandler).toBeDefined();

      act(() => {
        onDataPointsSelectedHandler?.(
          [
            {
              entries: {
                category: [
                  {
                    attribute: DM.Commerce.AgeRange,
                    value: '19-24',
                    displayValue: '19-24',
                  },
                ],
              },
            },
            {
              entries: {
                category: [
                  {
                    attribute: DM.Commerce.AgeRange,
                    value: '65+',
                    displayValue: '65+',
                  },
                ],
              },
            },
          ] as DataPoint[],
          {} as MouseEvent,
        );
      });
      connectedWidget = result.current.connectToWidgetProps(widgetPropsMock, {
        shouldAffectFilters: true,
      });

      expect((getProperty(connectedWidget, 'highlights')?.[0] as MembersFilter).members).toEqual([
        '19-24',
        '65+',
      ]);
      expect(
        (getProperty(connectedWidget, 'highlights')?.[0] as MembersFilter).config.guid,
      ).toEqual(initialFilters[0].config.guid);
      expect(getProperty(connectedWidget, 'filters')).toEqual(
        getProperty(widgetPropsMock, 'filters'),
      );
    });

    it('should select new filter via connected onDataPointContextMenu handler', () => {
      const initialFilters = [
        filterFactory.members(DM.Commerce.AgeRange, ['0-18'], { guid: '123' }),
      ];
      // openMenu mock that automatically makes the selections
      const openMenu = (options: MenuOptions) => options.itemSections[1].items?.[0].onClick?.();

      const { result } = renderUseCommonFilters({ initialFilters, openMenu });
      let connectedWidget = result.current.connectToWidgetProps(widgetPropsMock, {
        shouldAffectFilters: true,
      });

      const onDataPointContextMenuHandler = getProperty(
        connectedWidget,
        'onDataPointContextMenu',
      ) as DataPointEventHandler | undefined;

      expect(onDataPointContextMenuHandler).toBeDefined();

      act(() => {
        onDataPointContextMenuHandler?.(
          {
            entries: {
              category: [
                {
                  attribute: DM.Commerce.AgeRange,
                  value: '65+',
                  displayValue: '65+',
                },
              ],
            },
          } as DataPoint,
          {
            preventDefault: vi.fn(),
            stopPropagation: vi.fn(),
          } as unknown as PointerEvent,
        );
      });
      connectedWidget = result.current.connectToWidgetProps(widgetPropsMock, {
        shouldAffectFilters: true,
      });

      expect(
        (defined(getProperty(connectedWidget, 'highlights'), 'highlights')[0] as MembersFilter)
          .members,
      ).toEqual(['65+']);
      expect(
        (defined(getProperty(connectedWidget, 'highlights'), 'highlights')[0] as MembersFilter)
          .config.guid,
      ).toEqual(initialFilters[0].config.guid);
      expect(getProperty(connectedWidget, 'filters')).toEqual(
        getProperty(connectedWidget, 'filters'),
      );
    });

    it('should assign onBeforeMenuOpen to widget props', () => {
      const initialFilters = [
        filterFactory.members(DM.Commerce.AgeRange, ['0-18'], { guid: '123' }),
      ];
      // openMenu mock that automatically makes the selections
      const openMenu = (options: MenuOptions) => options.itemSections[1].items?.[0].onClick?.();

      const onBeforeMenuOpen = (options: MenuOptions) => options;

      const { result } = renderUseCommonFilters({ initialFilters, openMenu, onBeforeMenuOpen });
      const connectedWidget = result.current.connectToWidgetProps(widgetPropsMock, {
        shouldAffectFilters: true,
      });

      expect(connectedWidget.onBeforeMenuOpen).toBeDefined();
      expect(connectedWidget.onBeforeMenuOpen).toEqual(onBeforeMenuOpen);
    });

    it('should clear selected filters via the connected clear-selection input', async () => {
      const initialFilters = [
        filterFactory.members(DM.Commerce.AgeRange, ['0-18'], { guid: '123' }),
      ];
      const { result } = renderUseCommonFilters({ initialFilters });
      let connectedWidget = result.current.connectToWidgetProps(widgetPropsMock, {
        shouldAffectFilters: true,
      });

      const clearSelectionItem = getClearSelectionButtonItem(connectedWidget);

      expect(clearSelectionItem).toBeDefined();
      if (!clearSelectionItem) return;

      render(<>{clearSelectionItem.component({ size: { width: 28, height: 28 } })}</>);

      expect(await screen.findByText('commonFilter.clearSelectionButton')).toBeInTheDocument();

      fireEvent.click(screen.getByText('commonFilter.clearSelectionButton'));

      connectedWidget = result.current.connectToWidgetProps(widgetPropsMock, {
        shouldAffectFilters: true,
      });

      expect(getProperty(connectedWidget, 'highlights')).toEqual([]);
      expect(getProperty(connectedWidget, 'filters')).toEqual(
        getProperty(widgetPropsMock, 'filters'),
      );
    });

    it('should connect background filter as slice filters by default', () => {
      const backgroundFilter = filterFactory.members(DM.Commerce.AgeRange, [
        '0-18',
        '19-24',
        '25-34',
      ]);
      const initialFilters = [
        filterFactory.members(DM.Commerce.AgeRange, ['0-18'], { guid: '123', backgroundFilter }),
      ];
      const { result } = renderUseCommonFilters({ initialFilters });
      const connectedWidget = result.current.connectToWidgetProps(widgetPropsMock);

      expect(getProperty(connectedWidget, 'highlights')).toEqual(initialFilters);
      expect(getProperty(connectedWidget, 'filters')).toEqual([backgroundFilter]);
    });

    it('should connect filter without separate background filter if "filter" mode selected', () => {
      const backgroundFilter = filterFactory.members(DM.Commerce.AgeRange, [
        '0-18',
        '19-24',
        '25-34',
      ]);
      const initialFilters = [
        filterFactory.members(DM.Commerce.AgeRange, ['0-18'], { guid: '123', backgroundFilter }),
      ];
      const { result } = renderUseCommonFilters({ initialFilters });
      const connectedWidget = result.current.connectToWidgetProps(widgetPropsMock, {
        applyMode: 'filter',
      });

      expect(getProperty(connectedWidget, 'highlights')).toEqual(
        getProperty(widgetPropsMock, 'highlights'),
      );
      expect(getProperty(connectedWidget, 'filters')).toEqual(initialFilters);
    });

    it('should connect background filter even if containing filter is disabled', () => {
      const backgroundFilter = filterFactory.members(DM.Commerce.AgeRange, [
        '0-18',
        '19-24',
        '25-34',
      ]);
      const filter = filterFactory.members(DM.Commerce.AgeRange, ['0-18'], {
        guid: '123',
        backgroundFilter,
        disabled: true,
      });
      const initialFilters = [filter];
      const { result } = renderUseCommonFilters({ initialFilters });
      const connectedWidget = result.current.connectToWidgetProps(widgetPropsMock);

      expect(getProperty(connectedWidget, 'highlights')).toEqual(
        getProperty(widgetPropsMock, 'highlights'),
      );
      expect(getProperty(connectedWidget, 'filters')).toEqual([backgroundFilter]);
    });

    it('should connect background filter even if containing filter is ignored by "ignoreFilters" rules', () => {
      const backgroundFilter = filterFactory.members(DM.Commerce.AgeRange, [
        '0-18',
        '19-24',
        '25-34',
      ]);
      const filter = filterFactory.members(DM.Commerce.AgeRange, ['0-18'], {
        guid: '123',
        backgroundFilter,
      });
      const initialFilters = [filter];
      const { result } = renderUseCommonFilters({ initialFilters });
      const connectedWidget = result.current.connectToWidgetProps(widgetPropsMock, {
        ignoreFilters: { all: true },
      });

      expect(getProperty(connectedWidget, 'highlights')).toEqual(
        getProperty(widgetPropsMock, 'highlights'),
      );
      expect(getProperty(connectedWidget, 'filters')).toEqual([backgroundFilter]);
    });

    it('should select new filter with keeping background filter via connected onDataPointClick handler', () => {
      const backgroundFilter = filterFactory.members(DM.Commerce.AgeRange, [
        '0-18',
        '19-24',
        '25-34',
      ]);
      const filter = filterFactory.members(DM.Commerce.AgeRange, ['0-18'], {
        guid: '123',
        backgroundFilter,
      });
      const initialFilters = [filter];
      const { result } = renderUseCommonFilters({ initialFilters });
      let connectedWidget = result.current.connectToWidgetProps(widgetPropsMock, {
        shouldAffectFilters: true,
      });

      const onDataPointClickHandler = getChartDataPointHandler<DataPointEventHandler>(
        connectedWidget,
        'onDataPointClick',
      );

      expect(onDataPointClickHandler).toBeDefined();

      act(() => {
        onDataPointClickHandler?.(
          {
            entries: {
              category: [
                {
                  attribute: DM.Commerce.AgeRange,
                  value: '19-24',
                },
              ],
            },
          } as DataPoint,
          {} as PointerEvent,
        );
      });
      // need to reconnect widget to get the latest changes
      connectedWidget = result.current.connectToWidgetProps(widgetPropsMock, {
        shouldAffectFilters: true,
      });

      expect((getProperty(connectedWidget, 'highlights')?.[0] as MembersFilter).members).toEqual([
        '19-24',
      ]);
      expect(
        (getProperty(connectedWidget, 'highlights')?.[0] as MembersFilter).config.guid,
      ).toEqual(initialFilters[0].config.guid);
      expect(getProperty(connectedWidget, 'filters')).toEqual([backgroundFilter]);
    });

    it('should clear selected filters with keeping background filters via the connected clear-selection input', async () => {
      const backgroundFilter = filterFactory.members(DM.Commerce.AgeRange, [
        '0-18',
        '19-24',
        '25-34',
      ]);
      const filter = filterFactory.members(DM.Commerce.AgeRange, ['0-18'], {
        guid: '123',
        backgroundFilter,
      });
      const initialFilters = [filter];
      const { result } = renderUseCommonFilters({ initialFilters });
      let connectedWidget = result.current.connectToWidgetProps(widgetPropsMock, {
        shouldAffectFilters: true,
      });

      const clearSelectionItem = getClearSelectionButtonItem(connectedWidget);

      expect(clearSelectionItem).toBeDefined();
      if (!clearSelectionItem) return;

      render(<>{clearSelectionItem.component({ size: { width: 28, height: 28 } })}</>);

      expect(await screen.findByText('commonFilter.clearSelectionButton')).toBeInTheDocument();

      fireEvent.click(screen.getByText('commonFilter.clearSelectionButton'));

      connectedWidget = result.current.connectToWidgetProps(widgetPropsMock, {
        shouldAffectFilters: true,
      });

      expect(getProperty(connectedWidget, 'highlights')).toEqual([]);
      expect(getProperty(connectedWidget, 'filters')).toEqual([backgroundFilter]);
    });
  });

  describe('connectToWidgetProps() by widget abilities', () => {
    const selection = filterFactory.members(DM.Commerce.AgeRange, ['0-18'], { guid: 'sel' });
    const pluginDataOptions = { category: [{ column: DM.Commerce.AgeRange }], value: [] };
    const plugin = (customWidgetType: string) =>
      customWidgetProps(customWidgetType, { dataOptions: pluginDataOptions });
    const read = (widget: WidgetProps, key: string): unknown =>
      (widget as unknown as Record<string, unknown>)[key];
    const pointOn = (value: string): DataPoint => ({
      entries: {
        category: [
          { attribute: DM.Commerce.AgeRange, dataOption: { column: DM.Commerce.AgeRange }, value },
        ],
        value: [],
      },
    });
    // A point with no entry in the plugin's selection slot (`category`): the widget is a selection
    // source, but the point selects nothing.
    const pointWithNoSelection: DataPoint = { entries: { category: [], value: [] } };
    // The handlers under test never read the native event.
    const nativeEvent = <T,>(): T => ({} as T);

    it.each([
      ['text', builtInWidgetProps('text')],
      ['narrative', builtInWidgetProps('narrative')],
      ['a plugin declaring no data', plugin(STATIC_PLUGIN)],
    ])('returns %s untouched', (_name, widget) => {
      const { result } = renderUseCommonFilters({ initialFilters: [selection] });

      expect(result.current.connectToWidgetProps(widget)).toBe(widget);
    });

    it('returns the tabber untouched: no filters, highlights, menu hook or handlers', () => {
      const tabberType = OFFICIAL_PLUGIN_WIDGETS.find(
        ({ fusionType }) => fusionType === TABBER_FUSION_TYPE,
      )?.csdkType;
      expect(tabberType).toBeDefined();
      const tabber = customWidgetProps(tabberType ?? '', { dataOptions: pluginDataOptions });
      const { result } = renderUseCommonFilters({
        initialFilters: [selection],
        onBeforeMenuOpen: vi.fn(),
        openMenu: vi.fn(),
      });

      const connected = result.current.connectToWidgetProps(tabber, { shouldAffectFilters: true });

      expect(connected).toBe(tabber);
      expect(read(connected, 'filters')).toBeUndefined();
      expect(read(connected, 'highlights')).toBeUndefined();
      expect(connected.onBeforeMenuOpen).toBeUndefined();
      expect(read(connected, 'onDataPointClick')).toBeUndefined();
      expect(read(connected, 'onDataPointsSelected')).toBeUndefined();
      expect(read(connected, 'onDataPointContextMenu')).toBeUndefined();
    });

    it.each([
      ['a plugin without declared abilities', DEFAULT_PLUGIN],
      ["a plugin declaring data: 'members'", MEMBERS_PLUGIN],
    ])('connects %s as on master', (_name, customWidgetType) => {
      const openMenu = vi.fn();
      const { result } = renderUseCommonFilters({ initialFilters: [selection], openMenu });

      const connected = result.current.connectToWidgetProps(plugin(customWidgetType));

      expect(read(connected, 'highlights')).toEqual([selection]);
      expect(read(connected, 'filters')).toEqual([]);
      expect(read(connected, 'onDataPointClick')).toBeTypeOf('function');
      expect(read(connected, 'onDataPointContextMenu')).toBeTypeOf('function');
      const onDataPointsSelected = read(
        connected,
        'onDataPointsSelected',
      ) as DataPointsEventHandler;
      act(() => onDataPointsSelected([pointOn('65+')], nativeEvent<MouseEvent>()));
      expect(openMenu).toHaveBeenCalledTimes(1);
    });

    it('gives an unregistered plugin no selection handlers, applying the selection as filters', () => {
      const { result } = renderUseCommonFilters({ initialFilters: [selection] });

      const connected = result.current.connectToWidgetProps(plugin('unregistered-plugin'));

      expect(read(connected, 'filters')).toEqual([selection]);
      expect(read(connected, 'onDataPointClick')).toBeUndefined();
      expect(read(connected, 'onDataPointsSelected')).toBeUndefined();
      expect(read(connected, 'onDataPointContextMenu')).toBeUndefined();
    });

    it('gives a click-only plugin a click selection and no select or context-menu handler', () => {
      const { result } = renderUseCommonFilters({ initialFilters: [selection] });
      const widget = plugin(CLICK_ONLY_PLUGIN);

      const connected = result.current.connectToWidgetProps(widget);

      expect(read(connected, 'onDataPointsSelected')).toBeUndefined();
      expect(read(connected, 'onDataPointContextMenu')).toBeUndefined();
      const onDataPointClick = read(connected, 'onDataPointClick') as DataPointEventHandler;
      act(() => onDataPointClick(pointOn('65+'), nativeEvent<PointerEvent>()));
      const reconnected = result.current.connectToWidgetProps(widget);
      expect((read(reconnected, 'highlights') as MembersFilter[])[0].members).toEqual(['65+']);
    });

    it('opens no menu for a multi-selection that selects nothing', () => {
      const openMenu = vi.fn();
      const { result } = renderUseCommonFilters({ initialFilters: [selection], openMenu });

      const connected = result.current.connectToWidgetProps(plugin(DEFAULT_PLUGIN));

      const onDataPointsSelected = read(
        connected,
        'onDataPointsSelected',
      ) as DataPointsEventHandler;
      act(() => onDataPointsSelected([pointWithNoSelection], nativeEvent<MouseEvent>()));
      expect(openMenu).not.toHaveBeenCalled();
      // The same widget still opens the menu for a selection that selects something.
      act(() => onDataPointsSelected([pointOn('65+')], nativeEvent<MouseEvent>()));
      expect(openMenu).toHaveBeenCalledTimes(1);
    });

    it('reports no filter change for a click that selects nothing', () => {
      const setFilters = vi.fn();
      const { result } = renderHook(() => useCommonFilters({ filters: [selection], setFilters }), {
        wrapper: withWidgetRegistry(createTestWidgetRegistry()),
      });

      const connected = result.current.connectToWidgetProps(plugin(CLICK_ONLY_PLUGIN));

      const onDataPointClick = read(connected, 'onDataPointClick') as DataPointEventHandler;
      act(() => onDataPointClick(pointWithNoSelection, nativeEvent<PointerEvent>()));
      expect(setFilters).not.toHaveBeenCalled();
      // The same widget still reports a click that selects something.
      act(() => onDataPointClick(pointOn('65+'), nativeEvent<PointerEvent>()));
      expect(setFilters).toHaveBeenCalledTimes(1);
    });

    it('makes a plugin declaring no interactions no selection source, keeping its highlights', () => {
      const { result } = renderUseCommonFilters({ initialFilters: [selection] });

      const connected = result.current.connectToWidgetProps(plugin(NO_INTERACTIONS_PLUGIN), {
        shouldAffectFilters: true,
      });

      expect(read(connected, 'highlights')).toEqual([selection]);
      expect(read(connected, 'onDataPointClick')).toBeUndefined();
      expect(read(connected, 'onDataPointsSelected')).toBeUndefined();
      expect(read(connected, 'onDataPointContextMenu')).toBeUndefined();
      expect(read(connected, 'config')).toBeUndefined();
    });

    it("filters a plugin declaring highlights: false, even with applyMode 'highlight'", () => {
      const { result } = renderUseCommonFilters({ initialFilters: [selection] });

      const connected = result.current.connectToWidgetProps(plugin(NO_HIGHLIGHTS_PLUGIN), {
        applyMode: 'highlight',
      });

      expect(read(connected, 'highlights')).toEqual([]);
      expect(read(connected, 'filters')).toEqual([selection]);
      // Still a selection source: highlights and interactions are separate abilities.
      expect(read(connected, 'onDataPointClick')).toBeTypeOf('function');
    });

    it('keeps the KPI context-menu handler while a KPI without a category is no selection source', () => {
      const { result } = renderUseCommonFilters({ initialFilters: [selection] });

      const connected = result.current.connectToWidgetProps(builtInWidgetProps('kpi'));

      expect(read(connected, 'onDataPointContextMenu')).toBeTypeOf('function');
      expect(read(connected, 'onDataPointsSelected')).toBeUndefined();
      expect(read(connected, 'onDataPointClick')).toBeUndefined();
    });

    describe('a KPI with a category', () => {
      const kpi = (): WidgetProps => ({
        id: 'kpi',
        widgetType: 'chart',
        chartType: 'kpi',
        dataOptions: {
          value: measureFactory.sum(DM.Commerce.Revenue),
          category: DM.Commerce.AgeRange,
        },
      });
      // A KPI point as the KPI chart reports it. The chart hands it to the connector as a
      // `DataPoint`, which `KpiDataPoint` (single entries rather than lists) isn't typed as.
      const kpiPoint = (origin: KpiDataPoint['origin']): DataPoint => {
        const point: KpiDataPoint = {
          origin,
          entries: {
            category: {
              attribute: DM.Commerce.AgeRange,
              dataOption: { column: DM.Commerce.AgeRange },
              value: '65+',
            },
          },
        };
        return point as unknown as DataPoint;
      };

      it('is highlighted by a selection on its category', () => {
        const { result } = renderUseCommonFilters({ initialFilters: [selection] });

        const connected = result.current.connectToWidgetProps(kpi());

        expect(read(connected, 'highlights')).toEqual([selection]);
        expect(read(connected, 'filters')).toEqual([]);
      });

      it('selects from a sparkline point click, never from a card click', () => {
        const setFilters = vi.fn();
        const { result } = renderHook(
          () => useCommonFilters({ filters: [selection], setFilters }),
          { wrapper: withWidgetRegistry(createTestWidgetRegistry()) },
        );

        const connected = result.current.connectToWidgetProps(kpi());
        const onDataPointClick = read(connected, 'onDataPointClick') as DataPointEventHandler;

        act(() => onDataPointClick(kpiPoint('card'), nativeEvent<PointerEvent>()));
        expect(setFilters).not.toHaveBeenCalled();

        act(() => onDataPointClick(kpiPoint('sparkline'), nativeEvent<PointerEvent>()));
        expect(setFilters).toHaveBeenCalledTimes(1);
        const [[filters]] = setFilters.mock.calls as [[MembersFilter[]]];
        expect(filters[0].members).toEqual(['65+']);
      });

      it('opens no selection menu for a right-click on the card', () => {
        const openMenu = vi.fn();
        const { result } = renderHook(
          () => useCommonFilters({ filters: [selection], setFilters: () => {}, openMenu }),
          { wrapper: withWidgetRegistry(createTestWidgetRegistry()) },
        );

        const connected = result.current.connectToWidgetProps(kpi());
        const onContextMenu = read(connected, 'onDataPointContextMenu') as DataPointEventHandler;

        act(() => onContextMenu(kpiPoint('card'), nativeEvent<PointerEvent>()));
        expect(openMenu).not.toHaveBeenCalled();

        act(() => onContextMenu(kpiPoint('sparkline'), nativeEvent<PointerEvent>()));
        expect(openMenu).toHaveBeenCalledTimes(1);
      });
    });

    it('throws without a widget definition registry', () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(() => renderHook(() => useCommonFilters())).toThrow(
        WIDGET_DEFINITION_REGISTRY_MISSING_MESSAGE,
      );
      vi.restoreAllMocks();
    });
  });

  describe('connectToWidgetProps() for a FilterWidget', () => {
    const filterWidgetProps = {
      id: 'fw-1',
      widgetType: 'filter',
      attribute: DM.Commerce.Gender,
    } as unknown as WidgetProps;

    it('injects the attribute-matching common filter as the widget filter (adoption)', () => {
      const linked = filterFactory.members(DM.Commerce.Gender, ['Male']);
      const { result } = renderUseCommonFilters({ initialFilters: [linked] });

      const connected = result.current.connectToWidgetProps(filterWidgetProps) as unknown as {
        filter: MembersFilter | null;
      };
      expect(connected.filter).toBe(linked);
    });

    it('writes a filter/changed selection back into the common filters', async () => {
      const { result } = renderUseCommonFilters();
      const selected = filterFactory.members(DM.Commerce.Gender, ['Female']);

      act(() => {
        const connected = result.current.connectToWidgetProps(filterWidgetProps) as unknown as {
          onChange: (e: unknown) => void;
        };
        connected.onChange({ type: 'filter/changed', payload: { filter: selected } });
      });

      await waitFor(() => {
        expect(result.current.filters).toContainEqual(selected);
      });
    });

    it('defaults an unconfigured filter widget to the dashboard setup button', () => {
      const emptyFilterWidget = {
        id: 'fw-empty',
        widgetType: 'filter',
        attribute: { name: '', expression: '' },
      } as unknown as WidgetProps;
      const { result } = renderUseCommonFilters();

      const connected = result.current.connectToWidgetProps(emptyFilterWidget);
      if (!isFilterWidgetProps(connected)) {
        throw new Error('expected connectToWidgetProps to return FilterWidgetProps');
      }
      expect(connected.emptyState).toBe('setupButton');
      expect(connected.onSetup).toBeUndefined();
    });

    it('forwards a host onSetup on an unconfigured filter widget', () => {
      const onSetup = vi.fn();
      const emptyFilterWidget = {
        id: 'fw-empty',
        widgetType: 'filter',
        attribute: { name: '', expression: '' },
        onSetup,
      } as unknown as WidgetProps;
      const { result } = renderUseCommonFilters();

      const connected = result.current.connectToWidgetProps(emptyFilterWidget);
      if (!isFilterWidgetProps(connected)) {
        throw new Error('expected connectToWidgetProps to return FilterWidgetProps');
      }
      expect(connected.emptyState).toBe('setupButton');
      expect(connected.onSetup).toBe(onSetup);
    });

    it('keeps an explicit emptyState on an unconfigured filter widget', () => {
      const emptyFilterWidget = {
        id: 'fw-empty',
        widgetType: 'filter',
        attribute: { name: '', expression: '' },
        emptyState: 'guide' as const,
      } as unknown as WidgetProps;
      const { result } = renderUseCommonFilters();

      const connected = result.current.connectToWidgetProps(emptyFilterWidget);
      if (!isFilterWidgetProps(connected)) {
        throw new Error('expected connectToWidgetProps to return FilterWidgetProps');
      }
      expect(connected.emptyState).toBe('guide');
    });

    it('forwards every event to the widget original onChange', () => {
      const originalOnChange = vi.fn();
      const { result } = renderUseCommonFilters();

      const connected = result.current.connectToWidgetProps({
        ...filterWidgetProps,
        onChange: originalOnChange,
      } as unknown as WidgetProps) as unknown as { onChange: (e: unknown) => void };
      const titleEvent = { type: 'title/changed', payload: { title: 'X' } };
      act(() => {
        connected.onChange(titleEvent);
      });

      expect(originalOnChange).toHaveBeenCalledWith(titleEvent);
    });

    describe('without `dimensions` — one dimension, as saved before several', () => {
      const genderFilter = filterFactory.members(DM.Commerce.Gender, ['Male'], {
        guid: 'f-gender',
      });
      const oneDimensionWidget: WidgetProps = {
        id: 'fw-1',
        widgetType: 'filter',
        attribute: DM.Commerce.Gender,
        filterType: 'members',
      };
      const connect = (
        view: ReturnType<typeof renderUseCommonFilters>,
        options?: Parameters<ReturnType<typeof useCommonFilters>['connectToWidgetProps']>[1],
      ) => {
        const props = view.result.current.connectToWidgetProps(oneDimensionWidget, options);
        if (!isFilterWidgetProps(props)) throw new Error('expected a filter widget');
        return props;
      };

      it('hands the widget its dimension as a list of one, with its dashboard filter', () => {
        const connected = connect(renderUseCommonFilters({ initialFilters: [genderFilter] }));

        expect(connected.dimensions).toEqual([
          expect.objectContaining({
            attribute: DM.Commerce.Gender,
            filterType: 'members',
            filter: genderFilter,
          }),
        ]);
        expect(connected.filter).toBe(genderFilter);
      });

      it('links a new filter at the first place, which is also the widget’s own link', async () => {
        const setFilterWidgetOptions = vi.fn();
        const view = renderUseCommonFilters();
        const pick = filterFactory.members(DM.Commerce.Gender, ['Female']);

        act(() => {
          connect(view, { setFilterWidgetOptions }).onChange?.({
            type: 'filter/changed',
            payload: { filter: pick, index: 0 },
          });
        });

        await waitFor(() => expect(view.result.current.filters).toContainEqual(pick));
        expect(setFilterWidgetOptions).toHaveBeenCalledWith({
          filterId: pick.config.guid,
          filterIds: [pick.config.guid],
        });
      });
    });

    describe('with several dimensions', () => {
      const genderFilter = filterFactory.members(DM.Commerce.Gender, ['Male'], {
        guid: 'f-gender',
      });
      const ageFilter = filterFactory.members(DM.Commerce.AgeRange, ['0-18'], { guid: 'f-age' });
      const conditionFilter = filterFactory.contains(DM.Commerce.Condition, 'New', {
        guid: 'f-condition',
      });
      const twoDimensionWidget: WidgetProps = {
        id: 'fw-2',
        widgetType: 'filter',
        attribute: DM.Commerce.Gender,
        dimensions: [{ attribute: DM.Commerce.Gender }, { attribute: DM.Commerce.AgeRange }],
      };

      type Connected = FilterWidgetProps & {
        dimensions: NonNullable<FilterWidgetProps['dimensions']>;
      };
      type ConnectOptions = Parameters<
        ReturnType<typeof useCommonFilters>['connectToWidgetProps']
      >[1];

      const connectWith = (initialFilters: Filter[], options?: ConnectOptions) => {
        const view = renderUseCommonFilters({ initialFilters });
        const connected = (): Connected => {
          const props = view.result.current.connectToWidgetProps(twoDimensionWidget, options);
          if (!isFilterWidgetProps(props) || !props.dimensions) {
            throw new Error('expected a filter widget with dimensions');
          }
          return { ...props, dimensions: props.dimensions };
        };
        return { ...view, connected };
      };

      it('hands each dimension its own dashboard filter', () => {
        const { connected } = connectWith([genderFilter, ageFilter]);

        expect(connected().dimensions[0].filter).toBe(genderFilter);
        expect(connected().dimensions[1].filter).toBe(ageFilter);
      });

      it('writes the second dimension’s selection into its own filter, and links it at its place', async () => {
        const setFilterWidgetOptions = vi.fn();
        const { result, connected } = connectWith([genderFilter], {
          filterWidgetOptions: { filterId: 'f-gender' },
          setFilterWidgetOptions,
        });
        const agePick = filterFactory.members(DM.Commerce.AgeRange, ['19-24']);

        act(() => {
          connected().onChange?.({
            type: 'filter/changed',
            payload: { filter: agePick, index: 1 },
          });
        });

        await waitFor(() => {
          expect(result.current.filters).toContainEqual(agePick);
        });
        // The first dimension's filter is left as it was.
        expect(result.current.filters).toContainEqual(genderFilter);
        expect(setFilterWidgetOptions).toHaveBeenCalledWith({
          filterId: 'f-gender',
          filterIds: ['f-gender', agePick.config.guid],
        });
      });

      it('keeps every dimension’s own filter out of the dashboard filters it is narrowed by', () => {
        const { connected } = connectWith([genderFilter, ageFilter, conditionFilter], {
          ignoreFilters: { all: false, ids: [] },
        });

        expect(connected().parentFilters?.map((f) => f.config.guid)).toEqual(['f-condition']);
      });
    });

    describe('dashboard filters as parentFilters', () => {
      const ageFilter = filterFactory.members(DM.Commerce.AgeRange, ['0-18'], {
        guid: 'f-age',
      });
      const conditionFilter = filterFactory.contains(DM.Commerce.Condition, 'New', {
        guid: 'f-condition',
      });
      const ownFilter = filterFactory.members(DM.Commerce.Gender, ['Male'], { guid: 'f-own' });

      type ConnectToWidgetProps = ReturnType<typeof useCommonFilters>['connectToWidgetProps'];
      type ConnectOptions = Parameters<ConnectToWidgetProps>[1];

      const connect = (options?: ConnectOptions, props: WidgetProps = filterWidgetProps) => {
        const { result } = renderUseCommonFilters({
          initialFilters: [ageFilter, conditionFilter, ownFilter],
        });
        const connected = result.current.connectToWidgetProps(props, options);
        if (!isFilterWidgetProps(connected)) {
          throw new Error('expected connectToWidgetProps to return FilterWidgetProps');
        }
        return connected;
      };

      it('injects applicable common filters when ignoreFilters.all is false', () => {
        const connected = connect({ ignoreFilters: { all: false, ids: [] } });

        expect(connected.parentFilters?.map((f) => f.config.guid)).toEqual([
          'f-age',
          'f-condition',
        ]);
      });

      it('excludes per-widget ignored filter ids', () => {
        const connected = connect({ ignoreFilters: { all: false, ids: ['f-condition'] } });

        expect(connected.parentFilters?.map((f) => f.config.guid)).toEqual(['f-age']);
      });

      it('never includes a filter on the widget own attribute (no self-filtering)', () => {
        const connected = connect({ ignoreFilters: { all: false, ids: [] } });

        expect(connected.parentFilters?.map((f) => f.config.guid)).not.toContain('f-own');
      });

      it('injects nothing when the toggle is off (all true) or options are absent', () => {
        expect(connect({ ignoreFilters: { all: true, ids: [] } }).parentFilters).toBeUndefined();
        expect(connect().parentFilters).toBeUndefined();
      });

      it('merges with the widget own widget-filters already present on the props', () => {
        const widgetFilter = filterFactory.members(DM.Category.Category, ['TV'], {
          guid: 'f-widget',
        });
        if (!isFilterWidgetProps(filterWidgetProps)) {
          throw new Error('fixture must be FilterWidgetProps');
        }
        const connected = connect(
          { ignoreFilters: { all: false, ids: [] } },
          { ...filterWidgetProps, parentFilters: [widgetFilter] },
        );

        expect(connected.parentFilters?.map((f) => f.config.guid)).toEqual([
          'f-widget',
          'f-age',
          'f-condition',
        ]);
      });

      it('preserves pre-supplied parentFilters untouched when the toggle is off or options are absent', () => {
        const widgetFilter = filterFactory.members(DM.Category.Category, ['TV'], {
          guid: 'f-widget',
        });
        if (!isFilterWidgetProps(filterWidgetProps)) {
          throw new Error('fixture must be FilterWidgetProps');
        }
        const props = { ...filterWidgetProps, parentFilters: [widgetFilter] };
        // toBe proves no new array is returned; the snapshot proves no in-place mutation.
        const snapshot = [...props.parentFilters];

        const toggledOff = connect({ ignoreFilters: { all: true, ids: [] } }, props).parentFilters;
        const noOptions = connect(undefined, props).parentFilters;

        expect(toggledOff).toBe(props.parentFilters);
        expect(noOptions).toBe(props.parentFilters);
        expect(props.parentFilters).toEqual(snapshot);
      });
    });
  });
});

describe('useCommonFilters — the filter widget switch', () => {
  const gender = filterFactory.members(DM.Commerce.Gender, ['Female'], { guid: 'f-gender' });
  const age = filterFactory.members(DM.Commerce.AgeRange, ['19-24'], { guid: 'f-age' });
  const widget: WidgetProps = {
    id: 'fw',
    widgetType: 'filter',
    attribute: DM.Commerce.Gender,
    dimensions: [{ attribute: DM.Commerce.Gender }, { attribute: DM.Commerce.AgeRange }],
  };
  const connect = (
    view: ReturnType<typeof renderUseCommonFilters>,
    options?: Parameters<ReturnType<typeof useCommonFilters>['connectToWidgetProps']>[1],
  ) => {
    const props = view.result.current.connectToWidgetProps(widget, options);
    if (!isFilterWidgetProps(props)) throw new Error('expected a filter widget');
    return props;
  };
  const flip = (view: ReturnType<typeof renderUseCommonFilters>, disabled: boolean, index = 0) =>
    act(() => {
      connect(view).onChange?.({ type: 'filterDisabled/changed', payload: { disabled, index } });
    });

  it('shows the switch as the dashboard says, and leaves a widget’s own setting otherwise', () => {
    const view = renderUseCommonFilters({ initialFilters: [gender] });

    expect(connect(view, { toggleVisible: true }).toggleVisible).toBe(true);
    expect(connect(view, { toggleVisible: false }).toggleVisible).toBe(false);
    expect(connect(view).toggleVisible).toBeUndefined();
  });

  it('turns the dimension’s filter off, and on again, keeping its clause and guid', async () => {
    const view = renderUseCommonFilters({ initialFilters: [gender, age] });

    flip(view, true, 1);
    await waitFor(() =>
      expect(
        getFiltersArray(view.result.current.filters).find((f) => f.config.guid === 'f-age')?.config
          .disabled,
      ).toBe(true),
    );
    const off = getFiltersArray(view.result.current.filters).find(
      (f) => f.config.guid === 'f-age',
    ) as MembersFilter;
    expect(off.members).toEqual(['19-24']);
    // The other dimension's filter is left as it was.
    expect(
      getFiltersArray(view.result.current.filters).find((f) => f.config.guid === 'f-gender')?.config
        .disabled,
    ).toBeFalsy();

    flip(view, false, 1);
    await waitFor(() =>
      expect(
        getFiltersArray(view.result.current.filters).find((f) => f.config.guid === 'f-age')?.config
          .disabled,
      ).toBe(false),
    );
    expect(
      (
        getFiltersArray(view.result.current.filters).find(
          (f) => f.config.guid === 'f-age',
        ) as MembersFilter
      ).members,
    ).toEqual(['19-24']);
  });

  it('writes nothing for a locked filter, or one already in the reported state', () => {
    const locked = filterFactory.members(DM.Commerce.Gender, ['Female'], {
      guid: 'f-gender',
      locked: true,
    });
    const setFilters = vi.fn();
    const view = renderHook(() => useCommonFilters({ filters: [locked, age], setFilters }), {
      wrapper: withWidgetRegistry(createTestWidgetRegistry()),
    });

    act(() => {
      const props = view.result.current.connectToWidgetProps(widget);
      if (!isFilterWidgetProps(props)) throw new Error('expected a filter widget');
      props.onChange?.({ type: 'filterDisabled/changed', payload: { disabled: true, index: 0 } });
      props.onChange?.({ type: 'filterDisabled/changed', payload: { disabled: false, index: 1 } });
    });

    expect(setFilters).not.toHaveBeenCalled();
  });

  it('still forwards the event to the widget’s own onChange', () => {
    const originalOnChange = vi.fn();
    const view = renderUseCommonFilters({ initialFilters: [gender] });
    const event = {
      type: 'filterDisabled/changed' as const,
      payload: { disabled: true, index: 0 },
    };

    act(() => {
      const props = view.result.current.connectToWidgetProps({
        ...widget,
        onChange: originalOnChange,
      });
      if (!isFilterWidgetProps(props)) throw new Error('expected a filter widget');
      props.onChange?.(event);
    });

    expect(originalOnChange).toHaveBeenCalledWith(event);
  });

  /* A cleared Time Frame or Rank reports `null`; the dashboard keeps the filter, reset to
     include-all, so the dimension keeps its filter — and its switch. */
  it('keeps a cleared dimension’s filter, so its switch stays', async () => {
    const thisYear = filterFactory.dateRelativeTo(DM.Commerce.Date.Years, 0, 1, undefined, {
      guid: 'f-year',
    });
    const view = renderUseCommonFilters({ initialFilters: [thisYear] });
    const yearWidget: WidgetProps = {
      id: 'fw-year',
      widgetType: 'filter',
      attribute: DM.Commerce.Date.Years,
      filterType: 'period',
    };
    const connected = () => {
      const props = view.result.current.connectToWidgetProps(yearWidget, {
        filterWidgetOptions: { filterId: 'f-year' },
      });
      if (!isFilterWidgetProps(props)) throw new Error('expected a filter widget');
      return props;
    };

    act(() => {
      connected().onChange?.({ type: 'filter/changed', payload: { filter: null, index: 0 } });
    });

    await waitFor(() => {
      const kept = getFiltersArray(view.result.current.filters).find(
        (f) => f.config.guid === 'f-year',
      );
      expect(kept && isIncludeAllMembersFilter(kept)).toBe(true);
    });
    expect(connected().dimensions?.[0].filter?.config.guid).toBe('f-year');
  });
});

describe('useCommonFilters — a locked filter widget filter', () => {
  const locked = filterFactory.members(DM.Commerce.Gender, ['Female'], {
    guid: 'f-gender',
    locked: true,
  });
  const age = filterFactory.members(DM.Commerce.AgeRange, ['19-24'], { guid: 'f-age' });
  const widget: WidgetProps = {
    id: 'fw',
    widgetType: 'filter',
    attribute: DM.Commerce.Gender,
    dimensions: [{ attribute: DM.Commerce.Gender }, { attribute: DM.Commerce.AgeRange }],
  };
  const render = (originalOnChange = vi.fn()) => {
    const setFilters = vi.fn();
    const view = renderHook(() => useCommonFilters({ filters: [locked, age], setFilters }), {
      wrapper: withWidgetRegistry(createTestWidgetRegistry()),
    });
    const props = view.result.current.connectToWidgetProps({
      ...widget,
      onChange: originalOnChange,
    });
    if (!isFilterWidgetProps(props)) throw new Error('expected a filter widget');
    return { props, setFilters, originalOnChange };
  };

  it.each([
    ['a selection', filterFactory.members(DM.Commerce.Gender, ['Male'])],
    ['a clear', null],
  ])('neither writes nor passes on %s of the locked dimension', (_name, filter) => {
    const { props, setFilters, originalOnChange } = render();

    act(() => {
      props.onChange?.({ type: 'filter/changed', payload: { filter, index: 0 } });
    });

    expect(setFilters).not.toHaveBeenCalled();
    expect(originalOnChange).not.toHaveBeenCalled();
  });

  it('neither writes nor passes on a new level of the locked dimension', () => {
    const { props, setFilters, originalOnChange } = render();

    act(() => {
      props.onChange?.({
        type: 'dateLevel/changed',
        payload: { attribute: DM.Commerce.Date.Months, index: 0 },
      });
    });

    expect(setFilters).not.toHaveBeenCalled();
    expect(originalOnChange).not.toHaveBeenCalled();
  });

  it('still writes the other dimension of the widget, which is not locked', () => {
    const { props, setFilters, originalOnChange } = render();
    const event = {
      type: 'filter/changed' as const,
      payload: { filter: filterFactory.members(DM.Commerce.AgeRange, ['25-34']), index: 1 },
    };

    act(() => {
      props.onChange?.(event);
    });

    expect(setFilters).toHaveBeenCalledOnce();
    const written = setFilters.mock.calls[0][0] as Filter[];
    expect(written.find((f) => f.config.guid === 'f-gender')).toBe(locked);
    expect((written.find((f) => f.config.guid === 'f-age') as MembersFilter).members).toEqual([
      '25-34',
    ]);
    expect(originalOnChange).toHaveBeenCalledWith(event);
  });
});
