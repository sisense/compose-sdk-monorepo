import type { Filter, MembersFilter } from '@sisense/sdk-data';
import { measureFactory } from '@sisense/sdk-data';
import { describe, expect, it, vi } from 'vitest';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { translateKpiChartDataOptions } from '@/domains/visualizations/components/chart/restructured-charts/kpi-chart/data-options/data-options.js';
import {
  toKpiDataPoint,
  toKpiSparklineDataPoint,
} from '@/domains/visualizations/components/chart/restructured-charts/kpi-chart/renderer/helpers.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import type { OpenMenuFn } from '@/infra/contexts/menu-provider/types';
import type { OpenModalFn } from '@/infra/contexts/modal-provider/modal-context';
import type { DataPointEventHandler } from '@/props';
import type { DataPoint, KpiDataPoint } from '@/types';

import type { JtdWidgetTransformConfig, TriggerMethod } from './jtd-types.js';
import {
  applyClickNavigationForChart,
  applyRightClickNavigation,
} from './jtd-widget-transforms.js';

// The only mock: the target dashboard the modal would render. Filters, handlers and menu
// building all run for real, so the filters checked below are the ones a jump would carry.
vi.mock('@/domains/dashboarding/components/jtd-dashboard', () => ({ JtdDashboard: () => null }));

type ChartWidgetVariant = Extract<WidgetProps, { widgetType: 'chart' }>;

/** The menu item shape the JTD transforms open with a single target. */
type JtdMenuItem = { caption: string; onClick: () => void };

/** The props of the `JtdDashboard` element passed as the modal's content. */
type JtdModalContent = { props: { filters: Filter[] } };

const revenue = measureFactory.sum(DM.Commerce.Revenue);
const kpiDataOptions = translateKpiChartDataOptions({
  value: revenue,
  category: DM.Commerce.Date.Years,
});

const kpiWidget = {
  id: 'kpi',
  widgetType: 'chart',
  chartType: 'kpi',
  dataOptions: { value: revenue, category: DM.Commerce.Date.Years },
} as ChartWidgetVariant;

// The KPI chart hands its points to the widget handlers as a `DataPoint`, which `KpiDataPoint`
// (single entries rather than lists) isn't typed as.
const asDataPoint = (point: KpiDataPoint) => point as unknown as DataPoint;

const sparkline2012 = asDataPoint(
  toKpiSparklineDataPoint(
    { x: Date.UTC(2012, 0, 1), y: 120, categoryValue: '2012-01-01T00:00:00' },
    kpiDataOptions,
  ),
);
const card2013 = asDataPoint(
  toKpiDataPoint({ value: 90, valueTitle: 'Total Revenue' }, kpiDataOptions, '2013-01-01T00:00:00'),
);

const nativeEvent = { clientX: 1, clientY: 2 } as PointerEvent;

const makeConfig = (navigateType: TriggerMethod): JtdWidgetTransformConfig => ({
  jtdConfig: {
    enabled: true,
    navigateType,
    jumpTargets: [{ id: 'target-1', caption: 'Target' }],
    includeDashFilterDims: [],
    includeWidgetFilterDims: [],
  },
  dashboardFilters: [],
  originalWidgetFilters: [],
});

const makeActions = () => ({
  openModal: vi.fn() as unknown as OpenModalFn & ReturnType<typeof vi.fn>,
  openMenu: vi.fn() as unknown as OpenMenuFn & ReturnType<typeof vi.fn>,
  translate: (key: string) => (key === 'jumpToDashboard.defaultCaption' ? 'Jump to' : key),
});

/** A filter reduced to what a jump's filter is compared on: its attribute and members. */
type ComparedFilter = { attribute: Filter['attribute']; members?: unknown };

/** The filters the single jump passed to the target dashboard, or `undefined` with no jump. */
const jumpFiltersOf = (openModal: ReturnType<typeof vi.fn>): ComparedFilter[] | undefined => {
  if (openModal.mock.calls.length !== 1) return undefined;
  const { filters } = (openModal.mock.calls[0][0].content as JtdModalContent).props;
  return filters.map((filter) => ({
    attribute: filter.attribute,
    members: (filter as MembersFilter).members,
  }));
};

