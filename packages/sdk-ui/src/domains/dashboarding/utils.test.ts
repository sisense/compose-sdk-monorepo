import { createAttribute, type DataSource } from '@sisense/sdk-data';
import cloneDeep from 'lodash-es/cloneDeep';
import { describe, expect, it } from 'vitest';

import type { FilterWidgetProps } from '@/domains/widgets/components/filter-widget/types';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { WidgetDefinitionRegistry } from '@/domains/widgets/widget-definitions';
import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';
import {
  BUILT_IN_KEYS,
  builtInWidgetProps,
  createTestWidgetRegistry,
  customWidgetProps,
  DEFAULT_PLUGIN,
  SIZED_PLUGIN,
  STATIC_PLUGIN,
  TABBER,
} from '@/infra/plugins/__test-helpers__/widget-abilities-registry';

import type { DashboardConfig, WidgetsPanelColumnLayout } from './types.js';
import {
  checkForAutoHeight,
  isDashboardHeaderVisible,
  withOptionallyDisabledAutoHeight,
  withResolvedWidgetDataSource,
  withWidgetAppendedToPanelLayout,
  withWidgetPrependedToPanelLayout,
} from './utils.js';

/** A registry with no plugin or legacy widgets: built-in widget types only. */
const builtInsOnly = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);

const chartWidget = (dataSource?: DataSource): WidgetProps => ({
  id: 'chart-1',
  widgetType: 'chart',
  chartType: 'bar',
  dataOptions: { category: [], value: [], breakBy: [] },
  ...(dataSource ? { dataSource } : {}),
});

const getDataSource = (widget: WidgetProps): DataSource | undefined =>
  (widget as { dataSource?: DataSource }).dataSource;

const layoutWith = (...widgetIds: string[]): WidgetsPanelColumnLayout => ({
  columns: [
    {
      widthPercentage: 100,
      rows: widgetIds.map((widgetId) => ({ cells: [{ widthPercentage: 100, widgetId }] })),
    },
  ],
});

const widgetIdsOf = (layout: WidgetsPanelColumnLayout): string[] =>
  layout.columns.flatMap((column) =>
    column.rows.flatMap((row) => row.cells.map((cell) => cell.widgetId)),
  );

describe('withResolvedWidgetDataSource', () => {
  it('keeps the widget own data source when present', () => {
    const widget = chartWidget('own-source');
    const result = withResolvedWidgetDataSource({
      fallbackDataSources: ['dashboard-source', 'app-source'],
      registry: builtInsOnly,
    })(widget);
    // Unchanged reference: nothing to resolve.
    expect(result).toBe(widget);
    expect(getDataSource(result)).toBe('own-source');
  });

  it('falls back to the first defined fallback data source', () => {
    const widget = chartWidget();
    const result = withResolvedWidgetDataSource({
      fallbackDataSources: [undefined, 'app-source'],
      registry: builtInsOnly,
    })(widget);
    expect(getDataSource(result)).toBe('app-source');
  });

  it('prefers an earlier fallback over a later one', () => {
    const widget = chartWidget();
    const result = withResolvedWidgetDataSource({
      fallbackDataSources: ['dashboard-source', 'app-source'],
      registry: builtInsOnly,
    })(widget);
    expect(getDataSource(result)).toBe('dashboard-source');
  });

  it('returns the widget unchanged when no data source is available', () => {
    const widget = chartWidget();
    const result = withResolvedWidgetDataSource({
      fallbackDataSources: [undefined, undefined],
      registry: builtInsOnly,
    })(widget);
    expect(result).toBe(widget);
    expect(getDataSource(result)).toBeUndefined();
  });

  it('leaves text widgets (which have no data source) unchanged', () => {
    const textWidget: WidgetProps = {
      id: 'text-1',
      widgetType: 'text',
      styleOptions: { html: '<div>hi</div>', vAlign: 'valign-middle', bgColor: '#fff' },
    };
    const result = withResolvedWidgetDataSource({
      fallbackDataSources: ['dashboard-source'],
      registry: builtInsOnly,
    })(textWidget);
    expect(result).toBe(textWidget);
    expect('dataSource' in result).toBe(false);
  });
});

describe('withWidgetAppendedToPanelLayout', () => {
  it('appends a new full-width row to the end of the first column', () => {
    const result = withWidgetAppendedToPanelLayout('w2')(layoutWith('w1'));
    expect(widgetIdsOf(result)).toEqual(['w1', 'w2']);
  });

  it('creates a column when the layout has none', () => {
    const result = withWidgetAppendedToPanelLayout('w1')({ columns: [] });
    expect(widgetIdsOf(result)).toEqual(['w1']);
  });
});

