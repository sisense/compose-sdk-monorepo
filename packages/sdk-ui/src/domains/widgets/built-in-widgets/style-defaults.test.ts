import { getChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/chart-builder-factory';

import type { BuiltInWidgetKey } from '../widget-identity/types';
import type { BuiltInWidget } from '../widget-metadata/built-in-widget';
import { BUILT_IN_WIDGETS } from './index';

/** The types whose chart builder has style defaults of its own. */
const TYPES_WITH_STYLE_DEFAULTS = [
  'pie',
  'funnel',
  'sunburst',
  'treemap',
  'sankey',
  'kpi',
  'streamgraph',
] as const;

const defaultsOf = (key: BuiltInWidgetKey) => {
  const manifest: BuiltInWidget = BUILT_IN_WIDGETS[key];
  return manifest.styleOptions?.defaults;
};

const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null;

/** Fails when `actual` shares an object at any depth with `expected`. */
const expectNoSharedObjects = (actual: object, expected: object): void => {
  Object.entries(actual).forEach(([key, value]) => {
    const expectedValue: unknown = Reflect.get(expected, key);
    if (isObject(value) && isObject(expectedValue)) {
      expect(value).not.toBe(expectedValue);
      expectNoSharedObjects(value, expectedValue);
    }
  });
};

describe('built-in widget style defaults', () => {
  it.each(TYPES_WITH_STYLE_DEFAULTS.filter((key) => key !== 'streamgraph'))(
    '%s: getDefaultStyleOptions returns a deep copy of the manifest defaults',
    (key) => {
      const builderDefaults = getChartBuilder(key).designOptions.getDefaultStyleOptions?.();
      const manifestDefaults = defaultsOf(key);
      expect(builderDefaults).toEqual(manifestDefaults);
      expect(builderDefaults).not.toBe(manifestDefaults);
      if (isObject(builderDefaults) && isObject(manifestDefaults)) {
        expectNoSharedObjects(builderDefaults, manifestDefaults);
      }
    },
  );

  it('streamgraph: the chart builder merges the manifest defaults over the common defaults', () => {
    const builderDefaults = getChartBuilder('streamgraph').designOptions.getDefaultStyleOptions?.();
    expect(builderDefaults).toMatchObject(defaultsOf('streamgraph') ?? {});
  });

  it('declares defaults only for the types that have their own', () => {
    const withDefaults = (Object.keys(BUILT_IN_WIDGETS) as BuiltInWidgetKey[]).filter(
      (key) => defaultsOf(key) !== undefined,
    );
    expect([...withDefaults].sort()).toEqual([...TYPES_WITH_STYLE_DEFAULTS].sort());
  });
});