/** The one members filter a jump from the given year's bucket carries. */
const yearFilter = (year: string): ComparedFilter[] => [
  { attribute: DM.Commerce.Date.Years, members: [year] },
];

const handlerOf = (widgetProps: WidgetProps, name: 'onDataPointClick' | 'onDataPointContextMenu') =>
  (widgetProps as unknown as Record<string, unknown>)[name] as DataPointEventHandler;

describe('jtd-widget-transforms with a KPI chart widget', () => {
  describe('right-click navigation', () => {
    /**
     * Right-clicks the point and reports the menu that opened, then picks its first item and
     * reports the filters that jump carried.
     */
    const rightClickAndJump = (point: DataPoint) => {
      const actions = makeActions();
      const transformed = applyRightClickNavigation(kpiWidget, makeConfig('rightclick'), actions);

      handlerOf(transformed, 'onDataPointContextMenu')(point, nativeEvent);

      const menus = actions.openMenu.mock.calls.map(([menu]) => ({
        id: menu.id,
        captions: menu.itemSections.map((section: { items: JtdMenuItem[] }) =>
          section.items.map((item) => item.caption),
        ),
      }));
      const jumpedBeforeChoosing = actions.openModal.mock.calls.length > 0;
      const firstItem = actions.openMenu.mock.calls[0]?.[0].itemSections[0].items[0] as
        | JtdMenuItem
        | undefined;
      firstItem?.onClick();

      return { menus, jumpedBeforeChoosing, filters: jumpFiltersOf(actions.openModal) };
    };

    it("opens the jump menu on a sparkline point and jumps with that point's year", () => {
      expect(rightClickAndJump(sparkline2012)).toEqual({
        menus: [{ id: 'jump-to-dashboard-menu', captions: [['Jump to Target']] }],
        jumpedBeforeChoosing: false,
        filters: yearFilter('2012-01-01T00:00:00'),
      });
    });

    it("opens the jump menu on the card and jumps with the headline's year", () => {
      expect(rightClickAndJump(card2013)).toEqual({
        menus: [{ id: 'jump-to-dashboard-menu', captions: [['Jump to Target']] }],
        jumpedBeforeChoosing: false,
        filters: yearFilter('2013-01-01T00:00:00'),
      });
    });
  });

  describe('click navigation', () => {
    /** Left-clicks the point and reports whether a menu opened and what the jump carried. */
    const clickAndJump = (point: DataPoint) => {
      const actions = makeActions();
      const transformed = applyClickNavigationForChart(kpiWidget, makeConfig('click'), actions);

      handlerOf(transformed, 'onDataPointClick')(point, nativeEvent);

      return {
        menuOpened: actions.openMenu.mock.calls.length > 0,
        filters: jumpFiltersOf(actions.openModal),
      };
    };

    it("jumps from a sparkline point with that point's year, with no menu", () => {
      expect(clickAndJump(sparkline2012)).toEqual({
        menuOpened: false,
        filters: yearFilter('2012-01-01T00:00:00'),
      });
    });

    it("jumps from the card with the headline's year", () => {
      expect(clickAndJump(card2013)).toEqual({
        menuOpened: false,
        filters: yearFilter('2013-01-01T00:00:00'),
      });
    });

    it('replaces the click handler, so a sparkline click jumps rather than selects', () => {
      const originalClick = vi.fn();
      const actions = makeActions();
      const transformed = applyClickNavigationForChart(
        { ...kpiWidget, onDataPointClick: originalClick },
        makeConfig('click'),
        actions,
      );

      handlerOf(transformed, 'onDataPointClick')(sparkline2012, nativeEvent);

      expect(originalClick).not.toHaveBeenCalled();
      expect(actions.openModal).toHaveBeenCalledTimes(1);
    });
  });
});
