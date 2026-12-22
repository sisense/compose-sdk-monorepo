/** @vitest-environment jsdom */
import { createAttribute, measureFactory } from '@sisense/sdk-data';
import type Highcharts from '@sisense/sisense-charts';
import { createEvent, fireEvent, render } from '@testing-library/react';
import get from 'lodash-es/get';

import { defined } from '@/__test-helpers__/defined';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { KpiChartDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types.js';
import { translation } from '@/infra/translation/resources/en';
import type { KpiRenderOptions, KpiStyleOptions } from '@/types.js';

import { translateKpiChartDataOptions } from '../data-options/data-options.js';
import { translateKpiStyleOptionsToDesignOptions } from '../design-options/design-options.js';
import type { KpiChartData } from '../types.js';
import { KpiChartRenderer } from './kpi-chart-renderer.js';

// `paintLog` records the interleaving of sparkline draws and `onReady` paint signals, so the
// readiness tests below can assert that the card never reports paint before the sparkline has
// drawn. `sparklineOptionsSpy` captures the options the renderer built, so the date-format tests
// can run the real tooltip formatter rather than re-deriving it.
const { paintLog, sparklineOptionsSpy, dateFormatterMock } = vi.hoisted(() => ({
  paintLog: [] as string[],
  sparklineOptionsSpy: vi.fn(),
  // Ignores the requested format so the assertions below stay on the ISO-ish text; the format
  // argument itself is asserted from `dateFormatterMock.mock.calls` where it matters.
  dateFormatterMock: vi.fn((date: Date) => date.toISOString().slice(0, 7)),
}));

vi.mock('highcharts-react-official', async () => {
  // The real HighchartsReact creates and updates its chart from a LAYOUT effect; the mock keeps
  // that timing so the paint-order assertion tests the same effect ordering production relies on.
  const { useLayoutEffect, useRef } = await import('react');
  type PointListener = (event: MouseEvent & { point: { index: number } }) => void;
  return {
    default: function MockSparkline(props: { options: Highcharts.Options }) {
      sparklineOptionsSpy(props.options);
      const { options } = props;
      const pointsRef = useRef<HTMLDivElement>(null);
      useLayoutEffect(() => {
        paintLog.push('sparkline');
      });
      // One element per drawn point, carrying a NATIVE listener that calls the point listener the
      // options hold, with the native event extended with `point` -- as Highcharts calls it from its
      // own native listener on the chart container. Native, not a React prop, so the event reaches
      // the card's React handlers, and every listener above the card, through real DOM propagation.
      useLayoutEffect(() => {
        const pointElements = Array.from(pointsRef.current?.children ?? []);
        const events = options.plotOptions?.series?.point?.events as
          | Record<string, PointListener | undefined>
          | undefined;
        const unsubscribes = pointElements.flatMap((element, index) =>
          (['click', 'contextmenu'] as const).map((type) => {
            const listener = (event: Event) => {
              if (event instanceof MouseEvent) {
                events?.[type]?.(Object.assign(event, { point: { index } }));
              }
            };
            element.addEventListener(type, listener);
            return () => element.removeEventListener(type, listener);
          }),
        );
        return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
      }, [options]);
      const data = (options.series?.[0] as Highcharts.SeriesLineOptions | undefined)?.data ?? [];
      return (
        <div>
          Mock Sparkline
          <div ref={pointsRef}>
            {data.map((_, index) => (
              <div key={index} data-testid={`mock-sparkline-point-${index}`} />
            ))}
          </div>
        </div>
      );
    },
  };
});

vi.mock('@/shared/hooks/useDateFormatter.js', () => ({
  useDateFormatter: () => dateFormatterMock,
}));

// Resolves keys called WITH interpolation params against the real en dictionary (i18next-style
// `{{param}}` substitution), so tests assert the literally rendered text -- including unit signs
// that must be baked into the interpolated values (e.g. the `%` in '82% of goal'). Keys called
// without params pass through unchanged, keeping the established assert-on-key pattern for
// plain label keys.
const translateMock = vi.fn((key: string, params?: Record<string, unknown>) => {
  if (!params) {
    return key;
  }
  const template = get(translation, key) as string | undefined;
  if (typeof template !== 'string') {
    return key;
  }
  return Object.entries(params).reduce(
    (text, [name, value]) => text.split(`{{${name}}}`).join(String(value)),
    template,
  );
});

vi.mock('react-i18next', async (importOriginal) => {
  const mod = await importOriginal<typeof import('react-i18next')>();
  return {
    ...mod,
    useTranslation: () => ({ t: translateMock }),
  };
});

const revenue = measureFactory.sum(DM.Commerce.Revenue);

const dataOptionsWithDate = translateKpiChartDataOptions({
  value: revenue,
  category: DM.Commerce.Date.Months,
});
const dataOptionsPlain = translateKpiChartDataOptions({ value: revenue });
const dataOptionsWithCustomDateFormat = translateKpiChartDataOptions({
  value: revenue,
  category: { column: DM.Commerce.Date.Months, dateFormat: 'MMMM yyyy' },
});
// A plain datetime column, as opposed to a `DateDimension` level: `normalizeColumn` inherits no
// `dateFormat` from it, which is how a DATE category reaches the renderer without one. (A numeric
// column would carry no format either, but it is not a date category at all -- see the
// 'a category that is not a date' suite.)
const dataOptionsWithFormatlessCategory = translateKpiChartDataOptions({
  value: revenue,
  category: createAttribute({
    name: 'OrderTimestamp',
    type: 'datetime',
    expression: '[Commerce.Date (Timestamp)]',
  }),
});
const dataOptionsWithTextCategory = translateKpiChartDataOptions({
  value: revenue,
  category: DM.Commerce.Gender,
});
const dataOptionsWithColoredCategory = translateKpiChartDataOptions({
  value: revenue,
  category: { column: DM.Commerce.Date.Months, color: '#ff00ff' },
});

/** Reads `element`'s parent, failing loudly (not with a silent `null`) if it has none. */
function requireParent(element: Element | null): HTMLElement {
  const parent = element?.parentElement;
  if (!parent) {
    throw new Error('Expected element to have a parent');
  }
  return parent;
}

/**
 * Runs the tooltip formatter the renderer built for its sparkline, over the given point context.
 * Fails loudly when the card mounted no sparkline at all (no spy output) or its tooltip carries no
 * formatter, so a card that silently dropped its sparkline reports that rather than an opaque
 * `TypeError` from reading `tooltip` off `undefined`.
 *
 * The context is cast rather than built in full: a real one carries ~20 more members, none of
 * which the formatter touches — only `x`, `y` and the point's own data object.
 */
function formatSparklineTooltip(point: Partial<Highcharts.TooltipFormatterContextObject>): string {
  const options = sparklineOptionsSpy.mock.calls.at(-1)?.[0] as Highcharts.Options | undefined;
  if (!options) {
    throw new Error('Expected the card to have mounted a sparkline, but nothing was rendered');
  }
  // Narrowed to what this tooltip's own formatter is: Highcharts types the option as returning
  // `string | false | array | null` and taking a second `tooltip` argument, neither of which the
  // KPI sparkline's formatter uses.
  const formatter = options.tooltip?.formatter as
    | ((this: Highcharts.TooltipFormatterContextObject) => string)
    | undefined;
  if (!formatter) {
    throw new Error("Expected the sparkline's tooltip to carry a formatter");
  }
  return formatter.call(point as Highcharts.TooltipFormatterContextObject);
}

/** Reads the CSS `flex-direction` of `element`'s parent, failing loudly if it has none. */
function parentFlexDirection(element: HTMLElement): string {
  return getComputedStyle(requireParent(element)).flexDirection;
}

/** Builds a 'lg'-tier rect (per `use-size-tier.ts` thresholds) unless overridden. */
function mockCardSize(width = 600, height = 300) {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    width,
    height,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
}

describe('KpiChartRenderer', () => {
  beforeEach(() => {
    translateMock.mockClear();
    paintLog.length = 0;
    sparklineOptionsSpy.mockClear();
    dateFormatterMock.mockClear();
    // Default to a roomy card so tier-driven degradation doesn't interfere with unrelated
    // assertions; the tier-degradation tests below override this per case.
    mockCardSize();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the title and formatted headline value', () => {
    const chartData: KpiChartData = {
      type: 'kpi',
      hasRows: true,
      value: 1500,
      valueTitle: 'Total Revenue',
    };
    const { getByText } = render(
      <KpiChartRenderer
        chartData={chartData}
        dataOptions={dataOptionsPlain}
        designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsPlain)}
      />,
    );
    expect(getByText('Total Revenue')).toBeTruthy();
    expect(getByText('1.5K')).toBeTruthy();
  });

  it('renders the title with the configured text style instead of the uppercase default', () => {
    const chartData: KpiChartData = {
      type: 'kpi',
      hasRows: true,
      value: 1500,
      valueTitle: 'Total Revenue',
    };
    const { getByText } = render(
      <KpiChartRenderer
        chartData={chartData}
        dataOptions={dataOptionsPlain}
        designOptions={translateKpiStyleOptionsToDesignOptions(
          { title: { textStyle: { textTransform: 'none', fontWeight: '400' } } },
          dataOptionsPlain,
        )}
      />,
    );
    expect(getByText('Total Revenue')).toHaveStyle({
      'text-transform': 'none',
      'font-weight': '400',
      'letter-spacing': 'normal',
    });
  });

  it('defaults the value color to the first theme palette color (indicator parity)', () => {
    const chartData: KpiChartData = {
      type: 'kpi',
      hasRows: true,
      value: 1500,
      valueTitle: 'Total Revenue',
    };
    const { getByText } = render(
      <KpiChartRenderer
        chartData={chartData}
        dataOptions={dataOptionsPlain}
        designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsPlain)}
      />,
    );
    // Default theme variantColors[0].
    expect(getByText('1.5K')).toHaveStyle({ color: '#00cee6' });
  });

  it('applies title toggles, a fixed px text size, and the measure-resolved value color', () => {
    const chartData: KpiChartData = {
      type: 'kpi',
      hasRows: true,
      value: 42,
      valueTitle: 'Total Revenue',
      // The measure-resolved color (resolveValueColor over dataOptions.value.color) -- the
      // only static-coloring mechanism after KpiValueStyleOptions.color was dropped.
      valueColor: '#ff0000',
    };
    const { getByText, queryByText, rerender } = render(
      <KpiChartRenderer
        chartData={chartData}
        dataOptions={dataOptionsPlain}
        designOptions={translateKpiStyleOptionsToDesignOptions(
          { value: { textSize: 24 }, title: { text: 'Custom Title' } },
          dataOptionsPlain,
        )}
      />,
    );
    expect(getByText('Custom Title')).toBeTruthy();
    expect(getByText('42')).toHaveStyle({ 'font-size': '24px', color: '#ff0000' });

    rerender(
      <KpiChartRenderer
        chartData={chartData}
        dataOptions={dataOptionsPlain}
        designOptions={translateKpiStyleOptionsToDesignOptions(
          { title: { enabled: false } },
          dataOptionsPlain,
        )}
      />,
    );
    expect(queryByText('Total Revenue')).toBeNull();
  });

  it('resolves title-section visibility from enabled and the showValueTitle/showCategoryTitle parts', () => {
    const chartData: KpiChartData = {
      type: 'kpi',
      hasRows: true,
      value: 1500,
      valueTitle: 'Total Revenue',
      valuePeriodMs: Date.UTC(2020, 5, 15),
    };
    const { getByText, queryByText, rerender } = render(
      <KpiChartRenderer
        chartData={chartData}
        dataOptions={dataOptionsWithDate}
        designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
      />,
    );
    // Default: both parts render.
    expect(getByText('Total Revenue')).toBeTruthy();
    expect(getByText('2020-06')).toBeTruthy();

    // showCategoryTitle: false hides only the caption.
    rerender(
      <KpiChartRenderer
        chartData={chartData}
        dataOptions={dataOptionsWithDate}
        designOptions={translateKpiStyleOptionsToDesignOptions(
          { title: { showCategoryTitle: false } },
          dataOptionsWithDate,
        )}
      />,
    );
    expect(queryByText('2020-06')).toBeNull();
    expect(getByText('Total Revenue')).toBeTruthy();

    // showValueTitle: false hides only the title text; the caption alone still renders.
    rerender(
      <KpiChartRenderer
        chartData={chartData}
        dataOptions={dataOptionsWithDate}
        designOptions={translateKpiStyleOptionsToDesignOptions(
          { title: { showValueTitle: false } },
          dataOptionsWithDate,
        )}
      />,
    );
    expect(getByText('2020-06')).toBeTruthy();
    expect(queryByText('Total Revenue')).toBeNull();

    // Both parts opted out: the whole title area disappears (KpiTitle renders null).
    rerender(
      <KpiChartRenderer
        chartData={chartData}
        dataOptions={dataOptionsWithDate}
        designOptions={translateKpiStyleOptionsToDesignOptions(
          { title: { showValueTitle: false, showCategoryTitle: false } },
          dataOptionsWithDate,
        )}
      />,
    );
    expect(document.querySelector('[data-kpi-area="title"]')).toBeNull();

    // enabled: false switches the whole section off even though both parts default to visible.
    rerender(
      <KpiChartRenderer
        chartData={chartData}
        dataOptions={dataOptionsWithDate}
        designOptions={translateKpiStyleOptionsToDesignOptions(
          { title: { enabled: false } },
          dataOptionsWithDate,
        )}
      />,
    );
    expect(document.querySelector('[data-kpi-area="title"]')).toBeNull();
  });

  describe('a category that is not a date', () => {
    const chartData: KpiChartData = {
      type: 'kpi',
      hasRows: true,
      value: 1500,
      valueTitle: 'Total Revenue',
      // The data layer leaves `valuePeriodMs` unset for a dateless category and names the bucket
      // with its display text instead.
      categoryDisplayValue: 'Female',
      sparklinePoints: [
        { x: 0, y: 1200, categoryDisplayValue: 'Male' },
        { x: 1, y: 1500, categoryDisplayValue: 'Female' },
      ],
    };

    const renderCard = (styleOptions = {}) =>
      render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithTextCategory}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            styleOptions,
            dataOptionsWithTextCategory,
          )}
        />,
      );

    it("captions the card with the bucket's own text, where a date category shows its period", () => {
      const { getByText } = renderCard();

      expect(getByText('Female')).toBeTruthy();
      expect(dateFormatterMock).not.toHaveBeenCalled();
    });

    it('hides that caption under showCategoryTitle: false, same as the period caption', () => {
      const { queryByText, getByText } = renderCard({ title: { showCategoryTitle: false } });

      expect(queryByText('Female')).toBeNull();
      expect(getByText('Total Revenue')).toBeTruthy();
    });

    it('names each sparkline point by its bucket text rather than formatting the ordinal x as a date', () => {
      renderCard();
      const result = formatSparklineTooltip({
        x: 1,
        y: 1500,
        // Double-cast: a real point carries ~20 more members, none of which the formatter reads —
        // only the data object it was built from.
        point: { options: { categoryDisplayValue: 'Female' } } as unknown as Highcharts.Point,
      });

      expect(result).toContain('Female');
      expect(dateFormatterMock).not.toHaveBeenCalled();
    });
  });

  describe('title.align', () => {
    const chartData: KpiChartData = {
      type: 'kpi',
      hasRows: true,
      value: 1500,
      valueTitle: 'Total Revenue',
      valuePeriodMs: Date.UTC(2020, 5, 15),
    };

    const renderWithAlign = (styleOptions: KpiStyleOptions) => {
      render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions(styleOptions, dataOptionsWithDate)}
        />,
      );
      const titleArea = document.querySelector('[data-kpi-area="title"]');
      expect(titleArea).toBeTruthy();
      return getComputedStyle(titleArea as Element).justifyContent;
    };

    it('defaults to space-between, pushing the title text and the caption apart', () => {
      expect(renderWithAlign({})).toBe('space-between');
    });

    it.each([
      ['left', 'flex-start'],
      ['right', 'flex-end'],
      ['center', 'center'],
      ['space-between', 'space-between'],
    ] as const)(
      "maps title.align '%s' to the flex-relative justify-content '%s' (RTL-safe -- never 'left'/'right')",
      (align, expected) => {
        expect(renderWithAlign({ title: { align } })).toBe(expected);
      },
    );
  });

  describe("the category data option's dateFormat", () => {
    const JUNE_15_2020 = Date.UTC(2020, 5, 15);
    const chartData: KpiChartData = {
      type: 'kpi',
      hasRows: true,
      value: 1500,
      valueTitle: 'Total Revenue',
      valuePeriodMs: JUNE_15_2020,
      sparklinePoints: [
        { x: Date.UTC(2020, 4, 15), y: 1200 },
        { x: JUNE_15_2020, y: 1500 },
      ],
    };

    it('formats both the period caption and the sparkline tooltip when set explicitly', () => {
      render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithCustomDateFormat}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            {},
            dataOptionsWithCustomDateFormat,
          )}
        />,
      );

      expect(dateFormatterMock).toHaveBeenCalledWith(new Date(JUNE_15_2020), 'MMMM yyyy');

      dateFormatterMock.mockClear();
      formatSparklineTooltip({ x: JUNE_15_2020, y: 1500 });
      expect(dateFormatterMock).toHaveBeenCalledWith(new Date(JUNE_15_2020), 'MMMM yyyy');
    });

    it("honors the level attribute's own format when the consumer set none, matching other charts", () => {
      render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
        />,
      );

      // `DateDimension.Months` carries 'yyyy-MM'; `normalizeColumn` copies it onto the column.
      expect(dateFormatterMock).toHaveBeenCalledWith(new Date(JUNE_15_2020), 'yyyy-MM');

      dateFormatterMock.mockClear();
      formatSparklineTooltip({ x: JUNE_15_2020, y: 1500 });
      expect(dateFormatterMock).toHaveBeenCalledWith(new Date(JUNE_15_2020), 'yyyy-MM');
    });

    it('falls back to the card defaults when the category carries no format at all', () => {
      render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithFormatlessCategory}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            {},
            dataOptionsWithFormatlessCategory,
          )}
        />,
      );

      expect(dateFormatterMock).toHaveBeenCalledWith(new Date(JUNE_15_2020), 'MMM yyyy');

      dateFormatterMock.mockClear();
      formatSparklineTooltip({ x: JUNE_15_2020, y: 1500 });
      expect(dateFormatterMock).toHaveBeenCalledWith(new Date(JUNE_15_2020), 'MMM d, yyyy');
    });
  });

  describe('sparkline tooltip', () => {
    const JUNE_15_2020 = Date.UTC(2020, 5, 15);
    const chartData: KpiChartData = {
      type: 'kpi',
      hasRows: true,
      value: 1500,
      valueTitle: 'Total Revenue',
      valuePeriodMs: JUNE_15_2020,
      sparklinePoints: [
        { x: Date.UTC(2020, 4, 15), y: 1200 },
        { x: JUNE_15_2020, y: 1500 },
      ],
    };

    const renderWithCardBackground = (backgroundColor?: string) =>
      render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            backgroundColor ? { card: { backgroundColor } } : {},
            dataOptionsWithDate,
          )}
        />,
      );

    it("leads with the measure's title, like the series name in other chart tooltips", () => {
      renderWithCardBackground();
      expect(formatSparklineTooltip({ x: JUNE_15_2020, y: 1500 })).toContain('Total Revenue');
    });

    it('colors the value with the accent even when the sparkline itself was recolored for the card', () => {
      // A white card pushes the sparkline off the accent (poor contrast against white) and onto the
      // theme text color -- but the tooltip has its own white body, so it keeps the accent.
      renderWithCardBackground('#ffffff');
      const seriesColor = (
        (sparklineOptionsSpy.mock.calls.at(-1)?.[0] as Highcharts.Options)
          .series?.[0] as Highcharts.SeriesLineOptions
      ).color;

      expect(seriesColor).not.toBe('#00cee6');
      expect(formatSparklineTooltip({ x: JUNE_15_2020, y: 1500 })).toContain('color:#00cee6');
    });
  });

  describe("the sparkline's color", () => {
    const JUNE_15_2020 = Date.UTC(2020, 5, 15);
    const chartData: KpiChartData = {
      type: 'kpi',
      hasRows: true,
      value: 1500,
      valueTitle: 'Total Revenue',
      valuePeriodMs: JUNE_15_2020,
      sparklinePoints: [
        { x: Date.UTC(2020, 4, 15), y: 1200 },
        { x: JUNE_15_2020, y: 1500 },
      ],
    };

    const renderWith = (dataOptions: KpiChartDataOptionsInternal, styleOptions = {}) => {
      render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptions}
          designOptions={translateKpiStyleOptionsToDesignOptions(styleOptions, dataOptions)}
        />,
      );
      return (
        (sparklineOptionsSpy.mock.calls.at(-1)?.[0] as Highcharts.Options)
          .series?.[0] as Highcharts.SeriesLineOptions
      ).color;
    };

    it("takes the category column's color, since the sparkline draws the category series", () => {
      expect(renderWith(dataOptionsWithColoredCategory)).toBe('#ff00ff');
    });

    it('falls back to the theme accent when the category carries no color', () => {
      expect(renderWith(dataOptionsWithDate)).toBe('#00cee6');
    });

    it('carries that color into the tooltip, which sits off the card', () => {
      renderWith(dataOptionsWithColoredCategory);

      expect(formatSparklineTooltip({ x: JUNE_15_2020, y: 1500 })).toContain('color:#ff00ff');
    });

    it('still yields to the contrast guard on a card background it would vanish against', () => {
      // The authored color loses to legibility, exactly as the accent does -- see
      // `resolveSparklineColor`. Magenta on magenta would otherwise be an invisible line.
      const seriesColor = renderWith(dataOptionsWithColoredCategory, {
        card: { backgroundColor: '#ff00ff' },
      });

      expect(seriesColor).not.toBe('#ff00ff');
    });

    it('ignores conditional coloring, which has no single value to test for a whole series', () => {
      const conditionalCategory = translateKpiChartDataOptions({
        value: revenue,
        category: {
          column: DM.Commerce.Date.Months,
          color: {
            type: 'conditional',
            conditions: [{ color: '#ff00ff', expression: '0', operator: '>' }],
            defaultColor: '#123456',
          },
        },
      });

      expect(renderWith(conditionalCategory)).toBe('#00cee6');
    });
  });

  it('renders a conditional icon next to the value', () => {
    const chartData: KpiChartData = {
      type: 'kpi',
      hasRows: true,
      value: 150,
      valueTitle: 'Total Revenue',
    };
    const { getByText } = render(
      <KpiChartRenderer
        chartData={chartData}
        dataOptions={dataOptionsPlain}
        designOptions={translateKpiStyleOptionsToDesignOptions(
          {
            value: {
              conditionalIcons: [
                {
                  icon: { type: 'text', value: '✓', color: '#00aa00' },
                  expression: '100',
                  operator: '>',
                },
              ],
            },
          },
          dataOptionsPlain,
        )}
      />,
    );
    const icon = getByText('✓');
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(icon).toHaveStyle({ color: '#00aa00' });
  });

  describe('card background contrast (onColor)', () => {
    const chartData: KpiChartData = {
      type: 'kpi',
      hasRows: true,
      value: 42,
      valueTitle: 'Total Revenue',
    };

    it('does not force white value/title text on a light or white custom card background', () => {
      const { getByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            { card: { backgroundColor: '#ffffff' } },
            dataOptionsPlain,
          )}
        />,
      );
      expect(getByText('42')).toHaveStyle({ color: '#00cee6' });
      expect(getByText('Total Revenue')).not.toHaveStyle({ color: '#ffffff' });
    });

    it('keeps the palette value color and forces only the title white on a dark custom card background', () => {
      const { getByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            { card: { backgroundColor: '#000000' } },
            dataOptionsPlain,
          )}
        />,
      );
      // Indicator parity: the value keeps the palette color even on a dark background;
      // only the title follows the onColor white-switch.
      expect(getByText('42')).toHaveStyle({ color: '#00cee6' });
      expect(getByText('Total Revenue')).toHaveStyle({ color: '#ffffff' });
    });
  });

  describe('comparison variants', () => {
    it('renders a previous-period delta with an arrow, percent, and translated label', () => {
      const chartData: KpiChartData = {
        type: 'kpi',
        hasRows: true,
        value: 120,
        valueTitle: 'Total Revenue',
        comparison: {
          type: 'previous-period',
          baseline: 100,
          deltaValue: 20,
          deltaPercent: 20,
          labelKey: 'kpi.comparison.vsPriorMonth',
        },
      };
      const { getByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
        />,
      );
      expect(getByText('▲')).toBeTruthy();
      expect(getByText('+20.00%')).toBeTruthy();
      expect(translateMock).toHaveBeenCalledWith('kpi.comparison.vsPriorMonth');
      expect(getByText('kpi.comparison.vsPriorMonth (100)')).toBeTruthy();
    });

    it("formats a delta readout with the comparison measure's own numberFormatConfig", () => {
      const cost = measureFactory.sum(DM.Commerce.Cost);
      const dataOptions = translateKpiChartDataOptions({
        value: revenue,
        comparison: {
          type: 'delta',
          value: { column: cost, numberFormatConfig: { decimalScale: 0 } },
        },
      });
      const chartData: KpiChartData = {
        type: 'kpi',
        hasRows: true,
        value: 112.345,
        valueTitle: 'Total Revenue',
        comparison: {
          type: 'delta',
          baseline: 100,
          deltaValue: 12.345,
          deltaPercent: 12.345,
          label: 'Total Cost',
        },
      };
      const { getByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptions}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            { comparison: { display: 'value' } },
            dataOptions,
          )}
        />,
      );
      // decimalScale 0 from the comparison measure — not the headline's default 'auto' (12.35).
      expect(getByText('+12')).toBeTruthy();
    });

    it("falls back to the headline's numberFormatConfig when onBeforeRender swaps the comparison type away from the original measure's", () => {
      // Same dataOptions/chartData fixture as the delta test above -- dataOptions.comparison is a
      // 'delta' measure with decimalScale: 0. onBeforeRender then swaps the *displayed*
      // comparison to a 'target' shape entirely. The type-match guard must notice the mismatch
      // ('target' !== 'delta') and refuse to honor the original delta measure's config against
      // the swapped-in target readout -- falling back to the headline's own ('auto') config
      // instead, not silently misapplying the delta measure's decimalScale: 0.
      const cost = measureFactory.sum(DM.Commerce.Cost);
      const dataOptions = translateKpiChartDataOptions({
        value: revenue,
        comparison: {
          type: 'delta',
          value: { column: cost, numberFormatConfig: { decimalScale: 0 } },
        },
      });
      const chartData: KpiChartData = {
        type: 'kpi',
        hasRows: true,
        value: 112.345,
        valueTitle: 'Total Revenue',
        comparison: {
          type: 'delta',
          baseline: 100,
          deltaValue: 12.345,
          deltaPercent: 12.345,
          label: 'Total Cost',
        },
      };
      const { getByText, queryByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptions}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            { comparison: { display: 'both' } },
            dataOptions,
          )}
          onBeforeRender={(renderOptions: KpiRenderOptions) => ({
            ...renderOptions,
            comparison: {
              type: 'target' as const,
              target: 120,
              percentOfTarget: 83.3333,
              toGo: 12.345,
              label: 'Goal',
            },
          })}
        />,
      );
      // 'auto' decimalScale (the headline's default, no config on this fixture) -- NOT the delta
      // measure's decimalScale: 0 (which would render '12 to go').
      expect(getByText('12.35 to go')).toBeTruthy();
      expect(queryByText('12 to go')).toBeNull();
    });

    it('colors a delta comparison via resolveComparisonColor and can hide its icon', () => {
      const chartData: KpiChartData = {
        type: 'kpi',
        hasRows: true,
        value: 80,
        valueTitle: 'Churn',
        comparison: {
          type: 'delta',
          baseline: 100,
          deltaValue: -20,
          deltaPercent: -20,
          label: 'vs cost budget',
        },
      };
      const { getByText, queryByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            { comparison: { showIcon: false, color: { type: 'uniform', color: '#222222' } } },
            dataOptionsPlain,
          )}
        />,
      );
      expect(queryByText('▼')).toBeNull();
      expect(getByText('-20.00%')).toHaveStyle({ color: '#222222' });
    });

    it('falls back to the default text color for a zero-baseline delta (no conditional match, no sign-based color)', () => {
      // deltaPercent is undefined (zero baseline) -- metricFor must not fall back to the
      // absolute deltaValue (150) for coloring, which would otherwise both sign-color it green
      // (no color options) and match a `> 100` condition.
      const chartData: KpiChartData = {
        type: 'kpi',
        hasRows: true,
        value: 250,
        valueTitle: 'Total Revenue',
        comparison: {
          type: 'delta',
          baseline: 0,
          deltaValue: 150,
          deltaPercent: undefined,
          label: 'vs cost budget',
        },
      };
      const { getByText, queryByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            {
              comparison: {
                conditionalIcons: [
                  { icon: { type: 'text', value: '✓' }, expression: '100', operator: '>' },
                ],
              },
            },
            dataOptionsPlain,
          )}
        />,
      );
      const deltaText = getByText('+150');
      expect(deltaText).not.toHaveStyle({ color: '#4CAF50' });
      expect(deltaText).not.toHaveStyle({ color: '#E53935' });
      expect(queryByText('✓')).toBeNull();
    });

    it('renders the target readout per comparison.display (percent by default, value, both)', () => {
      const chartData: KpiChartData = {
        type: 'kpi',
        hasRows: true,
        value: 750000,
        valueTitle: 'Total Cost',
        numberFormatConfig: { name: 'Currency', symbol: '$' },
        comparison: {
          type: 'target',
          target: 1000000,
          percentOfTarget: 82,
          toGo: 250000,
          label: 'Total Cost',
        },
      };
      const { getByText, queryByText, rerender } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsPlain)}
        />,
      );
      // Default display is 'percent': ONLY the percent-of-goal line (user-approved mapping --
      // this consciously changed the default target appearance from two lines to one). The
      // literal rendered text must carry the percent sign -- the en template is
      // '{{percent}} of goal ({{goalValue}})', so the sign must be baked into the interpolated
      // value, and the goal value is formatted with the comparison's number format.
      expect(getByText('82% of goal ($1M)')).toBeTruthy();
      expect(queryByText('$250K to go')).toBeNull();
      expect(translateMock).toHaveBeenCalledWith('kpi.target.ofGoal', {
        percent: '82%',
        goal: 'Total Cost',
        goalValue: '$1M',
      });

      rerender(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            { comparison: { display: 'value' } },
            dataOptionsPlain,
          )}
        />,
      );
      // 'value': ONLY the amount-to-go line, promoted to the primary readout.
      expect(queryByText('82% of goal ($1M)')).toBeNull();
      expect(getByText('$250K to go')).toBeTruthy();
      expect(translateMock).toHaveBeenCalledWith('kpi.target.toGo', { value: '$250K' });

      rerender(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            { comparison: { display: 'both' } },
            dataOptionsPlain,
          )}
        />,
      );
      // 'both': percent primary + amount-to-go secondary (the pre-change look).
      expect(getByText('82% of goal ($1M)')).toBeTruthy();
      expect(getByText('$250K to go')).toBeTruthy();
    });

    it('renders consumer ofGoalText/toGoText override templates in the readout AND the aria-label', () => {
      const chartData: KpiChartData = {
        type: 'kpi',
        hasRows: true,
        value: 750000,
        valueTitle: 'Total Cost',
        numberFormatConfig: { name: 'Currency', symbol: '$' },
        comparison: {
          type: 'target',
          target: 1000000,
          percentOfTarget: 82,
          toGo: 250000,
          label: 'Total Cost',
        },
      };
      const { getByRole, getByText, queryByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            {
              comparison: {
                display: 'both',
                ofGoalText: '{{percent}} of {{goal}} target',
                toGoText: '{{value}} remaining',
              },
            },
            dataOptionsPlain,
          )}
        />,
      );
      expect(getByText('82% of Total Cost target')).toBeTruthy();
      expect(getByText('$250K remaining')).toBeTruthy();
      expect(queryByText('82% of goal ($1M)')).toBeNull();
      expect(queryByText('$250K to go')).toBeNull();
      // The aria summary voices the same overridden strings the card shows.
      expect(getByRole('figure')).toHaveAttribute(
        'aria-label',
        'Total Cost, $750K, 82% of Total Cost target, $250K remaining',
      );
    });

    it('renders a fractional percent-of-goal without integer rounding', () => {
      const chartData: KpiChartData = {
        type: 'kpi',
        hasRows: true,
        value: 100,
        valueTitle: 'Total Revenue',
        comparison: {
          type: 'target',
          target: 120,
          percentOfTarget: 83.3333,
          toGo: 20,
          label: 'Goal',
        },
      };
      const { getByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsPlain)}
        />,
      );
      expect(getByText('83.33% of goal (120)')).toBeTruthy();
      expect(translateMock).toHaveBeenCalledWith('kpi.target.ofGoal', {
        percent: '83.33%',
        goal: 'Goal',
        goalValue: '120',
      });
    });

    it('renders a value comparison as a label plus its own formatted number', () => {
      const chartData: KpiChartData = {
        type: 'kpi',
        hasRows: true,
        value: 150,
        valueTitle: 'Total Revenue',
        comparison: {
          type: 'value',
          value: 250000,
          label: 'Total Cost',
          color: '#00aa00',
          numberFormatConfig: { name: 'Currency', symbol: '$' },
        },
      };
      const { getByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsPlain)}
        />,
      );
      expect(getByText('$250K')).toHaveStyle({ color: '#00aa00' });
      expect(getByText('Total Cost')).toBeTruthy();
    });

    it('honors designOptions.comparison.label as an override of the data-driven label', () => {
      const chartData: KpiChartData = {
        type: 'kpi',
        hasRows: true,
        value: 120,
        valueTitle: 'Total Revenue',
        comparison: {
          type: 'delta',
          baseline: 100,
          deltaValue: 20,
          deltaPercent: 20,
          label: 'data-driven label',
        },
      };
      const { getByText, queryByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            { comparison: { label: 'style override label' } },
            dataOptionsPlain,
          )}
        />,
      );
      expect(getByText('style override label')).toBeTruthy();
      expect(queryByText('data-driven label')).toBeNull();
    });
  });

  describe('comparison conditional icons', () => {
    const previousPeriodData = (deltaPercent: number): KpiChartData => ({
      type: 'kpi',
      hasRows: true,
      value: 120,
      valueTitle: 'Total Revenue',
      comparison: {
        type: 'previous-period',
        baseline: 100,
        deltaValue: deltaPercent,
        deltaPercent,
        labelKey: 'kpi.comparison.vsPriorMonth',
      },
    });

    it('shows the first matching icon for a previous-period comparison, evaluated against deltaPercent', () => {
      const { getByText } = render(
        <KpiChartRenderer
          chartData={previousPeriodData(20)}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            {
              comparison: {
                conditionalIcons: [
                  // Both match deltaPercent=20 -- the first must win.
                  {
                    icon: { type: 'text', value: '🔥', color: '#aa5500' },
                    expression: '10',
                    operator: '>',
                  },
                  {
                    icon: { type: 'text', value: '✓', color: '#00aa00' },
                    expression: '0',
                    operator: '>',
                  },
                ],
              },
            },
            dataOptionsWithDate,
          )}
        />,
      );
      const icon = getByText('🔥');
      expect(icon).toHaveAttribute('aria-hidden', 'true');
      expect(icon).toHaveStyle({ color: '#aa5500' });
    });

    it('evaluates target comparison icon conditions against percentOfTarget', () => {
      const chartData: KpiChartData = {
        type: 'kpi',
        hasRows: true,
        value: 82,
        valueTitle: 'Total Revenue',
        comparison: {
          type: 'target',
          target: 100,
          percentOfTarget: 82,
          toGo: 18,
          label: 'Goal',
        },
      };
      const { getByText, rerender, queryByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            {
              comparison: {
                // Matches percentOfTarget=82 but NOT deltaValue/toGo -- proves the metric used.
                conditionalIcons: [
                  { icon: { type: 'text', value: '⚑' }, expression: '80', operator: '>' },
                ],
              },
            },
            dataOptionsPlain,
          )}
        />,
      );
      expect(getByText('⚑')).toHaveAttribute('aria-hidden', 'true');

      rerender(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            {
              comparison: {
                conditionalIcons: [
                  { icon: { type: 'text', value: '⚑' }, expression: '90', operator: '>' },
                ],
              },
            },
            dataOptionsPlain,
          )}
        />,
      );
      expect(queryByText('⚑')).toBeNull();
    });

    it('renders no icon when no condition matches', () => {
      const { queryByText } = render(
        <KpiChartRenderer
          chartData={previousPeriodData(-5)}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            {
              comparison: {
                conditionalIcons: [
                  { icon: { type: 'text', value: '✓' }, expression: '0', operator: '>' },
                ],
              },
            },
            dataOptionsWithDate,
          )}
        />,
      );
      expect(queryByText('✓')).toBeNull();
    });

    it('never renders an icon for a value-type comparison (conditions not applicable)', () => {
      const chartData: KpiChartData = {
        type: 'kpi',
        hasRows: true,
        value: 150,
        valueTitle: 'Total Revenue',
        comparison: { type: 'value', value: 999, label: 'Total Cost' },
      };
      const { queryByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            {
              comparison: {
                // Would match value=999 if it were (incorrectly) evaluated.
                conditionalIcons: [
                  { icon: { type: 'text', value: '✓' }, expression: '0', operator: '>' },
                ],
              },
            },
            dataOptionsPlain,
          )}
        />,
      );
      expect(queryByText('✓')).toBeNull();
    });
  });

  describe('layouts', () => {
    const chartData: KpiChartData = {
      type: 'kpi',
      hasRows: true,
      value: 90,
      valueTitle: 'Total Revenue',
      comparison: {
        type: 'delta',
        baseline: 100,
        deltaValue: -10,
        deltaPercent: -10,
        label: 'vs cost',
      },
    };

    // The grid template (columns/rows/areas) is now identical across layouts -- 'standard' and
    // 'comparison-first' only differ in the CSS `order` of the BodySlot wrapping value/comparison
    // (see kpi-card.tsx's valueOrderFor/comparisonOrderFor), not in the CardRoot grid itself.
    it('uses the shared single-column grid template and keeps subcomponent DOM order in the standard layout', () => {
      const { container, getByRole } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsPlain)}
        />,
      );
      const figure = getByRole('figure');
      expect(figure).toHaveAttribute('data-kpi-layout', 'standard');
      expect(getComputedStyle(figure).gridTemplateColumns).toBe('1fr');

      const areas = Array.from(container.querySelectorAll('[data-kpi-area]')).map((el) =>
        el.getAttribute('data-kpi-area'),
      );
      expect(areas).toEqual(['title', 'body', 'value', 'comparison']);

      // Value reads first (order 0), comparison second (order 1) -- matches DOM order, so no
      // visual reordering happens in the standard layout.
      const valueSlot = requireParent(container.querySelector('[data-kpi-area="value"]'));
      const comparisonSlot = requireParent(container.querySelector('[data-kpi-area="comparison"]'));
      expect(getComputedStyle(valueSlot).order).toBe('0');
      expect(getComputedStyle(comparisonSlot).order).toBe('1');
    });

    it('keeps the shared grid template and DOM order in the comparison-first layout, but visually swaps value/comparison via CSS order', () => {
      const { container, getByRole } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            { layout: 'comparison-first' },
            dataOptionsPlain,
          )}
        />,
      );
      const figure = getByRole('figure');
      expect(figure).toHaveAttribute('data-kpi-layout', 'comparison-first');
      expect(getComputedStyle(figure).gridTemplateColumns).toBe('1fr');

      const areas = Array.from(container.querySelectorAll('[data-kpi-area]')).map((el) =>
        el.getAttribute('data-kpi-area'),
      );
      // DOM order is unaffected by the layout swap -- only the CSS `order` below changes -- so
      // tab/reading order stays consistent regardless of which one currently reads as "headline".
      expect(areas).toEqual(['title', 'body', 'value', 'comparison']);

      // Comparison now reads first (order 0, the headline position), value second (order 1).
      const valueSlot = requireParent(container.querySelector('[data-kpi-area="value"]'));
      const comparisonSlot = requireParent(container.querySelector('[data-kpi-area="comparison"]'));
      expect(getComputedStyle(valueSlot).order).toBe('1');
      expect(getComputedStyle(comparisonSlot).order).toBe('0');
    });
  });

  describe('size-tier degradation', () => {
    const chartData: KpiChartData = {
      type: 'kpi',
      hasRows: true,
      value: 90,
      valueTitle: 'Total Revenue',
      comparison: {
        type: 'delta',
        baseline: 100,
        deltaValue: -10,
        deltaPercent: -10,
        label: 'vs cost',
      },
      sparklinePoints: [
        { x: 1, y: 100 },
        { x: 2, y: 90 },
      ],
    };

    it('hides the sparkline and collapses the comparison to one line at the xs tier', () => {
      mockCardSize(150, 90); // < 200x120 -> xs
      const { getByRole, queryByText, getByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
        />,
      );
      expect(getByRole('figure')).toHaveAttribute('data-kpi-tier', 'xs');
      expect(queryByText('Mock Sparkline')).toBeNull();
      expect(parentFlexDirection(requireParent(getByText('-10.00%')))).toBe('row');
    });

    it('shows the sparkline but still collapses the comparison to one line at the sm tier', () => {
      mockCardSize(250, 150); // >= 200x120, < 320x180 -> sm
      const { getByRole, getByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
        />,
      );
      expect(getByRole('figure')).toHaveAttribute('data-kpi-tier', 'sm');
      expect(getByText('Mock Sparkline')).toBeTruthy();
      expect(parentFlexDirection(requireParent(getByText('-10.00%')))).toBe('row');
    });

    it('shows the sparkline and a two-line comparison at the lg tier', () => {
      mockCardSize(600, 300); // >= 520x280 -> lg
      const { getByRole, getByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
        />,
      );
      expect(getByRole('figure')).toHaveAttribute('data-kpi-tier', 'lg');
      expect(getByText('Mock Sparkline')).toBeTruthy();
      expect(parentFlexDirection(requireParent(getByText('-10.00%')))).toBe('column');
    });
  });

  describe('no data', () => {
    it('shows the generic no-results overlay for a null value without noDataText configured', () => {
      const chartData: KpiChartData = {
        type: 'kpi',
        hasRows: true,
        value: undefined,
        valueTitle: 'Total Revenue',
      };
      const { queryByText, queryByRole } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsPlain)}
        />,
      );
      expect(queryByRole('figure')).toBeNull();
      expect(queryByText('Total Revenue')).toBeNull();
    });

    it('keeps the card shell and shows noDataText for a null value when configured', () => {
      const chartData: KpiChartData = {
        type: 'kpi',
        hasRows: true,
        value: undefined,
        valueTitle: 'Total Revenue',
      };
      const { getByText, getByRole } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            { value: { noDataText: 'N/A' } },
            dataOptionsPlain,
          )}
        />,
      );
      expect(getByText('Total Revenue')).toBeTruthy();
      expect(getByText('N/A')).toBeTruthy();
      expect(getByRole('figure')).toBeTruthy();
    });

    it('shows the no-results overlay when the query returned no rows at all', () => {
      const chartData: KpiChartData = {
        type: 'kpi',
        hasRows: false,
        valueTitle: 'Total Revenue',
      };
      const { queryByRole } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsPlain)}
        />,
      );
      expect(queryByRole('figure')).toBeNull();
    });

    it('keeps the card shell and shows noDataText when the query returned no rows at all', () => {
      const chartData: KpiChartData = {
        type: 'kpi',
        hasRows: false,
        valueTitle: 'Total Revenue',
      };
      const { getByText, getByRole } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            { value: { noDataText: 'N/A' } },
            dataOptionsPlain,
          )}
        />,
      );
      expect(getByText('Total Revenue')).toBeTruthy();
      expect(getByText('N/A')).toBeTruthy();
      expect(getByRole('figure')).toBeTruthy();
    });

    it('renders the noDataText placeholder in the neutral theme text color, not the accent color', () => {
      // Issue: the value slot's accent color must only apply to a real, formatted value -- the
      // no-data placeholder occupies the same slot but isn't "the value", so it must fall back to
      // ValueText's neutral onColor/theme-text styling instead of picking up the palette accent
      // (which is asserted elsewhere, e.g. '#00cee6', as the real-value default).
      const chartData: KpiChartData = {
        type: 'kpi',
        hasRows: false,
        valueTitle: 'Total Revenue',
      };
      const { getByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            { value: { noDataText: 'N/A' } },
            dataOptionsPlain,
          )}
        />,
      );
      const placeholder = getByText('N/A');
      expect(placeholder).not.toHaveStyle({ color: '#00cee6' });
      // Default (light) theme's chart.textColor, applied via ValueText's `$onColor ? '#ffffff' :
      // theme.chart.textColor` fallback -- stable here since no custom card background is set.
      expect(placeholder).toHaveStyle({ color: '#000000' });
    });
  });

  describe('onBeforeRender', () => {
    it('renders from the object onBeforeRender returns', () => {
      const chartData: KpiChartData = {
        type: 'kpi',
        hasRows: true,
        value: 42,
        valueTitle: 'Total Revenue',
      };
      const { getByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsPlain)}
          onBeforeRender={(renderOptions: KpiRenderOptions) => ({
            ...renderOptions,
            value: 100,
            valueTitle: 'Adjusted',
          })}
        />,
      );
      expect(getByText('Adjusted')).toBeTruthy();
      expect(getByText('100')).toBeTruthy();
    });

    it('preserves comparison color/format metadata through an unmodified passthrough', () => {
      const chartData: KpiChartData = {
        type: 'kpi',
        hasRows: true,
        value: 150,
        valueTitle: 'Total Revenue',
        comparison: {
          type: 'value',
          value: 250000,
          label: 'Total Cost',
          color: '#00aa00',
          numberFormatConfig: { name: 'Currency', symbol: '$' },
        },
      };
      const { getByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsPlain}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsPlain)}
          onBeforeRender={(renderOptions: KpiRenderOptions) => renderOptions}
        />,
      );
      expect(getByText('$250K')).toHaveStyle({ color: '#00aa00' });
    });
  });

  describe('onReady', () => {
    const chartData: KpiChartData = {
      type: 'kpi',
      hasRows: true,
      value: 1500,
      valueTitle: 'Total Revenue',
      sparklinePoints: [
        { x: 1, y: 1000 },
        { x: 2, y: 1500 },
      ],
    };

    it('signals paint once the card is committed to the DOM', () => {
      const onReady = vi.fn();
      const { getByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
          onReady={onReady}
        />,
      );
      expect(getByText('1.5K')).toBeTruthy();
      expect(onReady).toHaveBeenCalled();
    });

    it('signals paint only after the sparkline has drawn', () => {
      render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
          onReady={() => paintLog.push('onReady')}
        />,
      );
      expect(paintLog).toContain('onReady');
      expect(paintLog.indexOf('sparkline')).toBe(0);
      expect(paintLog.indexOf('onReady')).toBeGreaterThan(paintLog.indexOf('sparkline'));
    });

    it('signals paint for the terminal no-results overlay too', () => {
      const onReady = vi.fn();
      const { queryByRole } = render(
        <KpiChartRenderer
          chartData={{ type: 'kpi', hasRows: false, valueTitle: 'Total Revenue' }}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
          onReady={onReady}
        />,
      );
      expect(queryByRole('figure')).toBeNull();
      expect(onReady).toHaveBeenCalled();
    });

    it('re-signals paint when the card re-renders with new data', () => {
      const onReady = vi.fn();
      const designOptions = translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate);
      const { rerender, getByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={designOptions}
          onReady={onReady}
        />,
      );
      const callsAfterFirstPaint = onReady.mock.calls.length;

      rerender(
        <KpiChartRenderer
          chartData={{ ...chartData, value: 2500 }}
          dataOptions={dataOptionsWithDate}
          designOptions={designOptions}
          onReady={onReady}
        />,
      );

      expect(getByText('2.5K')).toBeTruthy();
      expect(onReady.mock.calls.length).toBeGreaterThan(callsAfterFirstPaint);
    });

    it('signals paint to the handler of the latest render once it is replaced', () => {
      const firstOnReady = vi.fn();
      const nextOnReady = vi.fn();
      const designOptions = translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate);
      const { rerender } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={designOptions}
          onReady={firstOnReady}
        />,
      );
      const firstCalls = firstOnReady.mock.calls.length;
      expect(firstCalls).toBeGreaterThan(0);

      rerender(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={designOptions}
          onReady={nextOnReady}
        />,
      );

      expect(nextOnReady).toHaveBeenCalledTimes(1);
      expect(firstOnReady).toHaveBeenCalledTimes(firstCalls);
    });

    it('renders without an onReady handler', () => {
      const { getByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
        />,
      );
      expect(getByText('1.5K')).toBeTruthy();
    });
  });

  describe('accessibility and events', () => {
    const chartData: KpiChartData = {
      type: 'kpi',
      hasRows: true,
      value: 90,
      valueTitle: 'Total Revenue',
      valuePeriodMs: 1000,
      categoryValue: '1970-01-01T00:00:01',
      comparison: {
        type: 'previous-period',
        baseline: 100,
        deltaValue: -10,
        deltaPercent: -10,
        labelKey: 'kpi.comparison.vsPriorMonth',
      },
      sparklinePoints: [
        { x: 1, y: 100, categoryValue: '1970-01-01T00:00:00.001' },
        { x: 2, y: 90, categoryValue: '1970-01-01T00:00:00.002' },
      ],
    };

    it('exposes an accessible figure with a composed aria-label and hides decorative elements', () => {
      const { getByRole, getByText } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
        />,
      );
      expect(getByRole('figure')).toHaveAttribute(
        'aria-label',
        'Total Revenue, 90, 1970-01, -10.00% kpi.comparison.vsPriorMonth (100)',
      );
      expect(getByText('▼')).toHaveAttribute('aria-hidden', 'true');
      expect(getByText('Mock Sparkline').closest('[data-kpi-area="sparkline"]')).toHaveAttribute(
        'aria-hidden',
        'true',
      );
    });

    it('voices the period even while the caption is switched off', () => {
      const { getByRole } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions(
            { title: { showCategoryTitle: false } },
            dataOptionsWithDate,
          )}
        />,
      );
      expect(getByRole('figure').getAttribute('aria-label')).toContain(', 1970-01, ');
    });

    it("captions and voices the run of buckets a highlighted 'total' headline sums", () => {
      const totalChartData: KpiChartData = {
        type: 'kpi',
        hasRows: true,
        value: 190,
        valueTitle: 'Total Revenue',
        sparklinePoints: [
          { x: Date.UTC(2024, 0, 1), y: 100, blur: false, categoryValue: '2024-01-01T00:00:00' },
          { x: Date.UTC(2024, 1, 1), y: 90, blur: false, categoryValue: '2024-02-01T00:00:00' },
          { x: Date.UTC(2024, 2, 1), y: 80, blur: true, categoryValue: '2024-03-01T00:00:00' },
        ],
      };
      const { getByRole, getByText } = render(
        <KpiChartRenderer
          chartData={totalChartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
        />,
      );
      expect(getByText('2024-01 – 2024-02')).toBeTruthy();
      expect(getByRole('figure')).toHaveAttribute(
        'aria-label',
        'Total Revenue, 190, 2024-01 – 2024-02',
      );
    });

    it('is not focusable and has no click cursor when no click handler is provided', () => {
      const { getByRole } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
        />,
      );
      const figure = getByRole('figure');
      expect(figure).not.toHaveAttribute('tabIndex');
      expect(figure).toHaveStyle({ cursor: 'default' });
    });

    it('is keyboard-focusable and pointer-interactive when only onDataPointContextMenu is provided', () => {
      // A context-menu-only card still needs to be reachable by keyboard (Tab focus), even though
      // there's no Enter/Space gesture for a context menu -- see the fix for the accessibility gap
      // where such a card was never focusable at all.
      const onDataPointContextMenu = vi.fn();
      const { getByRole } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
          onDataPointContextMenu={onDataPointContextMenu}
        />,
      );
      const figure = getByRole('figure');
      expect(figure).toHaveAttribute('tabIndex', '0');
      expect(figure).toHaveStyle({ cursor: 'pointer' });

      fireEvent.contextMenu(figure);
      expect(onDataPointContextMenu).toHaveBeenCalledTimes(1);
    });

    it('fires onDataPointClick with a typed KpiDataPoint on click', () => {
      const onDataPointClick = vi.fn();
      const { getByRole } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
          onDataPointClick={onDataPointClick}
        />,
      );
      fireEvent.click(getByRole('figure'));
      expect(onDataPointClick).toHaveBeenCalledWith(
        {
          origin: 'card',
          comparison: {
            type: 'previous-period',
            baseline: 100,
            deltaValue: -10,
            deltaPercent: -10,
            label: 'kpi.comparison.vsPriorMonth',
          },
          entries: {
            value: {
              dataOption: dataOptionsWithDate.value,
              measure: dataOptionsWithDate.value.column,
              value: 90,
              displayValue: '90',
            },
            // The category entry carries the bucket's own raw value, not `valuePeriodMs`'s
            // epoch -- the form every other chart's `entries.category` uses.
            category: {
              dataOption: dataOptionsWithDate.category,
              attribute: defined(dataOptionsWithDate.category, 'date category').column,
              value: '1970-01-01T00:00:01',
              displayValue: '1970-01',
            },
            // 'previous-period' compares the headline measure against its own prior bucket,
            // so there is no separate measure to hang a comparison entry off.
          },
        },
        expect.any(MouseEvent),
      );
    });

    it('fires onDataPointClick on Enter and Space keyboard activation', () => {
      const onDataPointClick = vi.fn();
      const { getByRole } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
          onDataPointClick={onDataPointClick}
        />,
      );
      const figure = getByRole('figure');
      expect(figure).toHaveAttribute('tabIndex', '0');

      fireEvent.keyDown(figure, { key: 'Enter' });
      expect(onDataPointClick).toHaveBeenCalledTimes(1);

      fireEvent.keyDown(figure, { key: ' ' });
      expect(onDataPointClick).toHaveBeenCalledTimes(2);
    });

    it('fires onDataPointContextMenu with a typed KpiDataPoint', () => {
      const onDataPointContextMenu = vi.fn();
      const { getByRole } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
          onDataPointContextMenu={onDataPointContextMenu}
        />,
      );
      fireEvent.contextMenu(getByRole('figure'));
      expect(onDataPointContextMenu).toHaveBeenCalledTimes(1);
    });

    it('fires onDataPointClick once for a clicked sparkline point, marked as a sparkline point', () => {
      const onDataPointClick = vi.fn();
      const { getByTestId } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
          onDataPointClick={onDataPointClick}
        />,
      );
      const pointElement = getByTestId('mock-sparkline-point-0');
      const event = createEvent.click(pointElement);

      fireEvent(pointElement, event);

      // Exactly once: the click still reaches the card, whose own handler skips it as one a
      // sparkline point already handled.
      expect(onDataPointClick).toHaveBeenCalledTimes(1);
      const [point, nativeEvent] = onDataPointClick.mock.calls[0];
      expect(nativeEvent).toBe(event);
      expect(point.origin).toBe('sparkline');
      expect(point.entries.value).toMatchObject({ value: 100 });
      expect(point.entries.category).toMatchObject({ value: '1970-01-01T00:00:00.001' });
      expect(point).not.toHaveProperty('comparison');
    });

    it('fires onDataPointContextMenu once for a right-clicked sparkline point, with the native event', () => {
      const onDataPointContextMenu = vi.fn();
      const { getByTestId } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
          onDataPointContextMenu={onDataPointContextMenu}
        />,
      );
      const pointElement = getByTestId('mock-sparkline-point-1');
      const event = createEvent.contextMenu(pointElement);

      fireEvent(pointElement, event);

      expect(onDataPointContextMenu).toHaveBeenCalledTimes(1);
      const [point, nativeEvent] = onDataPointContextMenu.mock.calls[0];
      expect(nativeEvent).toBe(event);
      expect(point.origin).toBe('sparkline');
      expect(point.entries.value).toMatchObject({ value: 90 });
      expect(event.defaultPrevented).toBe(true);
    });

    it.each(['click', 'contextMenu'] as const)(
      'lets a sparkline point %s reach listeners above the card, reporting only the point',
      (eventName) => {
        // A popper's click-away listener (on `document`) and a consumer's own handler wrapping the
        // card must both still see a click that landed on a sparkline point.
        const onDataPointClick = vi.fn();
        const onDataPointContextMenu = vi.fn();
        const onAncestorEvent = vi.fn();
        const onDocumentEvent = vi.fn();
        const nativeType = eventName === 'click' ? 'click' : 'contextmenu';
        document.addEventListener(nativeType, onDocumentEvent);
        try {
          const { getByTestId } = render(
            <div
              onClick={eventName === 'click' ? onAncestorEvent : undefined}
              onContextMenu={eventName === 'contextMenu' ? onAncestorEvent : undefined}
            >
              <KpiChartRenderer
                chartData={chartData}
                dataOptions={dataOptionsWithDate}
                designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
                onDataPointClick={onDataPointClick}
                onDataPointContextMenu={onDataPointContextMenu}
              />
            </div>,
          );
          const pointElement = getByTestId('mock-sparkline-point-0');
          const event = createEvent[eventName](pointElement);

          fireEvent(pointElement, event);

          const handler = eventName === 'click' ? onDataPointClick : onDataPointContextMenu;
          expect(handler).toHaveBeenCalledTimes(1);
          expect(handler.mock.calls[0][0].origin).toBe('sparkline');
          expect(onAncestorEvent).toHaveBeenCalledTimes(1);
          expect(onDocumentEvent).toHaveBeenCalledTimes(1);
          expect(onDocumentEvent).toHaveBeenCalledWith(event);
        } finally {
          document.removeEventListener(nativeType, onDocumentEvent);
        }
      },
    );

    it('leaves a right-click on a point to the card when only onDataPointClick is provided', () => {
      // Both point events are registered, but the context-menu one finds no handler at event time
      // and lets the event through untouched: the browser's native menu stays available.
      const onDataPointClick = vi.fn();
      const { getByTestId } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
          onDataPointClick={onDataPointClick}
        />,
      );
      const pointElement = getByTestId('mock-sparkline-point-0');
      const event = createEvent.contextMenu(pointElement);

      fireEvent(pointElement, event);

      expect(onDataPointClick).not.toHaveBeenCalled();
      expect(event.defaultPrevented).toBe(false);
    });

    it('consumes a click on a point that names no bucket, reporting neither the point nor the card', () => {
      // A zero-filled bucket whose neighbors' date form the card can't reproduce has no category
      // value; reported, it would reach a filter builder as a point that filters nothing.
      const onDataPointClick = vi.fn();
      const { getByTestId } = render(
        <KpiChartRenderer
          chartData={{
            ...chartData,
            sparklinePoints: [{ x: 0, y: 0 }, ...(chartData.sparklinePoints ?? [])],
          }}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
          onDataPointClick={onDataPointClick}
        />,
      );

      const onDocumentClick = vi.fn();
      document.addEventListener('click', onDocumentClick);
      try {
        fireEvent.click(getByTestId('mock-sparkline-point-0'));
      } finally {
        document.removeEventListener('click', onDocumentClick);
      }

      expect(onDataPointClick).not.toHaveBeenCalled();
      // Consumed for the card only: listeners above it still see the click.
      expect(onDocumentClick).toHaveBeenCalledTimes(1);
    });

    it('consumes a right-click on a point that names no bucket, reporting neither the point nor the card', () => {
      // Same rule as the click: a right-click on a zero-filled bucket with no category value would
      // hand Jump to Dashboard a point that filters nothing.
      const onDataPointContextMenu = vi.fn();
      const { getByTestId } = render(
        <KpiChartRenderer
          chartData={{
            ...chartData,
            sparklinePoints: [{ x: 0, y: 0 }, ...(chartData.sparklinePoints ?? [])],
          }}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
          onDataPointContextMenu={onDataPointContextMenu}
        />,
      );

      const onDocumentContextMenu = vi.fn();
      document.addEventListener('contextmenu', onDocumentContextMenu);
      try {
        fireEvent.contextMenu(getByTestId('mock-sparkline-point-0'));
      } finally {
        document.removeEventListener('contextmenu', onDocumentContextMenu);
      }

      expect(onDataPointContextMenu).not.toHaveBeenCalled();
      // Consumed for the card only: listeners above it still see the right-click.
      expect(onDocumentContextMenu).toHaveBeenCalledTimes(1);
    });

    it('builds the sparkline without point events when no handler is provided', () => {
      render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
        />,
      );

      const options = sparklineOptionsSpy.mock.calls.at(-1)?.[0] as Highcharts.Options;
      expect(options.plotOptions?.series?.point).toBeUndefined();
    });

    it('suppresses the native browser context menu when onDataPointContextMenu is provided', () => {
      // Without this, the browser's own context menu opens on top of whatever menu the consumer
      // renders (e.g. Jump to Dashboard), leaving the card's right-click effectively unusable.
      const onDataPointContextMenu = vi.fn();
      const { getByRole } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
          onDataPointContextMenu={onDataPointContextMenu}
        />,
      );
      const event = createEvent.contextMenu(getByRole('figure'));
      fireEvent(getByRole('figure'), event);

      expect(event.defaultPrevented).toBe(true);
    });

    it('leaves the native browser context menu alone when no onDataPointContextMenu is provided', () => {
      const { getByRole } = render(
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
          onDataPointClick={vi.fn()}
        />,
      );
      const event = createEvent.contextMenu(getByRole('figure'));
      fireEvent(getByRole('figure'), event);

      expect(event.defaultPrevented).toBe(false);
    });
  });

  it('renders in RTL context without breaking', () => {
    const chartData: KpiChartData = {
      type: 'kpi',
      hasRows: true,
      value: 90,
      valueTitle: 'Total Revenue',
      comparison: {
        type: 'delta',
        baseline: 100,
        deltaValue: -10,
        deltaPercent: -10,
        label: 'vs cost',
      },
      sparklinePoints: [
        { x: 1, y: 100 },
        { x: 2, y: 90 },
      ],
    };
    const { container, getByText } = render(
      <div dir="rtl">
        <KpiChartRenderer
          chartData={chartData}
          dataOptions={dataOptionsWithDate}
          designOptions={translateKpiStyleOptionsToDesignOptions({}, dataOptionsWithDate)}
        />
      </div>,
    );
    expect(container).not.toBeEmptyDOMElement();
    expect(getByText('Total Revenue')).toBeTruthy();
    expect(getByText('90')).toBeTruthy();
  });
});
