import { measureFactory } from '@sisense/sdk-data';

import { defined } from '@/__test-helpers__/defined';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { StyledMeasureColumn } from '@/domains/visualizations/core/chart-data-options/types.js';

import { translateKpiChartDataOptions } from '../data-options/data-options.js';
import type { KpiChartData, KpiComparisonData } from '../types.js';
import type { KpiTranslateFn } from './helpers.js';
import {
  applyTextTransform,
  buildDeltaCaption,
  buildTargetReadout,
  comparisonMeasureColumn,
  comparisonMeasureNumberFormatConfig,
  computeHeadlineMaxHeightPx,
  formatDelta,
  formatDeltaValue,
  formatKpiValue,
  formatPercentDiff,
  formatPercentOfTarget,
  interpolateTemplate,
  isMeaningfulPercentDiff,
  isReportableSparklinePoint,
  metricFor,
  resolveConditionalIcon,
  resolvePeriodCaption,
  summarizeComparisonForAria,
  toComparisonDisplay,
  toKpiComparisonInfo,
  toKpiDataPoint,
  toKpiRenderOptions,
  toKpiSparklineDataPoint,
} from './helpers.js';

/** Builds a `t` stub over the given mini-dictionary: interpolates known keys, echoes unknown ones. */
const makeT =
  (dict: Record<string, string>): KpiTranslateFn =>
  (key, options) =>
    (dict[key] ?? key).replace(/\{\{(\w+)\}\}/g, (match, name: string) =>
      options && name in options ? String(options[name]) : match,
    );

/** English-shaped templates, mirroring `resources/en.ts`. */
const t = makeT({
  'kpi.percentFormat': '{{sign}}{{value}}%',
  'kpi.target.ofGoal': '{{percent}} of goal ({{goalValue}})',
  'kpi.target.toGo': '{{value}} to go',
  'kpi.comparison.vsBaseline': 'vs {{label}}',
  'kpi.comparison.withBaseline': '{{label}} ({{baseline}})',
  'kpi.caption.periodRange': '{{from}} – {{to}}',
  'kpi.caption.selectedCount': '{{count}} selected',
  'kpi.caption.latestOfSelected': '{{period}} · latest of {{count}}',
});

/** Turkish-shaped templates: percent sign before the number, per `resources/__external__/tr-tr.ts`. */
const tTurkish = makeT({
  'kpi.percentFormat': '{{sign}}%{{value}}',
  'kpi.target.ofGoal': 'hedefe göre {{percent}} ({{goalValue}})',
  'kpi.target.toGo': '{{value}} kaldı',
});

const revenue = measureFactory.sum(DM.Commerce.Revenue);
const cost = measureFactory.sum(DM.Commerce.Cost);
/** The normalized form a measure takes inside internal data options. */
const styledCost: StyledMeasureColumn = { column: cost };

const dataOptionsPlain = translateKpiChartDataOptions({ value: revenue });
const dataOptionsWithDate = translateKpiChartDataOptions({
  value: revenue,
  category: DM.Commerce.Date.Months,
});

describe('formatKpiValue', () => {
  it('formats a plain number with default config', () => {
    expect(formatKpiValue(1000)).toBe('1K');
  });

  it('formats currency with a custom config', () => {
    expect(formatKpiValue(1500, { name: 'Currency', symbol: '$' })).toBe('$1.5K');
  });
});

describe('formatPercentOfTarget', () => {
  it('keeps fractional percents instead of rounding to an integer', () => {
    expect(formatPercentOfTarget(83.3333, t)).toBe('83.33%');
  });

  it('trims trailing zeros and keeps integers plain', () => {
    expect(formatPercentOfTarget(83.5, t)).toBe('83.5%');
    expect(formatPercentOfTarget(80, t)).toBe('80%');
  });

  it('never abbreviates an extreme percent to K/M notation', () => {
    // Thousand separators (locale ',' under the test runner) are fine; '500K%' is not.
    expect(formatPercentOfTarget(500000, t)).toBe('500,000%');
  });

  it('places the percent sign where the locale template puts it (Turkish prefix)', () => {
    expect(formatPercentOfTarget(82, tTurkish)).toBe('%82');
  });
});

describe('interpolateTemplate', () => {
  it('replaces {{name}} placeholders, tolerating inner whitespace', () => {
    expect(interpolateTemplate('{{percent}} of {{ goal }}', { percent: '82%', goal: 'Cost' })).toBe(
      '82% of Cost',
    );
  });

  it('leaves unknown placeholders untouched', () => {
    expect(interpolateTemplate('{{value}} to {{destination}}', { value: '5' })).toBe(
      '5 to {{destination}}',
    );
  });
});

