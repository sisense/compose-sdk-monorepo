import type { Measure } from '@sisense/sdk-data';
import cloneDeep from 'lodash-es/cloneDeep';

import type { DataColorOptions, IndicatorChartDataOptions } from '../../../../../../../types';
import type { ColoringService } from '../../../../../core/chart-data-options/coloring';
import '../../../../../core/chart-data-options/coloring';
import type { LegacyIndicatorChartOptions } from '../types';
import { numericSimpleLegacyChartOptionsWithDarkTheme } from './__mocks__/legacy-chart-options';
import type { AllowedIndicatorColoringTypes } from './override-with-value-color';
import {
  getValueColorOptions,
  isAllowedIndicatorColorOptions,
  overrideWithValueColor,
} from './override-with-value-color';

const getColorMock = vi.fn().mockReturnValue('red');
const coloringServiceMock: ColoringService<AllowedIndicatorColoringTypes> = {
  type: 'Static',
  getColor: getColorMock,
};

vi.mock('@/domains/visualizations/core/chart-data-options/coloring', () => {
  return {
    __esModule: true,
    getColoringServiceByColorOptions: () => coloringServiceMock,
  };
});

describe('getValueColorOptions', () => {
  it('should return the color options from IndicatorChartDataOptions', () => {
    const dataOptions: IndicatorChartDataOptions = {
      value: [
        {
          name: 'Some Data',
          color: 'red',
        },
      ],
    };

    const result = getValueColorOptions(dataOptions);

    expect(result).toBe('red');
  });

  it('should return undefined if color options are not found', () => {
    const dataOptions: IndicatorChartDataOptions = {
      value: [
        {
          name: 'Some Data',
        },
      ],
    };

    const result = getValueColorOptions(dataOptions);

    expect(result).toBeUndefined();
  });

  it('should substitute a resolved formula value into a conditional expression', () => {
    const targetMeasure = { name: 'Target' } as unknown as Measure;
    const dataOptions: IndicatorChartDataOptions = {
      value: [
        {
          name: 'Some Data',
          color: {
            type: 'conditional',
            conditions: [
              { color: 'red', operator: '<', expression: '', valueMeasure: targetMeasure },
            ],
          },
        },
      ],
    };

    const result = getValueColorOptions(dataOptions, { Target: 42 }) as DataColorOptions;

    expect(result).toEqual({
      type: 'conditional',
      conditions: [{ color: 'red', operator: '<', expression: '42', valueMeasure: targetMeasure }],
    });
  });
});

describe('isAllowedIndicatorColorOptions', () => {
  it('should return true for allowed indicator color options', () => {
    const colorOptions1: DataColorOptions = 'red';
    const colorOptions2: DataColorOptions = {
      type: 'uniform',
      color: 'blue',
    };
    const colorOptions3: DataColorOptions = {
      type: 'conditional',
      conditions: [],
    };

    const result1 = isAllowedIndicatorColorOptions(colorOptions1);
    const result2 = isAllowedIndicatorColorOptions(colorOptions2);
    const result3 = isAllowedIndicatorColorOptions(colorOptions3);

    expect(result1).toBe(true);
    expect(result2).toBe(true);
    expect(result3).toBe(true);
  });

  it('should return false for disallowed indicator color options', () => {
    const unallowedColorOptions: DataColorOptions = {
      type: 'range',
      minValue: 0,
      maxValue: 100,
      minColor: 'blue',
      maxColor: 'red',
    };

    expect(isAllowedIndicatorColorOptions(unallowedColorOptions)).toBe(false);
  });
});

describe('overrideWithValueColor', () => {
  it('should return the modified legacy chart options with the specified color', () => {
    const colorOptions: DataColorOptions = {
      type: 'uniform',
      color: 'red',
    };

    getColorMock.mockReturnValue('red');

    const legacyChartOptions: LegacyIndicatorChartOptions = cloneDeep(
      numericSimpleLegacyChartOptionsWithDarkTheme,
    );

    const expectedChartOptions: LegacyIndicatorChartOptions = {
      ...legacyChartOptions,
      value: {
        ...legacyChartOptions.value,
        color: 'red',
      },
    };

    const result = overrideWithValueColor(colorOptions, 10, legacyChartOptions);
    expect(result).toEqual(expectedChartOptions);
  });

  it("should return the unmodified legacy chart options if unallowed color options passed (like 'range')", () => {
    const unallowedColorOptions: DataColorOptions = {
      type: 'range',
      minValue: 0,
      maxValue: 100,
      minColor: 'blue',
      maxColor: 'red',
    };
    const legacyChartOptions: LegacyIndicatorChartOptions = cloneDeep(
      numericSimpleLegacyChartOptionsWithDarkTheme,
    );

    const result = overrideWithValueColor(unallowedColorOptions, 10, legacyChartOptions);
    expect(result).toEqual(legacyChartOptions);
  });

  it("should return the unmodified legacy chart options if the coloring service can't return color for value", () => {
    const colorOptions: DataColorOptions = {
      type: 'uniform',
      color: 'red',
    };

    getColorMock.mockReturnValue(undefined);

    const legacyChartOptions: LegacyIndicatorChartOptions = cloneDeep(
      numericSimpleLegacyChartOptionsWithDarkTheme,
    );

    const result = overrideWithValueColor(colorOptions, 10, legacyChartOptions);
    expect(result).toEqual(legacyChartOptions);
  });
});
