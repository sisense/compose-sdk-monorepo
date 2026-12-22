import type { IndicatorStyleOptions } from '../../../../../types';
import { BaseDesignOptions } from '../translations/base-design-options';
import type { IndicatorChartDesignOptions } from '../translations/design-options';
import { getIndicatorChartDesignOptions } from './translate-to-indicator-options';

describe('getIndicatorChartDesignOptions', () => {
  it('should return design options for numeric indicator', () => {
    const styleOptions: IndicatorStyleOptions = {
      subtype: 'indicator/numeric',
      numericSubtype: 'numericSimple',
      skin: 'vertical',
    };
    const result = getIndicatorChartDesignOptions(
      styleOptions,
    ) as IndicatorChartDesignOptions<'numeric'>;
    expect(result.indicatorType).toBe('numeric');
    expect(result.numericSubtype).toBe('numericSimple');
    expect(result.skin).toBe('vertical');
    expect(result.indicatorComponents).toBeDefined();
  });

  it('gives a numeric bar indicator no skin of its own, only the base default', () => {
    const styleOptions: IndicatorStyleOptions = {
      subtype: 'indicator/numeric',
      numericSubtype: 'numericBar',
    };
    const result = getIndicatorChartDesignOptions(styleOptions);
    expect(result).toMatchObject({ indicatorType: 'numeric', numericSubtype: 'numericBar' });
    expect(result).toHaveProperty('skin', BaseDesignOptions.skin);
  });

  it('should return design options for gauge indicator', () => {
    const styleOptions: IndicatorStyleOptions = {
      subtype: 'indicator/gauge',
      skin: 1,
    };
    const result = getIndicatorChartDesignOptions(styleOptions);
    expect(result.indicatorType).toBe('gauge');
    expect(result.skin).toBe(1);
    expect(result.indicatorComponents).toBeDefined();
  });
});