describe('comparisonMeasureNumberFormatConfig', () => {
  const config = { decimalScale: 0 as const };
  const styled = (numberFormatConfig?: typeof config) => ({
    column: { name: 'Cost', aggregation: 'sum' },
    numberFormatConfig,
  });

  it("reads a 'delta' comparison measure's config", () => {
    expect(comparisonMeasureNumberFormatConfig({ type: 'delta', value: styled(config) })).toEqual(
      config,
    );
  });

  it("reads a measure-backed 'target' comparison's config", () => {
    expect(comparisonMeasureNumberFormatConfig({ type: 'target', target: styled(config) })).toEqual(
      config,
    );
  });

  it("returns undefined for fixed-number targets, 'previous-period', 'value', and no comparison", () => {
    expect(comparisonMeasureNumberFormatConfig({ type: 'target', target: 100 })).toBeUndefined();
    expect(comparisonMeasureNumberFormatConfig({ type: 'previous-period' })).toBeUndefined();
    expect(
      comparisonMeasureNumberFormatConfig({ type: 'value', value: styled(config) }),
    ).toBeUndefined();
    expect(comparisonMeasureNumberFormatConfig(undefined)).toBeUndefined();
  });

  it('returns undefined when the measure carries no config', () => {
    expect(
      comparisonMeasureNumberFormatConfig({ type: 'delta', value: styled(undefined) }),
    ).toBeUndefined();
  });

  it('returns undefined for a measure-backed target whose measure carries no config (symmetry with delta)', () => {
    expect(
      comparisonMeasureNumberFormatConfig({ type: 'target', target: styled(undefined) }),
    ).toBeUndefined();
  });
});

describe('computeHeadlineMaxHeightPx', () => {
  it('subtracts the compact sibling height and gap from the body height', () => {
    // The 539x120 repro: a short card leaves little room after title/comparison/sparkline --
    // the headline budget must reflect that, not the self-referential (content-driven) box.
    expect(computeHeadlineMaxHeightPx(43, 17, 2)).toBe(24);
  });

  it('returns the full body height when there is no compact sibling to share the row with', () => {
    expect(computeHeadlineMaxHeightPx(343, 0, 0)).toBe(343);
  });

  it('clamps to 0 rather than going negative when the sibling+gap exceed the body height', () => {
    // Can happen transiently mid-resize before BodyArea's own box catches up.
    expect(computeHeadlineMaxHeightPx(10, 15, 4)).toBe(0);
  });

  it('returns 0 when BodyArea has not been measured yet', () => {
    expect(computeHeadlineMaxHeightPx(0, 0, 4)).toBe(0);
  });
});

describe('isMeaningfulPercentDiff / formatPercentDiff', () => {
  it('treats a finite percent within the cap as meaningful', () => {
    expect(isMeaningfulPercentDiff(20)).toBe(true);
    expect(formatPercentDiff(20, t)).toBe('+20.00%');
  });

  it('treats undefined and out-of-range percents as not meaningful', () => {
    expect(isMeaningfulPercentDiff(undefined)).toBe(false);
    expect(isMeaningfulPercentDiff(Infinity)).toBe(false);
    expect(isMeaningfulPercentDiff(5000)).toBe(false);
  });

  it('caps the displayed percent at the max', () => {
    expect(formatPercentDiff(5000, t)).toBe('+999.99%');
    expect(formatPercentDiff(-5000, t)).toBe('-999.99%');
  });

  it('signs negative percents without a leading plus', () => {
    expect(formatPercentDiff(-5, t)).toBe('-5.00%');
  });

  it('keeps the sign outside a locale-prefixed percent sign (Turkish +%20, not %+20)', () => {
    expect(formatPercentDiff(20, tTurkish)).toBe('+%20.00');
    expect(formatPercentDiff(-5, tTurkish)).toBe('-%5.00');
  });
});

describe('formatDeltaValue', () => {
  it('signs a positive delta', () => {
    expect(formatDeltaValue(20)).toBe('+20');
  });

  it('signs a negative delta (no double sign)', () => {
    expect(formatDeltaValue(-20)).toBe('-20');
  });
});

describe('formatDelta', () => {
  const delta = { deltaValue: 20, deltaPercent: 20 };

  it('prefers percent for display="percent"', () => {
    expect(formatDelta(delta, 'percent', t)).toBe('+20.00%');
  });

  it('prefers value for display="value"', () => {
    expect(formatDelta(delta, 'value', t)).toBe('+20');
  });

  it('combines both for display="both"', () => {
    expect(formatDelta(delta, 'both', t)).toBe('+20.00% (+20)');
  });

  it('falls back to the value when percent is not meaningful', () => {
    expect(formatDelta({ deltaValue: 20, deltaPercent: undefined }, 'percent', t)).toBe('+20');
    expect(formatDelta({ deltaValue: 20, deltaPercent: undefined }, 'both', t)).toBe('+20');
  });
});