describe('withWidgetPrependedToPanelLayout', () => {
  it('puts a new full-width row at the start of the first column', () => {
    const result = withWidgetPrependedToPanelLayout('w2')(layoutWith('w1'));
    expect(widgetIdsOf(result)).toEqual(['w2', 'w1']);
    expect(result.columns[0].rows[0].cells).toEqual([{ widthPercentage: 100, widgetId: 'w2' }]);
  });

  it('leaves the other columns alone', () => {
    const twoColumns: WidgetsPanelColumnLayout = {
      columns: [
        { widthPercentage: 50, rows: [{ cells: [{ widthPercentage: 100, widgetId: 'w1' }] }] },
        { widthPercentage: 50, rows: [{ cells: [{ widthPercentage: 100, widgetId: 'w3' }] }] },
      ],
    };

    const result = withWidgetPrependedToPanelLayout('w2')(twoColumns);

    expect(result.columns[1]).toEqual(twoColumns.columns[1]);
    expect(widgetIdsOf(result)).toEqual(['w2', 'w1', 'w3']);
  });

  it('creates a column when the layout has none', () => {
    const result = withWidgetPrependedToPanelLayout('w1')({ columns: [] });
    expect(widgetIdsOf(result)).toEqual(['w1']);
  });

  it('gives the new cell the size it is handed', () => {
    const size = { height: 64, minHeight: 64, maxHeight: 512, minWidth: 200, maxWidth: 2048 };

    const result = withWidgetPrependedToPanelLayout('w2', size)(layoutWith('w1'));

    expect(result.columns[0].rows[0].cells).toEqual([
      { widthPercentage: 100, widgetId: 'w2', ...size },
    ]);
    expect(result.columns[0].rows[1].cells).toEqual([{ widthPercentage: 100, widgetId: 'w1' }]);
  });

  it('gives a cell it creates a column for the size it is handed too', () => {
    const result = withWidgetPrependedToPanelLayout('w1', { height: 64 })({ columns: [] });

    expect(result.columns[0].rows[0].cells).toEqual([
      { widthPercentage: 100, widgetId: 'w1', height: 64 },
    ]);
  });

  it('does not change the layout it is given', () => {
    const layout = layoutWith('w1');
    const before = cloneDeep(layout);
    withWidgetPrependedToPanelLayout('w2')(layout);
    expect(layout).toEqual(before);
  });
});

describe('isDashboardHeaderVisible', () => {
  it('defaults to visible when no config is provided', () => {
    expect(isDashboardHeaderVisible()).toBe(true);
    expect(isDashboardHeaderVisible({})).toBe(true);
  });

  it('respects `header.visible`', () => {
    expect(isDashboardHeaderVisible({ header: { visible: true } })).toBe(true);
    expect(isDashboardHeaderVisible({ header: { visible: false } })).toBe(false);
  });

  it('falls back to the deprecated `toolbar.visible` when `header.visible` is not set', () => {
    expect(isDashboardHeaderVisible({ toolbar: { visible: true } })).toBe(true);
    expect(isDashboardHeaderVisible({ toolbar: { visible: false } })).toBe(false);
    // `header` present but without `visible` should still fall back to `toolbar.visible`.
    expect(isDashboardHeaderVisible({ header: {}, toolbar: { visible: false } })).toBe(false);
  });

  it('gives `header.visible` precedence over the deprecated `toolbar.visible`', () => {
    expect(
      isDashboardHeaderVisible({ header: { visible: false }, toolbar: { visible: true } }),
    ).toBe(false);
    expect(
      isDashboardHeaderVisible({ header: { visible: true }, toolbar: { visible: false } }),
    ).toBe(true);
  });

  it('ignores unrelated config and defaults to visible when neither flag is set', () => {
    // A config object where neither `header.visible` nor `toolbar.visible` is set resolves to
    // visible, regardless of unrelated fields such as `filtersPanel.visible`.
    const config: DashboardConfig = { filtersPanel: { visible: false } };
    expect(isDashboardHeaderVisible(config)).toBe(true);
  });
});

const tableWidget = (isAutoHeight?: boolean): WidgetProps => ({
  id: 'table-1',
  widgetType: 'chart',
  chartType: 'table',
  dataOptions: { columns: [] },
  ...(isAutoHeight === undefined ? {} : { styleOptions: { isAutoHeight } }),
});

const pivotWidget = (isAutoHeight?: boolean): WidgetProps => ({
  id: 'pivot-1',
  widgetType: 'pivot',
  dataOptions: {},
  ...(isAutoHeight === undefined ? {} : { styleOptions: { isAutoHeight } }),
});

