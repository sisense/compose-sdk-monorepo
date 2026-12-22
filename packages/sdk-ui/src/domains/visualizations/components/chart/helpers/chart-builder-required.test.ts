/* eslint-disable vitest/expect-expect -- type-level assertions, checked by `yarn type-check` */
// Pins that every render-path input taking a chart builder takes it as a required key, possibly
// `undefined`: a caller that forgets the builder must not compile, since the legacy renderers
// would otherwise draw a restructured chart type without a word.
import type { prepareChartDesignOptions } from '@/domains/visualizations/core/chart-options-processor/style-to-design-options-translator/prepare-design-options';

import type { ChartRenderProps } from '../components/regular-chart/regular-chart';
import type { ChartBuilder } from '../restructured-charts/types';
import type { getLoadDataFunction } from './get-load-data-function';
import type { useChartDataPreparation } from './use-chart-data-preparation';
import type { useChartOnReady } from './use-chart-on-ready';

/** The `chartBuilder` key of `T` exactly as declared, optionality included. */
type ChartBuilderKeyOf<T extends { chartBuilder?: unknown }> = Pick<T, 'chartBuilder'>;

type RequiredChartBuilderKey = { chartBuilder: ChartBuilder | undefined };

describe('the chart builder on the render path', () => {
  it('is a required key of ChartRenderProps', () => {
    expectTypeOf<ChartBuilderKeyOf<ChartRenderProps>>().toEqualTypeOf<RequiredChartBuilderKey>();
  });

  it('is a required key of the useChartDataPreparation and useChartOnReady inputs', () => {
    expectTypeOf<
      ChartBuilderKeyOf<Parameters<typeof useChartDataPreparation>[0]>
    >().toEqualTypeOf<RequiredChartBuilderKey>();
    expectTypeOf<
      ChartBuilderKeyOf<Parameters<typeof useChartOnReady>[0]>
    >().toEqualTypeOf<RequiredChartBuilderKey>();
  });

  it('is the first parameter of getLoadDataFunction and prepareChartDesignOptions, never omitted', () => {
    expectTypeOf<Parameters<typeof getLoadDataFunction>[0]>().toEqualTypeOf<
      ChartBuilder | undefined
    >();
    expectTypeOf<Parameters<typeof prepareChartDesignOptions>[0]>().toEqualTypeOf<
      ChartBuilder | undefined
    >();
  });
});