describe('resolveConditionalIcon', () => {
  const conditions = [
    {
      icon: { type: 'text' as const, value: '✓', color: '#0a0' },
      expression: '100',
      operator: '>' as const,
    },
    {
      icon: { type: 'text' as const, value: '⚠', color: '#a00' },
      expression: '50',
      operator: '<=' as const,
    },
  ];

  it('returns the first matching condition', () => {
    expect(resolveConditionalIcon(conditions, 150)).toBe(conditions[0]);
    expect(resolveConditionalIcon(conditions, 30)).toBe(conditions[1]);
  });

  it('returns undefined when nothing matches or inputs are missing', () => {
    expect(resolveConditionalIcon(conditions, 75)).toBeUndefined();
    expect(resolveConditionalIcon(conditions, undefined)).toBeUndefined();
    expect(resolveConditionalIcon(undefined, 150)).toBeUndefined();
  });

  it('supports equality and inequality operators', () => {
    expect(
      resolveConditionalIcon(
        [{ icon: { type: 'text' as const, value: '=' }, expression: '42', operator: '=' }],
        42,
      )?.icon,
    ).toEqual({ type: 'text', value: '=' });
    expect(
      resolveConditionalIcon(
        [{ icon: { type: 'text' as const, value: '≠' }, expression: '42', operator: '!=' }],
        43,
      )?.icon,
    ).toEqual({ type: 'text', value: '≠' });
  });

  it('never matches a malformed (non-numeric) threshold expression, even for !=/≠ (NaN never equals anything)', () => {
    // Number('abc') is NaN, and `value !== NaN` is always true -- without a guard, a malformed
    // expression would make '!='/'≠' match every value instead of none.
    expect(
      resolveConditionalIcon(
        [{ icon: { type: 'text' as const, value: 'x' }, expression: 'abc', operator: '!=' }],
        42,
      ),
    ).toBeUndefined();
    expect(
      resolveConditionalIcon(
        [
          {
            icon: { type: 'text' as const, value: 'x' },
            expression: 'not-a-number',
            operator: '≠',
          },
        ],
        42,
      ),
    ).toBeUndefined();
    expect(
      resolveConditionalIcon(
        [{ icon: { type: 'text' as const, value: 'x' }, expression: 'abc', operator: '>' }],
        42,
      ),
    ).toBeUndefined();
  });
});

describe('metricFor', () => {
  it('uses deltaPercent for delta-shaped comparisons', () => {
    expect(metricFor({ type: 'delta', deltaPercent: 12, deltaValue: 5 })).toBe(12);
    expect(metricFor({ type: 'previous-period', deltaPercent: -8, deltaValue: -2 })).toBe(-8);
  });

  it('does NOT fall back to deltaValue for a zero-baseline delta (deltaPercent undefined)', () => {
    // A zero baseline leaves deltaPercent undefined -- an absolute deltaValue is not the same
    // unit as a user's percent condition, so there must be no metric to evaluate against.
    expect(metricFor({ type: 'delta', deltaValue: 150 })).toBeUndefined();
    expect(metricFor({ type: 'previous-period', deltaValue: -150 })).toBeUndefined();
  });

  it('uses percentOfTarget for target comparisons', () => {
    expect(metricFor({ type: 'target', percentOfTarget: 82 })).toBe(82);
  });

  it('has no applicable metric for value comparisons', () => {
    expect(metricFor({ type: 'value' })).toBeUndefined();
  });
});

describe('toKpiComparisonInfo', () => {
  it('translates a previous-period labelKey to a label via t()', () => {
    const comparison: KpiComparisonData = {
      type: 'previous-period',
      baseline: 100,
      deltaValue: 20,
      deltaPercent: 20,
      labelKey: 'kpi.comparison.vsPriorMonth',
    };
    expect(toKpiComparisonInfo(comparison, t)).toEqual({
      type: 'previous-period',
      baseline: 100,
      deltaValue: 20,
      deltaPercent: 20,
      label: 'kpi.comparison.vsPriorMonth',
    });
  });

  it('passes delta/target/value labels through unchanged and drops internal-only fields', () => {
    const delta: KpiComparisonData = {
      type: 'delta',
      baseline: 100,
      deltaValue: 20,
      deltaPercent: 20,
      label: 'Total Cost',
      color: '#ff0000',
    };
    expect(toKpiComparisonInfo(delta, t)).toEqual({
      type: 'delta',
      baseline: 100,
      deltaValue: 20,
      deltaPercent: 20,
      label: 'Total Cost',
    });

    const target: KpiComparisonData = {
      type: 'target',
      target: 100,
      percentOfTarget: 80,
      toGo: 20,
      label: 'Total Cost',
    };
    expect(toKpiComparisonInfo(target, t)).toEqual({
      type: 'target',
      target: 100,
      percentOfTarget: 80,
      toGo: 20,
      label: 'Total Cost',
    });

    const value: KpiComparisonData = {
      type: 'value',
      value: 42,
      label: 'Total Cost',
      color: '#00ff00',
      numberFormatConfig: { name: 'Percent' },
    };
    expect(toKpiComparisonInfo(value, t)).toEqual({
      type: 'value',
      value: 42,
      label: 'Total Cost',
    });
  });
});

