import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import type { TextWidgetStyleOptions } from '@/types';

import {
  getWidgetDisplayOverrides,
  withHiddenWidgetHeader,
  withoutInteractions,
  withoutLegend,
} from './get-widget-display-overrides';

const chartWidget: WidgetProps = {
  id: 'w1',
  widgetType: 'chart',
  chartType: 'line',
  dataSource: 'Sample ECommerce',
  dataOptions: { category: [], value: [], breakBy: [] },
  onDataPointClick: vi.fn(),
  onDataPointContextMenu: vi.fn(),
};

const textWidgetStyleOptions: TextWidgetStyleOptions = {
  bgColor: '#fff',
  html: '<p>hello</p>',
  vAlign: 'valign-middle',
};

const textWidget: WidgetProps = {
  id: 't1',
  widgetType: 'text',
  styleOptions: textWidgetStyleOptions,
};

type StyleOptionsWithHeader = { header: { hidden: boolean } };
type StyleOptionsWithLegend = { legend: { enabled: boolean } };

describe('withHiddenWidgetHeader', () => {
  it('sets styleOptions.header.hidden = true on chart widgets', () => {
    const next = withHiddenWidgetHeader(chartWidget);
    expect((next.styleOptions as unknown as StyleOptionsWithHeader).header.hidden).toBe(true);
  });

  it('preserves unrelated styleOptions fields', () => {
    const widget = {
      ...chartWidget,
      styleOptions: { subtype: 'line/basic' as const },
    } as WidgetProps;
    const next = withHiddenWidgetHeader(widget);
    expect((next.styleOptions as unknown as { subtype: string }).subtype).toBe('line/basic');
  });

  it('does not mutate the input widget', () => {
    const snapshot = JSON.parse(JSON.stringify(chartWidget));
    const { onDataPointClick, onDataPointContextMenu } = chartWidget as {
      onDataPointClick?: unknown;
      onDataPointContextMenu?: unknown;
    };
    withHiddenWidgetHeader(chartWidget);
    const currentSnapshot = JSON.parse(JSON.stringify(chartWidget));
    expect(currentSnapshot).toEqual(snapshot);
    // The round trip drops functions, so the handlers are compared by reference.
    expect(chartWidget).toHaveProperty('onDataPointClick', onDataPointClick);
    expect(chartWidget).toHaveProperty('onDataPointContextMenu', onDataPointContextMenu);
  });
});

describe('withoutLegend', () => {
  it('disables the legend on chart widgets', () => {
    const next = withoutLegend(chartWidget);
    expect((next.styleOptions as unknown as StyleOptionsWithLegend).legend.enabled).toBe(false);
  });

  it('returns text widgets unchanged', () => {
    const next = withoutLegend(textWidget);
    expect(next).toBe(textWidget);
  });
});

describe('withoutInteractions', () => {
  it('strips chart interaction handlers', () => {
    const next = withoutInteractions(chartWidget) as unknown as Record<string, unknown>;
    expect(next.onDataPointClick).toBeUndefined();
    expect(next.onDataPointContextMenu).toBeUndefined();
  });

  it('keeps non-handler props intact', () => {
    const next = withoutInteractions(chartWidget);
    expect(next.id).toBe(chartWidget.id);
    expect(next.widgetType).toBe(chartWidget.widgetType);
  });
});

describe('getWidgetDisplayOverrides', () => {
  it('composes all MVP overrides', () => {
    const next = getWidgetDisplayOverrides(chartWidget);
    const nextAsRecord = next as unknown as Record<string, unknown>;
    expect((next.styleOptions as unknown as StyleOptionsWithLegend).legend.enabled).toBe(false);
    expect((next.styleOptions as unknown as StyleOptionsWithHeader).header.hidden).toBe(true);
    expect(nextAsRecord.onDataPointClick).toBeUndefined();
  });
});