// A table widget carrying sibling style options, so transformations can be asserted whole rather
// than only on `isAutoHeight`. `ChartWidgetProps` is not discriminated by `chartType`, so the
// table-only style option is not assignable through the union in a literal; hence the cast.
const tableWidgetWithStyle = (isAutoHeight: boolean): WidgetProps => ({
  id: 'table-1',
  widgetType: 'chart',
  chartType: 'table',
  dataOptions: { columns: [] },
  styleOptions: {
    isAutoHeight,
    rowsPerPage: 25,
    header: { color: { enabled: true } },
  },
});

const isAutoHeightOf = (widget: WidgetProps): boolean | undefined =>
  (widget as { styleOptions?: { isAutoHeight?: boolean } }).styleOptions?.isAutoHeight;

describe('checkForAutoHeight', () => {
  it('accepts a table chart with auto height enabled', () => {
    expect(checkForAutoHeight([tableWidget(true)], builtInsOnly)).toBe(true);
  });

  it('accepts a row mixing pivot and table when both opt in', () => {
    expect(checkForAutoHeight([pivotWidget(true), tableWidget(true)], builtInsOnly)).toBe(true);
  });

  it('rejects a table chart that has not opted in', () => {
    expect(checkForAutoHeight([tableWidget(false)], builtInsOnly)).toBe(false);
    expect(checkForAutoHeight([tableWidget()], builtInsOnly)).toBe(false);
  });

  it('accepts a dashboard narrative that opted in, alone or beside a pivot', () => {
    const narrative = (isAutoHeight?: boolean): WidgetProps => ({
      id: 'narrative-1',
      widgetType: 'narrative',
      ...(isAutoHeight === undefined ? {} : { styleOptions: { isAutoHeight } }),
    });

    expect(checkForAutoHeight([narrative(true)], builtInsOnly)).toBe(true);
    expect(checkForAutoHeight([narrative(true), pivotWidget(true)], builtInsOnly)).toBe(true);
    expect(checkForAutoHeight([narrative(false)], builtInsOnly)).toBe(false);
    expect(checkForAutoHeight([narrative()], builtInsOnly)).toBe(false);
  });

  it('rejects a row where any widget does not support auto height', () => {
    expect(checkForAutoHeight([tableWidget(true), chartWidget()], builtInsOnly)).toBe(false);
  });

  describe('a filter widget', () => {
    const gender = createAttribute({
      name: 'Gender',
      expression: '[Commerce.Gender]',
      type: 'text-attribute',
    });
    const filterWidget = (props: Partial<FilterWidgetProps>): WidgetProps => ({
      id: 'fw',
      widgetType: 'filter',
      attribute: gender,
      styleOptions: { isAutoHeight: true },
      ...props,
    });

    it('has auto height only for chips', () => {
      expect(checkForAutoHeight([filterWidget({ filterType: 'chips' })], builtInsOnly)).toBe(true);
      expect(checkForAutoHeight([filterWidget({ filterType: 'members' })], builtInsOnly)).toBe(
        false,
      );
    });

    /* A filter that something else changed makes the widget take another type in its
       `dimensions`; the top-level props it had are left behind. */
    it('reads the type from its dimension once it has `dimensions`', () => {
      const followed = filterWidget({
        filterType: 'members',
        dimensions: [{ attribute: gender, filterType: 'chips' }],
      });

      expect(checkForAutoHeight([followed], builtInsOnly)).toBe(true);
    });
  });

  it('rejects non-table chart types even when styleOptions say otherwise', () => {
    const barWithFlag = {
      ...chartWidget(),
      styleOptions: { isAutoHeight: true },
    } as unknown as WidgetProps;

    expect(checkForAutoHeight([barWithFlag], builtInsOnly)).toBe(false);
  });
});

describe('withOptionallyDisabledAutoHeight', () => {
  it('disables auto height on a table chart and preserves every other field', () => {
    expect(
      withOptionallyDisabledAutoHeight(tableWidgetWithStyle(true), true, builtInsOnly),
    ).toEqual(tableWidgetWithStyle(false));
  });

  it('does not mutate the widget it was given', () => {
    const widget = tableWidgetWithStyle(true);
    const before = cloneDeep(widget);

    withOptionallyDisabledAutoHeight(widget, true, builtInsOnly);

    expect(widget).toEqual(before);
  });

  it('disables auto height on a pivot when asked', () => {
    expect(
      isAutoHeightOf(withOptionallyDisabledAutoHeight(pivotWidget(true), true, builtInsOnly)),
    ).toBe(false);
  });

  it('leaves the widget untouched when not asked to disable', () => {
    const widget = tableWidget(true);
    expect(withOptionallyDisabledAutoHeight(widget, false, builtInsOnly)).toBe(widget);
  });

  it('disables auto height on a filter widget the dashboard does not size, so it matches its row', () => {
    const listWidget = {
      id: 'fw',
      widgetType: 'filter',
      attribute: createAttribute({ name: 'Brand', expression: '[Brand.Brand]', type: 'text' }),
      filterType: 'members',
      styleOptions: { isAutoHeight: true },
    } as WidgetProps;

    expect(isAutoHeightOf(withOptionallyDisabledAutoHeight(listWidget, true, builtInsOnly))).toBe(
      false,
    );
  });

  it('leaves an unsupported widget type untouched', () => {
    const widget = chartWidget();
    expect(withOptionallyDisabledAutoHeight(widget, true, builtInsOnly)).toBe(widget);
  });
});