describe('toKpiRenderOptions / toKpiDataPoint', () => {
  it('builds render options and a data point from chart data', () => {
    const chartData: KpiChartData = {
      type: 'kpi',
      hasRows: true,
      value: 120,
      valueTitle: 'Total Revenue',
      valueColor: '#00aa00',
      valuePeriodMs: 1000,
      comparison: {
        type: 'previous-period',
        baseline: 100,
        deltaValue: 20,
        deltaPercent: 20,
        labelKey: 'kpi.comparison.vsPriorMonth',
      },
      sparklinePoints: [{ x: 1, y: 100 }],
    };

    const renderOptions = toKpiRenderOptions(chartData, t);
    expect(renderOptions).toEqual({
      value: 120,
      valueTitle: 'Total Revenue',
      valueColor: '#00aa00',
      valuePeriodMs: 1000,
      comparison: {
        type: 'previous-period',
        baseline: 100,
        deltaValue: 20,
        deltaPercent: 20,
        label: 'kpi.comparison.vsPriorMonth',
      },
      sparklinePoints: [{ x: 1, y: 100 }],
    });

    expect(toKpiDataPoint(renderOptions, dataOptionsWithDate, '2013-01-01T00:00:00')).toEqual({
      origin: 'card',
      comparison: renderOptions.comparison,
      entries: {
        value: {
          dataOption: dataOptionsWithDate.value,
          measure: dataOptionsWithDate.value.column,
          value: 120,
          displayValue: '120',
        },
        // 'previous-period' compares the headline measure against its own prior bucket, so
        // there's no separate measure -- and therefore no comparison entry.
        category: {
          dataOption: dataOptionsWithDate.category,
          attribute: defined(dataOptionsWithDate.category, 'date category').column,
          value: '2013-01-01T00:00:00',
          displayValue: '2013-01',
        },
      },
    });
  });
});

describe('toKpiRenderOptions with a non-date category', () => {
  it("carries the bucket's display text through, for the caption and the sparkline tooltip", () => {
    const chartData: KpiChartData = {
      type: 'kpi',
      hasRows: true,
      value: 90,
      valueTitle: 'Total Revenue',
      categoryValue: 'Female',
      categoryDisplayValue: 'Female',
      sparklinePoints: [
        { x: 0, y: 120, categoryDisplayValue: 'Male' },
        { x: 1, y: 90, categoryDisplayValue: 'Female' },
      ],
    };

    expect(toKpiRenderOptions(chartData, t)).toEqual({
      value: 90,
      valueTitle: 'Total Revenue',
      valueColor: undefined,
      valuePeriodMs: undefined,
      categoryDisplayValue: 'Female',
      comparison: undefined,
      sparklinePoints: [
        { x: 0, y: 120, categoryDisplayValue: 'Male' },
        { x: 1, y: 90, categoryDisplayValue: 'Female' },
      ],
    });
  });
});

describe('comparisonMeasureColumn', () => {
  it('reads the measure of a measure-backed comparison', () => {
    expect(comparisonMeasureColumn({ type: 'delta', value: styledCost })).toBe(styledCost);
    expect(comparisonMeasureColumn({ type: 'value', value: styledCost })).toBe(styledCost);
    expect(comparisonMeasureColumn({ type: 'target', target: styledCost })).toBe(styledCost);
  });

  it('has no measure for previous-period, a fixed-number target, or no comparison', () => {
    expect(comparisonMeasureColumn({ type: 'previous-period' })).toBeUndefined();
    expect(comparisonMeasureColumn({ type: 'target', target: 500 })).toBeUndefined();
    expect(comparisonMeasureColumn(undefined)).toBeUndefined();
  });
});

describe('toKpiDataPoint entries', () => {
  /** Render options carrying only a headline value, for cases that don't exercise the comparison. */
  const valueOnlyRenderOptions = { value: 120, valueTitle: 'Total Revenue' };

  it('omits the value entry when there is no headline value', () => {
    expect(toKpiDataPoint({ valueTitle: 'Total Revenue' }, dataOptionsPlain).entries).toEqual({});
  });

  it('omits the category entry when no category is configured', () => {
    const { entries } = toKpiDataPoint(valueOnlyRenderOptions, dataOptionsPlain, 'ignored');
    expect(entries?.category).toBeUndefined();
  });

  it("omits the category entry for valueMode 'total', whose headline spans every bucket", () => {
    // The data layer leaves `categoryValue` unset in that mode -- the headline is the aggregate
    // over all buckets, so no single bucket identifies it.
    const { entries } = toKpiDataPoint(valueOnlyRenderOptions, dataOptionsWithDate, undefined);
    expect(entries?.category).toBeUndefined();
  });

  it('carries a non-datetime category through unparsed', () => {
    const dataOptions = translateKpiChartDataOptions({
      value: revenue,
      category: DM.Commerce.Gender,
    });
    const { entries } = toKpiDataPoint(valueOnlyRenderOptions, dataOptions, 'Female');
    expect(entries?.category).toMatchObject({ value: 'Female', displayValue: 'Female' });
  });

  it("maps a 'delta' comparison's baseline onto its own measure's entry", () => {
    const dataOptions = translateKpiChartDataOptions({
      value: revenue,
      comparison: { type: 'delta', value: cost },
    });
    const { entries } = toKpiDataPoint(
      {
        ...valueOnlyRenderOptions,
        comparison: {
          type: 'delta',
          baseline: 100,
          deltaValue: 20,
          deltaPercent: 20,
          label: 'Total Cost',
        },
      },
      dataOptions,
    );
    expect(entries?.comparison).toMatchObject({
      dataOption: { column: cost },
      measure: cost,
      value: 100,
      displayValue: '100',
    });
  });

  it("maps a measure-backed 'target' onto the target measure's entry", () => {
    const dataOptions = translateKpiChartDataOptions({
      value: revenue,
      comparison: { type: 'target', target: cost },
    });
    const { entries } = toKpiDataPoint(
      {
        ...valueOnlyRenderOptions,
        comparison: { type: 'target', target: 200, percentOfTarget: 60, toGo: 80, label: 'Target' },
      },
      dataOptions,
    );
    expect(entries?.comparison).toMatchObject({ value: 200, displayValue: '200' });
  });

  it("maps a 'value' comparison onto the secondary measure's entry, with that measure's format", () => {
    const dataOptions = translateKpiChartDataOptions({
      value: revenue,
      comparison: {
        type: 'value',
        value: { column: cost, numberFormatConfig: { name: 'Currency', symbol: '$' } },
      },
    });
    const { entries } = toKpiDataPoint(
      {
        ...valueOnlyRenderOptions,
        comparison: { type: 'value', value: 250000, label: 'Total Cost' },
      },
      dataOptions,
    );
    expect(entries?.comparison).toMatchObject({ value: 250000, displayValue: '$250K' });
  });

  it('has no comparison entry for a fixed-number target, which has no measure of its own', () => {
    const dataOptions = translateKpiChartDataOptions({
      value: revenue,
      comparison: { type: 'target', target: 500 },
    });
    const { entries } = toKpiDataPoint(
      {
        ...valueOnlyRenderOptions,
        comparison: { type: 'target', target: 500, percentOfTarget: 24, toGo: 380, label: '500' },
      },
      dataOptions,
    );
    expect(entries?.comparison).toBeUndefined();
  });

  it('drops the comparison entry when onBeforeRender swapped the comparison type', () => {
    // The configured measure describes a different quantity than the one on display, so
    // attaching it would mislabel the entry -- same guard `toComparisonDisplay` applies.
    const dataOptions = translateKpiChartDataOptions({
      value: revenue,
      comparison: { type: 'delta', value: cost },
    });
    const { entries } = toKpiDataPoint(
      {
        ...valueOnlyRenderOptions,
        comparison: { type: 'value', value: 250000, label: 'Swapped' },
      },
      dataOptions,
    );
    expect(entries?.comparison).toBeUndefined();
  });
});

