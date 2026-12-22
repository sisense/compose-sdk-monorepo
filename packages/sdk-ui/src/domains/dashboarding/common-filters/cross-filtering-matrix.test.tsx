import { filterFactory } from '@sisense/sdk-data';
import { renderHook } from '@testing-library/react';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { WidgetHeaderTargets } from '@/domains/widgets/shared/widget-header/widget-header-targets';
import type { BuiltInWidgetKey } from '@/domains/widgets/widget-identity';
import {
  BUILT_IN_KEYS,
  builtInWidgetProps,
  CLICK_ONLY_PLUGIN,
  createTestWidgetRegistry,
  customWidgetProps,
  DEFAULT_PLUGIN,
  MEMBERS_PLUGIN,
  NO_HIGHLIGHTS_PLUGIN,
  NO_INTERACTIONS_PLUGIN,
  STATIC_PLUGIN,
  TABBER,
  withWidgetRegistry,
} from '@/infra/plugins/__test-helpers__/widget-abilities-registry';

import { useCommonFilters } from './use-common-filters.js';

/**
 * Characterization of cross-filtering for every built-in widget type and for test plugins: how
 * `connectToWidgetProps` connects each one to a dashboard holding one selection on an attribute
 * the widget uses. One readable row per widget type, so a behaviour change shows as a row diff.
 */

const ATTRIBUTE = DM.Commerce.AgeRange;
const SELECTION = filterFactory.members(ATTRIBUTE, ['0-18'], { guid: 'selection' });

/** Data options using {@link ATTRIBUTE} in every slot a selection strategy reads. */
const DATA_OPTIONS_WITH_ATTRIBUTE = {
  category: [ATTRIBUTE],
  value: [],
  breakBy: [],
  x: ATTRIBUTE,
  geo: [ATTRIBUTE],
  date: ATTRIBUTE,
  rows: [ATTRIBUTE],
  columns: [ATTRIBUTE],
};

const builtInWithAttribute = (key: BuiltInWidgetKey): WidgetProps => {
  const props = builtInWidgetProps(key);
  return 'dataOptions' in props
    ? ({ ...props, dataOptions: DATA_OPTIONS_WITH_ATTRIBUTE } as WidgetProps)
    : props;
};

const pluginWithAttribute = (customWidgetType: string): WidgetProps =>
  customWidgetProps(customWidgetType, {
    dataOptions: { category: [{ column: ATTRIBUTE }], value: [] },
  });

const read = (widget: WidgetProps, key: string): unknown =>
  (widget as unknown as Record<string, unknown>)[key];

const hasFilter = (filters: unknown) =>
  Array.isArray(filters) && filters.some((filter) => filter === SELECTION);

const hasClearSelection = (widget: WidgetProps) => {
  const config = read(widget, 'config') as { header?: { items?: { id: string }[] } } | undefined;
  return !!config?.header?.items?.some(
    (item) => item.id === WidgetHeaderTargets.ClearSelectionButton,
  );
};

const describeConnection = (input: WidgetProps, output: WidgetProps): string => {
  if (output === input) return 'untouched';
  if (input.widgetType === 'filter') return 'filter-widget connector';
  const selectionIn = hasFilter(read(output, 'highlights'))
    ? 'highlights'
    : hasFilter(read(output, 'filters'))
    ? 'filters'
    : 'none';
  const handlers = (
    [
      ['onDataPointClick', 'click'],
      ['onDataPointsSelected', 'select'],
      ['onDataPointContextMenu', 'contextMenu'],
    ] as const
  )
    .filter(([prop]) => typeof read(output, prop) === 'function')
    .map(([, name]) => name);
  return [
    `selection in ${selectionIn}`,
    `handlers [${handlers.join(', ')}]`,
    `clearSelection ${hasClearSelection(output) ? 'yes' : 'no'}`,
  ].join('; ');
};

const connectAll = (widgets: [string, WidgetProps][]) => {
  const filters = [SELECTION];
  const { result } = renderHook(() => useCommonFilters({ filters, setFilters: () => {} }), {
    wrapper: withWidgetRegistry(createTestWidgetRegistry()),
  });
  return widgets
    .map(
      ([name, widget]) =>
        `${name}: ${describeConnection(widget, result.current.connectToWidgetProps(widget))}`,
    )
    .join('\n');
};

