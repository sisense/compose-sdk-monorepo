import { BUILT_IN_WIDGETS } from '../built-in-widgets';
import type { WidgetProps } from '../components/widget/types';
import type { BuiltInWidgetKey } from './types';
import {
  customWidgetKey,
  familyOfKey,
  isBuiltInChartKey,
  isBuiltInWidgetKey,
  isCustomWidgetKey,
  widgetKeyOf,
} from './widget-key';

describe('widget keys', () => {
  it('prefixes custom widget types with custom:', () => {
    expect(customWidgetKey('tabber-buttons')).toBe('custom:tabber-buttons');
    expect(customWidgetKey('line')).toBe('custom:line');
  });

  it('recognizes custom keys', () => {
    expect(isCustomWidgetKey('custom:my-widget')).toBe(true);
    expect(isCustomWidgetKey('line')).toBe(false);
    expect(isCustomWidgetKey('pivot')).toBe(false);
  });

  it('resolves the family of a custom key to custom', () => {
    expect(familyOfKey('custom:my-widget')).toBe('custom');
    expect(familyOfKey(customWidgetKey('line'))).toBe('custom');
  });

  it.each(Object.keys(BUILT_IN_WIDGETS) as BuiltInWidgetKey[])(
    'resolves the family of the built-in key %s from its descriptor',
    (key) => {
      expect(familyOfKey(key)).toBe(BUILT_IN_WIDGETS[key].widgetType);
    },
  );
});

describe('widgetKeyOf', () => {
  it.each([
    [{ widgetType: 'chart', chartType: 'line' }, 'line'],
    [{ widgetType: 'chart', chartType: 'table' }, 'table'],
    [{ widgetType: 'pivot' }, 'pivot'],
    [{ widgetType: 'text' }, 'text'],
    [{ widgetType: 'narrative' }, 'narrative'],
    [{ widgetType: 'filter' }, 'filter'],
    [{ widgetType: 'custom', customWidgetType: 'line' }, 'custom:line'],
  ])('resolves the key of %o to %s', (props, key) => {
    expect(widgetKeyOf({ id: 'widget', ...props } as WidgetProps)).toBe(key);
  });
});

describe('isBuiltInWidgetKey', () => {
  it('accepts every built-in key', () => {
    (Object.keys(BUILT_IN_WIDGETS) as BuiltInWidgetKey[]).forEach((key) =>
      expect(isBuiltInWidgetKey(key)).toBe(true),
    );
  });

  it('rejects custom keys, unknown types and non-strings', () => {
    [customWidgetKey('line'), 'unknown', 'toString', undefined, null, 42].forEach((value) =>
      expect(isBuiltInWidgetKey(value)).toBe(false),
    );
  });
});

describe('isBuiltInChartKey', () => {
  it('accepts every built-in key whose family is chart, and no other built-in key', () => {
    (Object.keys(BUILT_IN_WIDGETS) as BuiltInWidgetKey[]).forEach((key) =>
      expect(isBuiltInChartKey(key)).toBe(familyOfKey(key) === 'chart'),
    );
  });

  it('rejects custom keys, unknown types and non-strings', () => {
    [customWidgetKey('line'), 'unknown', undefined, null, 42].forEach((value) =>
      expect(isBuiltInChartKey(value)).toBe(false),
    );
  });

  // It reads `familyOfKey`, which indexes the manifest table, so an inherited member name must be
  // rejected by the key check before it gets there.
  it('rejects an inherited member name instead of indexing the manifest table with it', () => {
    ['toString', 'valueOf', 'constructor', 'hasOwnProperty', '__proto__'].forEach((value) =>
      expect(isBuiltInChartKey(value)).toBe(false),
    );
  });
});