describe('toComparisonDisplay', () => {
  it('carries over color/numberFormatConfig when the type is unchanged', () => {
    const original: KpiComparisonData = {
      type: 'value',
      value: 42,
      label: 'Total Cost',
      color: '#00ff00',
      numberFormatConfig: { name: 'Percent' },
    };
    const publicInfo = { type: 'value' as const, value: 100, label: 'Adjusted' };
    expect(toComparisonDisplay(original, publicInfo)).toEqual({
      type: 'value',
      value: 100,
      label: 'Adjusted',
      color: '#00ff00',
      numberFormatConfig: { name: 'Percent' },
    });
  });

  it('has no color/format metadata when there is no matching original', () => {
    const publicInfo = { type: 'value' as const, value: 100, label: 'Adjusted' };
    expect(toComparisonDisplay(undefined, publicInfo)).toEqual({
      type: 'value',
      value: 100,
      label: 'Adjusted',
      color: undefined,
      numberFormatConfig: undefined,
    });
  });

  it('does not carry over metadata when the comparison type changed', () => {
    const original: KpiComparisonData = {
      type: 'delta',
      baseline: 100,
      deltaValue: 20,
      deltaPercent: 20,
      label: 'vs cost',
      color: '#ff0000',
    };
    const publicInfo = {
      type: 'target' as const,
      target: 100,
      percentOfTarget: 80,
      toGo: 20,
      label: 'goal',
    };
    expect(toComparisonDisplay(original, publicInfo)).toEqual({
      type: 'target',
      target: 100,
      percentOfTarget: 80,
      toGo: 20,
      label: 'goal',
      color: undefined,
    });
  });
});

describe('buildTargetReadout', () => {
  const target = { target: 1000000, percentOfTarget: 82, toGo: 250000, label: 'Total Cost' };

  it('builds both lines from the localized templates by default', () => {
    expect(buildTargetReadout(target, undefined, t)).toEqual({
      ofGoalText: '82% of goal (1M)',
      toGoText: '250K to go',
    });
  });

  it('omits the percent line when the percent is not computable (zero target)', () => {
    expect(buildTargetReadout({ ...target, percentOfTarget: undefined }, undefined, t)).toEqual({
      ofGoalText: undefined,
      toGoText: '250K to go',
    });
  });

  it('renders consumer override templates instead, interpolating percent/goal/value', () => {
    expect(
      buildTargetReadout(target, undefined, t, {
        ofGoalText: '{{percent}} of {{goal}} target',
        toGoText: '{{value}} remaining',
      }),
    ).toEqual({
      ofGoalText: '82% of Total Cost target',
      toGoText: '250K remaining',
    });
  });

  it('overrides independently: one line overridden, the other stays localized', () => {
    expect(buildTargetReadout(target, undefined, t, { toGoText: '{{value}} left' })).toEqual({
      ofGoalText: '82% of goal (1M)',
      toGoText: '250K left',
    });
  });

  it('formats the amount-to-go with the given number format config', () => {
    expect(buildTargetReadout(target, { name: 'Currency', symbol: '$' }, t).toGoText).toBe(
      '$250K to go',
    );
  });

  it('formats the goal value with the given number format config and exposes it as {{goalValue}}', () => {
    expect(buildTargetReadout(target, { name: 'Currency', symbol: '$' }, t).ofGoalText).toBe(
      '82% of goal ($1M)',
    );
    expect(
      buildTargetReadout(target, undefined, t, { ofGoalText: '{{percent}} of {{goalValue}} goal' })
        .ofGoalText,
    ).toBe('82% of 1M goal');
  });

  it('localizes both lines through the locale templates (Turkish)', () => {
    expect(buildTargetReadout(target, undefined, tTurkish)).toEqual({
      ofGoalText: 'hedefe göre %82 (1M)',
      toGoText: '250K kaldı',
    });
  });
});