describe('cross-filtering per widget type', () => {
  it('connects every built-in widget type', () => {
    expect(connectAll(BUILT_IN_KEYS.map((key) => [key, builtInWithAttribute(key)])))
      .toMatchInlineSnapshot(`
      "line: selection in highlights; handlers [click, select, contextMenu]; clearSelection yes
      area: selection in highlights; handlers [click, select, contextMenu]; clearSelection yes
      bar: selection in highlights; handlers [click, select, contextMenu]; clearSelection yes
      column: selection in highlights; handlers [click, select, contextMenu]; clearSelection yes
      polar: selection in highlights; handlers [click, select, contextMenu]; clearSelection yes
      streamgraph: selection in highlights; handlers [click, select, contextMenu]; clearSelection yes
      pie: selection in highlights; handlers [click, select, contextMenu]; clearSelection yes
      funnel: selection in highlights; handlers [click, select, contextMenu]; clearSelection yes
      treemap: selection in highlights; handlers [click, select, contextMenu]; clearSelection yes
      sunburst: selection in highlights; handlers [click, select, contextMenu]; clearSelection yes
      sankey: selection in highlights; handlers [click, select, contextMenu]; clearSelection yes
      scatter: selection in highlights; handlers [click, select, contextMenu]; clearSelection yes
      indicator: selection in filters; handlers []; clearSelection no
      kpi: selection in highlights; handlers [click, contextMenu]; clearSelection yes
      boxplot: selection in highlights; handlers [click, select, contextMenu]; clearSelection yes
      scattermap: selection in highlights; handlers [click]; clearSelection yes
      areamap: selection in highlights; handlers [click]; clearSelection yes
      calendar-heatmap: selection in highlights; handlers [click, select, contextMenu]; clearSelection yes
      arearange: selection in highlights; handlers [click, select, contextMenu]; clearSelection yes
      table: selection in filters; handlers []; clearSelection no
      pivot: selection in highlights; handlers [click, contextMenu]; clearSelection yes
      text: untouched
      narrative: untouched
      filter: filter-widget connector"
    `);
  });

  it('connects widgets without a widget key from untyped callers', () => {
    // Untyped (JavaScript, Angular, Vue) props: no chart type, or one with no descriptor, and
    // props without data options, which are never connected.
    const untyped = (chartType: string | undefined, withDataOptions = true) =>
      ({
        id: `chart-${chartType}`,
        widgetType: 'chart',
        chartType,
        ...(withDataOptions ? { dataOptions: DATA_OPTIONS_WITH_ATTRIBUTE } : {}),
      } as unknown as WidgetProps);
    expect(
      connectAll([
        ['no chart type', untyped(undefined)],
        ['image', untyped('image')],
        ['image without data options', untyped('image', false)],
        ['column without data options', untyped('column', false)],
      ]),
    ).toMatchInlineSnapshot(`
      "no chart type: selection in filters; handlers []; clearSelection no
      image: selection in filters; handlers []; clearSelection no
      image without data options: untouched
      column without data options: untouched"
    `);
  });

  it('connects plugins by their declared abilities, and the tabber', () => {
    expect(
      connectAll([
        [DEFAULT_PLUGIN, pluginWithAttribute(DEFAULT_PLUGIN)],
        ['unregistered-plugin', pluginWithAttribute('unregistered-plugin')],
        [STATIC_PLUGIN, pluginWithAttribute(STATIC_PLUGIN)],
        [CLICK_ONLY_PLUGIN, pluginWithAttribute(CLICK_ONLY_PLUGIN)],
        [NO_INTERACTIONS_PLUGIN, pluginWithAttribute(NO_INTERACTIONS_PLUGIN)],
        [NO_HIGHLIGHTS_PLUGIN, pluginWithAttribute(NO_HIGHLIGHTS_PLUGIN)],
        [MEMBERS_PLUGIN, pluginWithAttribute(MEMBERS_PLUGIN)],
        [TABBER, customWidgetProps(TABBER)],
      ]),
    ).toMatchInlineSnapshot(`
      "default-plugin: selection in highlights; handlers [click, select, contextMenu]; clearSelection yes
      unregistered-plugin: selection in filters; handlers []; clearSelection no
      static-plugin: untouched
      click-only-plugin: selection in highlights; handlers [click]; clearSelection yes
      no-interactions-plugin: selection in highlights; handlers []; clearSelection no
      no-highlights-plugin: selection in filters; handlers [click, select, contextMenu]; clearSelection yes
      members-plugin: selection in highlights; handlers [click, select, contextMenu]; clearSelection yes
      tabber-buttons: untouched"
    `);
  });
});
