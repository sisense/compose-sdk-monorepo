import { kpiComparisonTypeOfSubtype, kpiSubtypeOfComparisonType } from './kpi-subtypes';
import { extractWidgetSettings } from './translate-widget-settings';
import type { WidgetDto } from './types';

const widget = (
  type: WidgetDto['type'],
  subtype: string,
  style: object = {},
): Pick<WidgetDto, 'type' | 'subtype' | 'style'> => ({
  type,
  subtype,
  // A partial style, as a saved widget may carry.
  style: style,
});

describe('extractWidgetSettings', () => {
  it.each([
    ['kpi/trend', { comparison: { type: 'delta' } }],
    ['kpi/value', { comparison: { type: 'value' } }],
    ['kpi/goal', { comparison: { type: 'target' } }],
    ['kpi/previous-period', { comparison: { type: 'previous-period' } }],
    ['kpi/standard', {}],
  ])('reads the kpi comparison type of %s from the subtype', (subtype, expected) => {
    expect(extractWidgetSettings(widget('kpi', subtype))).toEqual(expected);
  });

  it('reads the kpi value mode from the style', () => {
    expect(extractWidgetSettings(widget('kpi', 'kpi/trend', { valueMode: 'total' }))).toEqual({
      valueMode: 'total',
      comparison: { type: 'delta' },
    });
  });

  it('reads the boxplot box type and outliers from the style', () => {
    const style = {
      whisker: { 'whisker/iqr': false, 'whisker/extremums': true, 'whisker/deviation': false },
      outliers: { enabled: true },
    };
    expect(extractWidgetSettings(widget('chart/boxplot', 'boxplot/full', style))).toEqual({
      boxType: 'extremums',
      outliersEnabled: true,
    });
    expect(extractWidgetSettings(widget('chart/boxplot', 'boxplot/full'))).toEqual({});
  });

  it('reads a boxplot with no whisker option selected as the iqr box type', () => {
    const style = {
      whisker: { 'whisker/iqr': false, 'whisker/extremums': false, 'whisker/deviation': false },
      outliers: { enabled: false },
    };

    expect(extractWidgetSettings(widget('chart/boxplot', 'boxplot/full', style))).toEqual({
      boxType: 'iqr',
      outliersEnabled: false,
    });
  });

  it('reads the pivot grand totals from the style', () => {
    expect(
      extractWidgetSettings(
        widget('pivot2', 'pivot', { rowsGrandTotal: true, columnsGrandTotal: false }),
      ),
    ).toEqual({ grandTotals: { rows: true, columns: false } });
    expect(extractWidgetSettings(widget('pivot2', 'pivot'))).toEqual({});
  });

  it('gives no settings for a type without declared settings', () => {
    expect(extractWidgetSettings(widget('chart/line', 'line/basic'))).toEqual({});
  });

  it('gives no settings for a plugin type', () => {
    // A plugin's own widget type, with a style that looks like the kpi's.
    expect(
      extractWidgetSettings(widget('my-plugin-gauge', 'my-plugin-gauge', { valueMode: 'total' })),
    ).toEqual({});
  });

  it('gives no settings for the tabber', () => {
    expect(extractWidgetSettings(widget('WidgetsTabber', 'WidgetsTabber'))).toEqual({});
  });
});

describe('kpi subtype ↔ comparison type table', () => {
  it.each(['previous-period', 'delta', 'value', 'target'] as const)('round-trips %s', (type) => {
    expect(kpiComparisonTypeOfSubtype(kpiSubtypeOfComparisonType(type))).toBe(type);
  });

  it('maps no comparison to kpi/standard and an unknown subtype to no comparison', () => {
    expect(kpiSubtypeOfComparisonType(undefined)).toBe('kpi/standard');
    expect(kpiComparisonTypeOfSubtype('kpi/standard')).toBeUndefined();
    expect(kpiComparisonTypeOfSubtype('kpi/unknown')).toBeUndefined();
    expect(kpiComparisonTypeOfSubtype('toString')).toBeUndefined();
  });
});