describe('buildDeltaCaption', () => {
  const delta = { type: 'delta' as const, baseline: 107270000, label: 'Total Cost' };
  const previousPeriod = {
    type: 'previous-period' as const,
    baseline: 35340000,
    label: 'vs prior month',
  };

  it("wraps a 'delta' measure title in the localized relation and appends the baseline value", () => {
    expect(buildDeltaCaption(delta, undefined, t)).toBe('vs Total Cost (107.27M)');
  });

  it("keeps a 'previous-period' label, which is already a relation, and appends the baseline value", () => {
    expect(buildDeltaCaption(previousPeriod, undefined, t)).toBe('vs prior month (35.34M)');
  });

  it('formats the baseline with the given number format config', () => {
    expect(buildDeltaCaption(delta, { name: 'Currency', symbol: '$' }, t)).toBe(
      'vs Total Cost ($107.27M)',
    );
  });

  it('returns a label override verbatim, without appending the baseline', () => {
    expect(buildDeltaCaption(delta, undefined, t, 'vs budget')).toBe('vs budget');
    // An empty override means "no caption" (the readout renders nothing for an empty string).
    expect(buildDeltaCaption(delta, undefined, t, '')).toBe('');
  });

  it('falls back to the relation against the value alone when the label is empty', () => {
    // A comparison measure titled with a bare number has its label dropped by the data layer;
    // the readout must still anchor the delta to something.
    expect(buildDeltaCaption({ ...delta, label: '' }, undefined, t)).toBe('vs 107.27M');
    expect(buildDeltaCaption({ ...previousPeriod, label: '' }, undefined, t)).toBe('vs 35.34M');
  });
});

describe('summarizeComparisonForAria', () => {
  it('summarizes a delta-shaped comparison as the delta text plus the baseline caption', () => {
    expect(
      summarizeComparisonForAria(
        {
          type: 'previous-period',
          baseline: 100,
          deltaValue: 20,
          deltaPercent: 20,
          label: 'vs prior month',
        },
        undefined,
        t,
      ),
    ).toBe('+20.00% vs prior month (100)');
    expect(
      summarizeComparisonForAria(
        { type: 'delta', baseline: 100, deltaValue: 20, deltaPercent: 20, label: 'Total Cost' },
        undefined,
        t,
      ),
    ).toBe('+20.00% vs Total Cost (100)');
  });

  it('follows the display mode for delta-shaped comparisons, matching the visible readout', () => {
    const delta = {
      type: 'previous-period' as const,
      baseline: 100,
      deltaValue: 20,
      deltaPercent: 20,
      label: 'vs prior month',
    };
    expect(summarizeComparisonForAria(delta, undefined, t, 'value')).toBe(
      '+20 vs prior month (100)',
    );
    expect(summarizeComparisonForAria(delta, undefined, t, 'both')).toBe(
      '+20.00% (+20) vs prior month (100)',
    );
  });

  it('voices a label override verbatim for delta-shaped comparisons, without the baseline', () => {
    const delta = {
      type: 'delta' as const,
      baseline: 100,
      deltaValue: 20,
      deltaPercent: 20,
      label: 'Total Cost',
    };
    expect(summarizeComparisonForAria(delta, undefined, t, 'percent', undefined, 'vs budget')).toBe(
      '+20.00% vs budget',
    );
    // An empty override drops the caption, leaving only the delta text (no trailing space).
    expect(summarizeComparisonForAria(delta, undefined, t, 'percent', undefined, '')).toBe(
      '+20.00%',
    );
  });

  it("feeds a label override into a target's {{goal}} and a value comparison's label", () => {
    expect(
      summarizeComparisonForAria(
        { type: 'target', target: 100, percentOfTarget: 82, toGo: 18, label: 'Total Cost' },
        undefined,
        t,
        'percent',
        { ofGoalText: '{{percent}} of {{goal}}' },
        'Q4 quota',
      ),
    ).toBe('82% of Q4 quota');
    expect(
      summarizeComparisonForAria(
        { type: 'value', value: 100, label: 'Total Cost' },
        undefined,
        t,
        'percent',
        undefined,
        'Cost',
      ),
    ).toBe('Cost 100');
  });

  it('summarizes a target comparison per display: percent (default), value, and both', () => {
    const target = {
      type: 'target' as const,
      target: 100,
      percentOfTarget: 82,
      toGo: 18,
      label: 'Total Cost',
    };
    // The summary must voice the exact strings the visible readout renders (localized
    // `kpi.target.*` templates) and follow the same display semantics, so assistive tech never
    // hears content that isn't shown.
    expect(summarizeComparisonForAria(target, undefined, t)).toBe('82% of goal (100)');
    expect(summarizeComparisonForAria(target, undefined, t, 'percent')).toBe('82% of goal (100)');
    expect(summarizeComparisonForAria(target, undefined, t, 'value')).toBe('18 to go');
    expect(summarizeComparisonForAria(target, undefined, t, 'both')).toBe(
      '82% of goal (100), 18 to go',
    );
  });

  it('voices consumer target-string overrides, same as the visible readout', () => {
    expect(
      summarizeComparisonForAria(
        { type: 'target', target: 100, percentOfTarget: 82, toGo: 18, label: 'Total Cost' },
        undefined,
        t,
        'both',
        { ofGoalText: '{{percent}} of {{goal}}', toGoText: '{{value}} remaining' },
      ),
    ).toBe('82% of Total Cost, 18 remaining');
  });

  it('formats a fractional percent-of-target without integer rounding', () => {
    expect(
      summarizeComparisonForAria(
        { type: 'target', target: 120, percentOfTarget: 83.3333, toGo: 20, label: 'Total Cost' },
        undefined,
        t,
        'percent',
      ),
    ).toBe('83.33% of goal (120)');
  });

  it('falls back to the amount-to-go summary when the target percent is unavailable', () => {
    expect(
      summarizeComparisonForAria(
        { type: 'target', target: 100, percentOfTarget: undefined, toGo: 18, label: 'Total Cost' },
        undefined,
        t,
        'percent',
      ),
    ).toBe('18 to go');
  });

  it('summarizes a value comparison', () => {
    expect(
      summarizeComparisonForAria({ type: 'value', value: 100, label: 'Total Cost' }, undefined, t),
    ).toBe('Total Cost 100');
  });

  it('voices only the number for a value comparison whose label was dropped as a bare number', () => {
    expect(summarizeComparisonForAria({ type: 'value', value: 100, label: '' }, undefined, t)).toBe(
      '100',
    );
  });
});

