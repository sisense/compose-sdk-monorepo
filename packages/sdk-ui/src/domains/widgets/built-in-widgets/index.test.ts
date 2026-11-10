import { expectTypeOf } from 'vitest';

import type { BuiltInWidgetKey } from '../widget-identity/types';
import { type BuiltInWidget, defineBuiltInWidget } from '../widget-metadata/built-in-widget';
import { BUILT_IN_WIDGETS, type BuiltInWidgetTable, TABBER_WIDGET } from './index';

/** Built-in types that declare no loading skeleton, and why. */
const WITHOUT_LOADING_SKELETON: Readonly<Partial<Record<BuiltInWidgetKey, string>>> = {
  filter: 'FilterWidget draws its own field-shaped skeleton',
  text: 'the text widget never loads data',
};

describe('BUILT_IN_WIDGETS', () => {
  it('has exactly one manifest per BuiltInWidgetKey, filed under its own key', () => {
    expectTypeOf<keyof typeof BUILT_IN_WIDGETS>().toEqualTypeOf<BuiltInWidgetKey>();
    // A manifest filed under another key does not satisfy the table type.
    expectTypeOf<{ pie: (typeof BUILT_IN_WIDGETS)['line'] }>().not.toMatchTypeOf<
      Pick<BuiltInWidgetTable, 'pie'>
    >();
    Object.entries(BUILT_IN_WIDGETS).forEach(([key, manifest]) => {
      expect(manifest.key).toBe(key);
    });
  });

  it('keeps the tabber manifest beside the table, not in it', () => {
    expect(Object.keys(BUILT_IN_WIDGETS)).toHaveLength(24);
    expect(Object.values(BUILT_IN_WIDGETS)).not.toContain(TABBER_WIDGET);
    expect(TABBER_WIDGET.key).toBe('custom:tabber-buttons');
  });
});

describe('defineBuiltInWidget', () => {
  it('returns its argument unchanged', () => {
    const manifest = { ...BUILT_IN_WIDGETS.line };
    expect(defineBuiltInWidget(manifest)).toBe(manifest);
  });

  it('declares a loading skeleton shape for every type that loads, other than the generic one', () => {
    const keys = Object.keys(BUILT_IN_WIDGETS) as BuiltInWidgetKey[];
    const manifestOf = (key: BuiltInWidgetKey): BuiltInWidget => BUILT_IN_WIDGETS[key];
    const shapeOf = (key: BuiltInWidgetKey) => manifestOf(key).loadingSkeleton;

    expect(keys.filter((key) => shapeOf(key) === undefined).sort()).toEqual(
      Object.keys(WITHOUT_LOADING_SKELETON).sort(),
    );
    expect(keys.filter((key) => shapeOf(key) === 'generic')).toEqual([]);
  });
});
