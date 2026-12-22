/** @vitest-environment jsdom */
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { IndicatorChartDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types';
import type { IndicatorChartData } from '@/domains/visualizations/core/chart-data/types';
import type { IndicatorChartDesignOptions } from '@/domains/visualizations/core/chart-options-processor/translations/design-options';

import { IndicatorCanvas } from './indicator-canvas';

// Mock the theme provider
vi.mock('./infra/contexts/theme-provider', () => ({
  useThemeContext: () => ({
    themeSettings: {
      chart: {
        backgroundColor: '#ffffff',
      },
    },
  }),
}));

// Mock the Indicator class
vi.mock('./charts/indicator/chart/indicator', () => ({
  Indicator: vi.fn().mockImplementation(() => ({
    render: vi.fn(),
  })),
}));

/** Returns the indicator root element, failing the test when it is not rendered. */
function getIndicatorRoot(container: HTMLElement): Element {
  const indicatorRoot = container.querySelector('[data-testid="indicator-root"]');
  if (!indicatorRoot) throw new Error('indicator root is missing');
  return indicatorRoot;
}

describe('IndicatorCanvas', () => {
  const mockChartData = {
    type: 'indicator',
    value: 12345.67,
    secondary: 6789.12,
    min: 0,
    max: 50000,
  } as IndicatorChartData;

  const mockDataOptions = {
    value: [{ column: { name: 'Revenue', type: 'number' } }],
    secondary: [{ column: { name: 'Cost', type: 'number' } }],
    min: [{ column: { name: 'Min', type: 'number' } }],
    max: [{ column: { name: 'Max', type: 'number' } }],
  } as IndicatorChartDataOptionsInternal;

  const mockDesignOptions = {
    indicatorType: 'gauge',
    indicatorComponents: {
      title: {
        shouldBeShown: true,
        text: 'Test Indicator',
      },
    },
    forceTickerView: false,
  } as IndicatorChartDesignOptions;

  describe('Component rendering', () => {
    it('should render IndicatorCanvas component', () => {
      const { container } = render(
        <IndicatorCanvas
          chartData={mockChartData}
          dataOptions={mockDataOptions}
          designOptions={mockDesignOptions}
        />,
      );

      const indicatorRoot = container.querySelector('[data-testid="indicator-root"]');
      expect(indicatorRoot).toBeInTheDocument();
    });

    it('should render canvas element', () => {
      const { container } = render(
        <IndicatorCanvas
          chartData={mockChartData}
          dataOptions={mockDataOptions}
          designOptions={mockDesignOptions}
        />,
      );

      const canvas = container.querySelector('canvas');
      expect(canvas).toBeInTheDocument();
    });
  });

  describe('onDataPointClick event handler', () => {
    it('should call onDataPointClick when indicator is clicked', () => {
      const onDataPointClickMock = vi.fn();

      const { container } = render(
        <IndicatorCanvas
          chartData={mockChartData}
          dataOptions={mockDataOptions}
          designOptions={mockDesignOptions}
          onDataPointClick={onDataPointClickMock}
        />,
      );

      const indicatorRoot = getIndicatorRoot(container);
      expect(indicatorRoot).toHaveStyle('cursor: pointer');

      fireEvent.click(indicatorRoot);

      expect(onDataPointClickMock).toHaveBeenCalledTimes(1);
    });

    it('should pass correct IndicatorDataPoint structure to onDataPointClick', () => {
      const onDataPointClickMock = vi.fn();

      const { container } = render(
        <IndicatorCanvas
          chartData={mockChartData}
          dataOptions={mockDataOptions}
          designOptions={mockDesignOptions}
          onDataPointClick={onDataPointClickMock}
        />,
      );

      fireEvent.click(getIndicatorRoot(container));

      expect(onDataPointClickMock).toHaveBeenCalledWith(
        expect.objectContaining({
          entries: expect.objectContaining({
            value: expect.objectContaining({
              value: 12345.67,
              displayValue: '12.35K',
              dataOption: expect.objectContaining({
                column: expect.objectContaining({
                  name: 'Revenue',
                  type: 'number',
                }),
              }),
            }),
            secondary: expect.objectContaining({
              value: 6789.12,
              displayValue: '6.79K',
              dataOption: expect.objectContaining({
                column: expect.objectContaining({
                  name: 'Cost',
                  type: 'number',
                }),
              }),
            }),
            min: expect.objectContaining({
              value: 0,
              displayValue: '0',
              dataOption: expect.objectContaining({
                column: expect.objectContaining({
                  name: 'Min',
                  type: 'number',
                }),
              }),
            }),
            max: expect.objectContaining({
              value: 50000,
              displayValue: '50K',
              dataOption: expect.objectContaining({
                column: expect.objectContaining({
                  name: 'Max',
                  type: 'number',
                }),
              }),
            }),
          }),
        }),
        expect.any(Object), // MouseEvent
      );
    });

    it('should pass MouseEvent as second parameter to onDataPointClick', () => {
      const onDataPointClickMock = vi.fn();

      const { container } = render(
        <IndicatorCanvas
          chartData={mockChartData}
          dataOptions={mockDataOptions}
          designOptions={mockDesignOptions}
          onDataPointClick={onDataPointClickMock}
        />,
      );

      fireEvent.click(getIndicatorRoot(container));

      const [, nativeEvent] = onDataPointClickMock.mock.calls[0];
      expect(nativeEvent).toBeInstanceOf(Object);
      expect(nativeEvent.type).toBe('click');
    });

    it('should work with minimal dataOptions (only value)', () => {
      const onDataPointClickMock = vi.fn();
      const minimalDataOptions = {
        value: [{ column: { name: 'Revenue', type: 'number' } }],
      } as IndicatorChartDataOptionsInternal;
      const minimalChartData = {
        type: 'indicator',
        value: 12345.67,
      } as IndicatorChartData;

      const { container } = render(
        <IndicatorCanvas
          chartData={minimalChartData}
          dataOptions={minimalDataOptions}
          designOptions={mockDesignOptions}
          onDataPointClick={onDataPointClickMock}
        />,
      );

      fireEvent.click(getIndicatorRoot(container));

      expect(onDataPointClickMock).toHaveBeenCalledTimes(1);
      expect(onDataPointClickMock).toHaveBeenCalledWith(
        expect.objectContaining({
          entries: expect.objectContaining({
            value: expect.objectContaining({
              value: 12345.67,
              displayValue: '12.35K',
              dataOption: expect.objectContaining({
                column: expect.objectContaining({
                  name: 'Revenue',
                  type: 'number',
                }),
              }),
            }),
          }),
        }),
        expect.any(Object),
      );
    });
    it("formats the click event's display value with the column's number format", async () => {
      const onDataPointClickMock = vi.fn();
      const dataOptions = {
        value: [
          {
            column: { name: 'Revenue', type: 'number' },
            name: 'Total revenue',
            numberFormatConfig: { name: 'Currency', symbol: '$', prefix: true, decimalScale: 0 },
          },
        ],
      } as IndicatorChartDataOptionsInternal;

      render(
        <IndicatorCanvas
          chartData={{ type: 'indicator', value: 12345.67 }}
          dataOptions={dataOptions}
          designOptions={mockDesignOptions}
          onDataPointClick={onDataPointClickMock}
        />,
      );

      await userEvent.click(screen.getByTestId('indicator-root'));

      expect(onDataPointClickMock.mock.calls[0][0].entries.value.displayValue).toBe('$12K');
    });
  });

  describe('date measures', () => {
    const dateChartData = {
      type: 'indicator',
      value: Date.UTC(2013, 11, 4),
      valueText: '2013-12-04',
      secondary: Date.UTC(2009, 0, 1),
      secondaryText: '2009-01-01',
      min: Date.UTC(2009, 0, 1),
      minText: '2009-01-01',
      max: Date.UTC(2013, 11, 4),
      maxText: '2013-12-04',
    } satisfies IndicatorChartData;

    it('reports `#N/A` from the click callback when the date value is unavailable', async () => {
      const onDataPointClickMock = vi.fn();
      const unavailable = {
        ...dateChartData,
        value: NaN,
        valueText: 'N\\A',
      } satisfies IndicatorChartData;

      render(
        <IndicatorCanvas
          chartData={unavailable}
          dataOptions={mockDataOptions}
          designOptions={mockDesignOptions}
          onDataPointClick={onDataPointClickMock}
        />,
      );
      await userEvent.click(screen.getByTestId('indicator-root'));

      expect(onDataPointClickMock.mock.calls[0][0].entries.value.displayValue).toBe('#N/A');
    });

    it('reports the date text as the display value of every entry', async () => {
      const onDataPointClickMock = vi.fn();

      render(
        <IndicatorCanvas
          chartData={dateChartData}
          dataOptions={mockDataOptions}
          designOptions={mockDesignOptions}
          onDataPointClick={onDataPointClickMock}
        />,
      );
      await userEvent.click(screen.getByTestId('indicator-root'));

      expect(onDataPointClickMock).toHaveBeenCalledWith(
        expect.objectContaining({
          entries: expect.objectContaining({
            value: expect.objectContaining({
              value: Date.UTC(2013, 11, 4),
              displayValue: '2013-12-04',
            }),
            secondary: expect.objectContaining({ displayValue: '2009-01-01' }),
            min: expect.objectContaining({ displayValue: '2009-01-01' }),
            max: expect.objectContaining({ displayValue: '2013-12-04' }),
          }),
        }),
        expect.anything(),
      );
    });
  });
});