describe('applyTextTransform', () => {
  it('returns the input untouched for none', () => {
    expect(applyTextTransform('No data', 'none')).toBe('No data');
  });

  it('uppercases and lowercases the whole string', () => {
    expect(applyTextTransform('No data', 'uppercase')).toBe('NO DATA');
    expect(applyTextTransform('No Data', 'lowercase')).toBe('no data');
  });

  it('capitalizes the first letter of each whitespace-separated word, leaving the rest as-is', () => {
    expect(applyTextTransform('vs last year', 'capitalize')).toBe('Vs Last Year');
    expect(applyTextTransform('  two  spaces', 'capitalize')).toBe('  Two  Spaces');
    expect(applyTextTransform('$1.2K to go', 'capitalize')).toBe('$1.2K To Go');
  });

  it('capitalizes after punctuation the way CSS does, but not inside contractions or after digits', () => {
    expect(applyTextTransform('(prior)', 'capitalize')).toBe('(Prior)');
    expect(applyTextTransform('year-to-date', 'capitalize')).toBe('Year-To-Date');
    expect(applyTextTransform("it's fine", 'capitalize')).toBe("It's Fine");
    expect(applyTextTransform('1.2k', 'capitalize')).toBe('1.2k');
  });
});

describe('toKpiSparklineDataPoint', () => {
  const dataOptionsWithGender = translateKpiChartDataOptions({
    value: measureFactory.sum(DM.Commerce.Revenue),
    category: DM.Commerce.Gender,
  });

  it("reports a date bucket's own value and category, marked as a sparkline point", () => {
    const point = toKpiSparklineDataPoint(
      { x: Date.UTC(2013, 0, 1), y: 120, categoryValue: '2013-01-01T00:00:00' },
      dataOptionsWithDate,
    );

    expect(point.origin).toBe('sparkline');
    expect(point.entries?.value).toMatchObject({ value: 120 });
    expect(point.entries?.category).toMatchObject({
      dataOption: dataOptionsWithDate.category,
      attribute: dataOptionsWithDate.category?.column,
      value: '2013-01-01T00:00:00',
    });
  });

  it('never carries a comparison: a comparison describes the headline, not a bucket', () => {
    const point = toKpiSparklineDataPoint(
      { x: 0, y: 5, categoryValue: '2013-01-01T00:00:00' },
      dataOptionsWithDate,
    );

    expect(point).not.toHaveProperty('comparison');
    expect(point.entries).not.toHaveProperty('comparison');
  });

  it('reports a non-date bucket by its category value', () => {
    const point = toKpiSparklineDataPoint(
      { x: 1, y: 80, categoryDisplayValue: 'Male', categoryValue: 'Male' },
      dataOptionsWithGender,
    );

    expect(point.entries?.category).toMatchObject({ value: 'Male', displayValue: 'Male' });
  });

  it('formats a numeric date category value as an epoch instead of throwing', () => {
    const epoch = Date.UTC(2013, 7, 1);
    const point = toKpiSparklineDataPoint(
      { x: epoch, y: 10, categoryValue: epoch },
      dataOptionsWithDate,
    );

    const fromString = toKpiSparklineDataPoint(
      { x: epoch, y: 10, categoryValue: '2013-08-01T00:00:00Z' },
      dataOptionsWithDate,
    );

    expect(point.entries?.category).toMatchObject({
      value: epoch,
      displayValue: fromString.entries?.category?.displayValue,
    });
    expect(point.entries?.category?.displayValue).toBe('2013-08');
  });

  it('omits the category entry for a point without a category value', () => {
    const point = toKpiSparklineDataPoint({ x: Date.UTC(2013, 1, 1), y: 0 }, dataOptionsWithDate);

    expect(point.entries?.value).toMatchObject({ value: 0 });
    expect(point.entries).not.toHaveProperty('category');
  });

  it('omits the value entry for a gap (null y)', () => {
    const point = toKpiSparklineDataPoint(
      { x: 0, y: null, categoryValue: '2013-01-01T00:00:00' },
      dataOptionsWithDate,
    );

    expect(point.entries).not.toHaveProperty('value');
  });
});

