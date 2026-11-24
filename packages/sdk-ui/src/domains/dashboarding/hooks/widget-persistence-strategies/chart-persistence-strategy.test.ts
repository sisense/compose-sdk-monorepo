import { describe, expect, it, vi } from 'vitest';

import { chartPersistenceStrategy } from './chart-persistence-strategy';
import type { WidgetPropsOfFamily } from './types';

type ChartWidgetProps = WidgetPropsOfFamily<'chart'>;

/** Wired style callbacks, read without depending on the chart-type-specific style options. */
type WiredStyleOptions = {
  navigator?: { onScrollerChange?: (min: number, max: number) => void; scrollerLocation?: unknown };
  columns?: { onColumnsResize?: (widths: number[]) => void; widths?: number[] };
};

const chart = (chartType: string, styleOptions?: object): ChartWidgetProps =>
  ({ id: 'w-a', widgetType: 'chart', chartType, dataOptions: {}, styleOptions } as never);

const styleOf = (widget: ChartWidgetProps) => widget.styleOptions as WiredStyleOptions;

describe('chartPersistenceStrategy', () => {
  describe('wire', () => {
    it('wires the navigator to emit the scroller location and chains the incoming callback', () => {
      const emit = vi.fn();
      const incoming = vi.fn();
      const wired = chartPersistenceStrategy.wire(
        chart('line', { navigator: { enabled: true, onScrollerChange: incoming } }),
        emit,
      );

      styleOf(wired).navigator?.onScrollerChange?.(10, 90);

      expect(emit).toHaveBeenCalledWith({
        styleOptions: { navigator: { scrollerLocation: { min: 10, max: 90 } } },
      });
      expect(incoming).toHaveBeenCalledWith(10, 90);
    });

    it('returns a chart without a navigator as the same object', () => {
      const widget = chart('line', { legend: { enabled: true } });

      expect(chartPersistenceStrategy.wire(widget, vi.fn())).toBe(widget);
    });

    it('wires resizable table columns to emit the widths and chains the incoming callback', () => {
      const emit = vi.fn();
      const incoming = vi.fn();
      const wired = chartPersistenceStrategy.wire(
        chart('table', { columns: { onColumnsResize: incoming } }),
        emit,
      );

      styleOf(wired).columns?.onColumnsResize?.([120, 200]);

      expect(emit).toHaveBeenCalledWith({ styleOptions: { columns: { widths: [120, 200] } } });
      expect(incoming).toHaveBeenCalledWith([120, 200]);
    });

    it('wires a table without column options (resizable by default)', () => {
      const wired = chartPersistenceStrategy.wire(chart('table', {}), vi.fn());

      expect(styleOf(wired).columns?.onColumnsResize).toBeTypeOf('function');
    });

    it.each([
      ['not resizable', { columns: { resizable: false } }],
      ['auto width', { columns: { width: 'auto', resizable: true } }],
    ])('does not wire a table whose columns are %s', (_, styleOptions) => {
      const widget = chart('table', styleOptions);

      expect(chartPersistenceStrategy.wire(widget, vi.fn())).toBe(widget);
    });

    it('does not wire a table without style options', () => {
      const widget = chart('table');

      expect(chartPersistenceStrategy.wire(widget, vi.fn())).toBe(widget);
    });

    it('does not wire columns of a chart type other than table', () => {
      const widget = chart('column', { columns: {} });

      expect(chartPersistenceStrategy.wire(widget, vi.fn())).toBe(widget);
    });

    it('wires both parts of a table with a navigator, each chaining its own callback', () => {
      const emit = vi.fn();
      const incomingScroller = vi.fn();
      const incomingResize = vi.fn();
      const wired = chartPersistenceStrategy.wire(
        chart('table', {
          navigator: { enabled: true, onScrollerChange: incomingScroller },
          columns: { onColumnsResize: incomingResize },
        }),
        emit,
      );

      styleOf(wired).navigator?.onScrollerChange?.(1, 2);
      styleOf(wired).columns?.onColumnsResize?.([50]);

      expect(emit).toHaveBeenCalledWith({
        styleOptions: { navigator: { scrollerLocation: { min: 1, max: 2 } } },
      });
      expect(emit).toHaveBeenCalledWith({ styleOptions: { columns: { widths: [50] } } });
      expect(incomingScroller).toHaveBeenCalledWith(1, 2);
      expect(incomingResize).toHaveBeenCalledWith([50]);
    });
  });

  describe('persistable', () => {
    it('keeps the navigator scroller location and the table column widths, and drops the rest', () => {
      expect(
        chartPersistenceStrategy.persistable({
          styleOptions: {
            navigator: { enabled: true, scrollerLocation: { min: 1, max: 2 } },
            columns: { widths: [10] },
            legend: { enabled: false },
          },
        }),
      ).toEqual({
        styleOptions: {
          navigator: { scrollerLocation: { min: 1, max: 2 } },
          columns: { widths: [10] },
        },
      });
    });

    it('keeps nothing from a delta without either field', () => {
      expect(
        chartPersistenceStrategy.persistable({ styleOptions: { legend: {} } }),
      ).toBeUndefined();
      expect(chartPersistenceStrategy.persistable({ customOptions: { a: 1 } })).toBeUndefined();
      expect(chartPersistenceStrategy.persistable({ title: 'T' })).toBeUndefined();
    });
  });

  describe('apply', () => {
    it('sets the scroller location on a chart with a navigator', () => {
      const applied = chartPersistenceStrategy.apply(
        chart('line', { navigator: { enabled: true } }),
        { styleOptions: { navigator: { scrollerLocation: { min: 1, max: 5 } } } },
      );

      expect(styleOf(applied).navigator).toEqual({
        enabled: true,
        scrollerLocation: { min: 1, max: 5 },
      });
    });

    it('ignores a scroller location for a chart without a navigator', () => {
      const widget = chart('line', {});

      expect(
        chartPersistenceStrategy.apply(widget, {
          styleOptions: { navigator: { scrollerLocation: { min: 1, max: 5 } } },
        }),
      ).toBe(widget);
    });

    it('sets the column widths on a resizable table, keeping the other column options', () => {
      const applied = chartPersistenceStrategy.apply(
        chart('table', { columns: { minWidth: 40 } }),
        { styleOptions: { columns: { widths: [80, 90] } } },
      );

      expect(styleOf(applied).columns).toEqual({ minWidth: 40, widths: [80, 90] });
    });

    it('ignores column widths for a table whose columns are not resizable', () => {
      const widget = chart('table', { columns: { resizable: false } });

      expect(
        chartPersistenceStrategy.apply(widget, { styleOptions: { columns: { widths: [80] } } }),
      ).toBe(widget);
    });

    it('applies both fields to a table with a navigator', () => {
      const applied = chartPersistenceStrategy.apply(
        chart('table', { navigator: { enabled: true } }),
        {
          styleOptions: {
            navigator: { scrollerLocation: { min: 0, max: 3 } },
            columns: { widths: [70] },
          },
        },
      );

      expect(styleOf(applied).navigator?.scrollerLocation).toEqual({ min: 0, max: 3 });
      expect(styleOf(applied).columns?.widths).toEqual([70]);
    });
  });
});
