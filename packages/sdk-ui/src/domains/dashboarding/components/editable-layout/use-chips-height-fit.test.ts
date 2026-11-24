/** @vitest-environment jsdom */
import { createAttribute } from '@sisense/sdk-data';
import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { WidgetsPanelLayout } from '@/domains/dashboarding/dashboard-model';
import { isFilterWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import { WIDGET_HEADER_HEIGHT } from './const';
import { CHIPS_FIT_WINDOW_MS, useChipsHeightFit } from './use-chips-height-fit';

vi.mock('@/domains/widgets/widget-definitions', () => ({
  useWidgetDefinitionRegistry: () => ({}),
}));

const country = createAttribute({
  name: 'Country',
  expression: '[Country.Country]',
  type: 'text-attribute',
});
const chips = {
  id: 'chips',
  widgetType: 'filter',
  attribute: country,
  filterType: 'chips',
  fitHeight: true,
} satisfies WidgetProps;
const list = { id: 'list', widgetType: 'filter', attribute: country } satisfies WidgetProps;
const chart = {
  id: 'chart',
  widgetType: 'chart',
  chartType: 'bar',
  dataSource: { title: 'Sample ECommerce', type: 'elasticube' },
  dataOptions: {},
} satisfies WidgetProps;
const layoutOf = (cells: { widgetId: string; height: number }[]): WidgetsPanelLayout => ({
  columns: [
    { widthPercentage: 100, rows: [{ cells: cells.map((c) => ({ ...c, widthPercentage: 50 })) }] },
  ],
});

/** The `onFitHeightChange` the transform gives a filter widget. */
const fitOf = (props: WidgetProps) => {
  if (!isFilterWidgetProps(props) || !props.onFitHeightChange) {
    throw new Error('Expected a filter widget wired for a height fit');
  }
  return props.onFitHeightChange;
};

describe('useChipsHeightFit', () => {
  let now: number;

  beforeEach(() => {
    now = 1000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sets a chips-only row to the reported height, shrinking it too', () => {
    const onRowHeightChange = vi.fn();
    const { result } = renderHook(() =>
      useChipsHeightFit(layoutOf([{ widgetId: 'chips', height: 300 }]), [chips], onRowHeightChange),
    );

    fitOf(result.current(chips, 0, 0))(120);

    expect(onRowHeightChange).toHaveBeenCalledWith(120 + WIDGET_HEADER_HEIGHT, 0, 0);
  });

  it('only grows a row shared with another widget', () => {
    const onRowHeightChange = vi.fn();
    const layout = layoutOf([
      { widgetId: 'chips', height: 300 },
      { widgetId: 'chart', height: 300 },
    ]);
    const { result } = renderHook(() =>
      useChipsHeightFit(layout, [chips, chart], onRowHeightChange),
    );
    const fit = fitOf(result.current(chips, 0, 0));

    fit(120);
    expect(onRowHeightChange).not.toHaveBeenCalled();
    fit(360);
    expect(onRowHeightChange).toHaveBeenCalledWith(360 + WIDGET_HEADER_HEIGHT, 0, 0);
  });

  it('keeps a shared-row increase when a smaller report follows before the layout re-renders', () => {
    const onRowHeightChange = vi.fn();
    const layout = layoutOf([
      { widgetId: 'chips', height: 100 },
      { widgetId: 'chart', height: 100 },
    ]);
    const { result } = renderHook(() =>
      useChipsHeightFit(layout, [chips, chart], onRowHeightChange),
    );
    const fit = fitOf(result.current(chips, 0, 0));

    fit(300);
    fit(150);

    expect(onRowHeightChange).toHaveBeenCalledTimes(1);
    expect(onRowHeightChange).toHaveBeenLastCalledWith(300 + WIDGET_HEADER_HEIGHT, 0, 0);
  });

  it('fits again after the widget stops asking and asks anew — the next Apply', () => {
    const onRowHeightChange = vi.fn();
    const layout = layoutOf([{ widgetId: 'chips', height: 300 }]);
    const { result, rerender } = renderHook(
      ({ widgets }: { widgets: WidgetProps[] }) =>
        useChipsHeightFit(layout, widgets, onRowHeightChange),
      { initialProps: { widgets: [chips] as WidgetProps[] } },
    );
    fitOf(result.current(chips, 0, 0))(120);
    now += CHIPS_FIT_WINDOW_MS + 1;

    rerender({ widgets: [list] });
    rerender({ widgets: [chips] });
    fitOf(result.current(chips, 0, 0))(160);

    expect(onRowHeightChange).toHaveBeenLastCalledWith(160 + WIDGET_HEADER_HEIGHT, 0, 0);
    expect(onRowHeightChange).toHaveBeenCalledTimes(2);
  });

  it('reads the row height from the layout again once it has caught up', () => {
    const onRowHeightChange = vi.fn();
    const shared = (height: number) =>
      layoutOf([
        { widgetId: 'chips', height },
        { widgetId: 'chart', height },
      ]);
    const { result, rerender } = renderHook(
      ({ layout }: { layout: WidgetsPanelLayout }) =>
        useChipsHeightFit(layout, [chips, chart], onRowHeightChange),
      { initialProps: { layout: shared(100) } },
    );
    fitOf(result.current(chips, 0, 0))(300);

    // The layout catches up below what was asked — the designer, say, dragged it down.
    rerender({ layout: shared(200) });
    fitOf(result.current(chips, 0, 0))(250);

    expect(onRowHeightChange).toHaveBeenLastCalledWith(250 + WIDGET_HEADER_HEIGHT, 0, 0);
  });

  it('stops fitting once the window after the first report closes', () => {
    const onRowHeightChange = vi.fn();
    const { result } = renderHook(() =>
      useChipsHeightFit(layoutOf([{ widgetId: 'chips', height: 300 }]), [chips], onRowHeightChange),
    );
    const fit = fitOf(result.current(chips, 0, 0));

    fit(120);
    now += CHIPS_FIT_WINDOW_MS + 1;
    fit(200);

    expect(onRowHeightChange).toHaveBeenCalledTimes(1);
  });

  it('passes widgets that do not ask for a fit through untouched', () => {
    const { result } = renderHook(() =>
      useChipsHeightFit(layoutOf([{ widgetId: 'chart', height: 300 }]), [chart, list], vi.fn()),
    );

    expect(result.current(chart, 0, 0)).toBe(chart);
    expect(result.current(list, 0, 0)).toBe(list);
  });
});