describe('isReportableSparklinePoint', () => {
  it('reports a point that carries its category value', () => {
    expect(
      isReportableSparklinePoint(
        { x: Date.UTC(2013, 0, 1), y: 1, categoryValue: '2013-01-01T00:00:00' },
        dataOptionsWithDate,
      ),
    ).toBe(true);
  });

  it('withholds a point that names no bucket of the configured category', () => {
    // A filter builder (cross-filtering, Jump to Dashboard) would read such a point as one with
    // no category at all, i.e. unfiltered.
    expect(isReportableSparklinePoint({ x: Date.UTC(2013, 1, 1), y: 0 }, dataOptionsWithDate)).toBe(
      false,
    );
  });

  it('reports any point when no category is configured', () => {
    expect(isReportableSparklinePoint({ x: 0, y: 1 }, dataOptionsPlain)).toBe(true);
  });
});

describe('toKpiDataPoint origin', () => {
  it("marks the card's own data point as coming from the card", () => {
    expect(toKpiDataPoint({ valueTitle: 'Total Revenue' }, dataOptionsPlain).origin).toBe('card');
  });
});

describe('resolvePeriodCaption', () => {
  const months = [0, 1, 2, 3, 4].map((month) => Date.UTC(2024, month, 1));
  /** Formats an epoch as `'Jan 2024'`, in UTC so the test does not depend on the machine's zone. */
  const formatPeriod = (epochMs: number) =>
    new Date(epochMs).toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  /** Sparkline points over January..May 2024, highlighted where `blurs` is `false`. */
  const pointsWith = (blurs?: readonly boolean[]) =>
    months.map((x, index) => ({ x, blur: blurs?.[index] }));
  const base = { isDateCategory: true, formatPeriod, t };

  it("names a 'last' headline's bucket while nothing is highlighted", () => {
    expect(
      resolvePeriodCaption({ ...base, valuePeriodMs: months[4], sparklinePoints: pointsWith() }),
    ).toBe('May 2024');
  });

  it("names a 'last' headline's bucket while it is the only one highlighted", () => {
    expect(
      resolvePeriodCaption({
        ...base,
        valuePeriodMs: months[2],
        sparklinePoints: pointsWith([true, true, false, true, true]),
      }),
    ).toBe('Mar 2024');
  });

  it("tells a 'last' headline is the latest of several highlighted buckets", () => {
    expect(
      resolvePeriodCaption({
        ...base,
        valuePeriodMs: months[3],
        sparklinePoints: pointsWith([false, true, false, false, true]),
      }),
    ).toBe('Apr 2024 · latest of 3');
  });

  it("leaves a 'total' headline uncaptioned while nothing is highlighted", () => {
    expect(resolvePeriodCaption({ ...base, sparklinePoints: pointsWith() })).toBeUndefined();
  });

  it("names the one bucket a 'total' headline covers", () => {
    expect(
      resolvePeriodCaption({
        ...base,
        sparklinePoints: pointsWith([true, false, true, true, true]),
      }),
    ).toBe('Feb 2024');
  });

  it("names an unbroken run of highlighted buckets under a 'total' headline as a range", () => {
    expect(
      resolvePeriodCaption({
        ...base,
        sparklinePoints: pointsWith([true, false, false, false, true]),
      }),
    ).toBe('Feb 2024 – Apr 2024');
  });

  it("counts highlighted buckets with gaps between them under a 'total' headline", () => {
    expect(
      resolvePeriodCaption({
        ...base,
        sparklinePoints: pointsWith([false, true, false, true, false]),
      }),
    ).toBe('3 selected');
  });

  it("leaves a 'total' headline uncaptioned while every bucket is blurred", () => {
    expect(
      resolvePeriodCaption({
        ...base,
        sparklinePoints: pointsWith([true, true, true, true, true]),
      }),
    ).toBeUndefined();
  });

  it('names the buckets of a dateless category by their own text', () => {
    const genders = ['FEMALE', 'MALE', 'UNSPECIFIED'].map((categoryDisplayValue, x) => ({
      x,
      categoryDisplayValue,
      blur: x === 2,
    }));
    expect(resolvePeriodCaption({ ...base, isDateCategory: false, sparklinePoints: genders })).toBe(
      'FEMALE – MALE',
    );
  });

  it("names a dateless 'last' headline by its bucket's text", () => {
    expect(
      resolvePeriodCaption({
        ...base,
        isDateCategory: false,
        categoryDisplayValue: 'MALE',
        sparklinePoints: [],
      }),
    ).toBe('MALE');
  });
});
