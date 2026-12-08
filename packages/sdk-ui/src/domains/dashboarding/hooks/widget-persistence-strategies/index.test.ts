import { describe, expect, it } from 'vitest';

import { chartPersistenceStrategy } from './chart-persistence-strategy';
import { customPersistenceStrategy } from './custom-persistence-strategy';
import { filterPersistenceStrategy } from './filter-persistence-strategy';
import { persistenceStrategyOf, WIDGET_PERSISTENCE_STRATEGIES } from './index';

const widgetOf = (widgetType: unknown, props: object = {}) =>
  ({ id: 'w', widgetType, ...props } as never);

describe('persistenceStrategyOf', () => {
  it('resolves the chart strategy for chart widgets, whatever the chart type', () => {
    expect(persistenceStrategyOf(widgetOf('chart'))).toBe(chartPersistenceStrategy);
    expect(persistenceStrategyOf(widgetOf('chart', { chartType: 'image' }))).toBe(
      chartPersistenceStrategy,
    );
  });

  it('resolves the custom strategy for custom widgets, the tabber included', () => {
    expect(persistenceStrategyOf(widgetOf('custom', { customWidgetType: 'tabber-buttons' }))).toBe(
      customPersistenceStrategy,
    );
  });

  it('resolves the filter strategy for filter widgets', () => {
    expect(persistenceStrategyOf(widgetOf('filter'))).toBe(filterPersistenceStrategy);
  });

  it.each(['pivot', 'text', 'narrative'])('has no strategy for %s widgets', (type) => {
    expect(persistenceStrategyOf(widgetOf(type))).toBeUndefined();
  });

  it.each([undefined, 'unknown', 'toString', '__proto__'])(
    'has no strategy for the widget type %s',
    (type) => {
      expect(persistenceStrategyOf(widgetOf(type))).toBeUndefined();
    },
  );

  it('keys the default strategies by family only', () => {
    expect(Object.keys(WIDGET_PERSISTENCE_STRATEGIES)).toEqual(['chart', 'custom', 'filter']);
  });
});