describe('widget abilities', () => {
  const registry = createTestWidgetRegistry();
  const resolve = withResolvedWidgetDataSource({
    fallbackDataSources: ['dashboard-source'],
    registry,
  });
  const withAutoHeightOn = (widget: WidgetProps): WidgetProps =>
    ({ ...widget, styleOptions: { isAutoHeight: true } } as WidgetProps);

  it('assigns a data source on add to the same built-in widget types as before', () => {
    const assigned = BUILT_IN_KEYS.filter(
      (key) => getDataSource(resolve(builtInWidgetProps(key))) !== undefined,
    );

    expect(assigned).toEqual(BUILT_IN_KEYS.filter((key) => key !== 'text' && key !== 'narrative'));
  });

  it('assigns no data source on add to a plugin that declares data "none"', () => {
    expect(getDataSource(resolve(customWidgetProps(STATIC_PLUGIN)))).toBeUndefined();
  });

  it('assigns a data source on add to a plugin without a declaration, as before', () => {
    expect(getDataSource(resolve(customWidgetProps(DEFAULT_PLUGIN)))).toBe('dashboard-source');
  });

  it('assigns no data source on add to the tabber (data "none"; before, it got one)', () => {
    expect(getDataSource(resolve(customWidgetProps(TABBER)))).toBeUndefined();
  });

  it('treats a custom widget no plugin registered as data-driven (plugin defaults)', () => {
    const resolveBuiltInsOnly = withResolvedWidgetDataSource({
      fallbackDataSources: ['dashboard-source'],
      registry: builtInsOnly,
    });

    expect(getDataSource(resolveBuiltInsOnly(customWidgetProps(STATIC_PLUGIN)))).toBe(
      'dashboard-source',
    );
  });

  it('offers auto height to pivot, narrative and table; to a filter widget only as Time Frame chips', () => {
    const autoHeight = BUILT_IN_KEYS.filter((key) =>
      checkForAutoHeight([withAutoHeightOn(builtInWidgetProps(key))], registry),
    );

    expect(autoHeight).toEqual(['table', 'pivot', 'narrative']);
  });

  it('puts a filter widget row in auto height only for chips — Time Frame chips or value chips', () => {
    const date = createAttribute({
      name: 'Years in Date',
      expression: '[Commerce.Date (Calendar)]',
      type: 'datelevel',
    });
    const text = createAttribute({ name: 'Brand', expression: '[Brand.Brand]', type: 'text' });
    const filterRow = (props: Record<string, unknown>) =>
      checkForAutoHeight(
        [withAutoHeightOn({ ...builtInWidgetProps('filter'), ...props })],
        registry,
      );

    expect(filterRow({ attribute: date, filterType: 'period', showAsChips: true })).toBe(true);
    expect(filterRow({ attribute: date, filterType: 'period' })).toBe(false);
    expect(filterRow({ attribute: date, filterType: 'members', showAsChips: true })).toBe(false);
    expect(filterRow({ attribute: text, filterType: 'period', showAsChips: true })).toBe(false);
    // Value chips: a text attribute's values as chips; on a date attribute they are the List.
    expect(filterRow({ attribute: text, filterType: 'chips' })).toBe(true);
    expect(filterRow({ attribute: date, filterType: 'chips' })).toBe(false);
  });

  it('offers auto height to a plugin that declares it, only when switched on', () => {
    expect(checkForAutoHeight([withAutoHeightOn(customWidgetProps(SIZED_PLUGIN))], registry)).toBe(
      true,
    );
    expect(checkForAutoHeight([customWidgetProps(SIZED_PLUGIN)], registry)).toBe(false);
    expect(
      isAutoHeightOf(
        withOptionallyDisabledAutoHeight(
          withAutoHeightOn(customWidgetProps(SIZED_PLUGIN)),
          true,
          registry,
        ),
      ),
    ).toBe(false);
  });

  it('offers no auto height to a plugin without a declaration or to the tabber, as before', () => {
    expect(
      checkForAutoHeight([withAutoHeightOn(customWidgetProps(DEFAULT_PLUGIN))], registry),
    ).toBe(false);
    expect(checkForAutoHeight([withAutoHeightOn(customWidgetProps(TABBER))], registry)).toBe(false);
  });
});
