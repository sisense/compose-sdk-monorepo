import { expectTypeOf } from 'vitest';

import type { Condition, ConditionContext } from '@/domains/widgets/widget-metadata/condition';

import * as Composer from './index';
import * as ComposerNode from './index-node';

/**
 * The condition helpers have to be reachable from the entries a consumer imports, not only from
 * their source module: a Node-side caller that reads data panel inputs evaluates `visibleWhen`
 * without the React-dependent in-company entry. Each check goes through the entry namespace, so
 * removing a line from either barrel fails it.
 */
describe('condition helpers on the analytics-composer entries', () => {
  const context: ConditionContext = { chartType: 'column', slotItemCounts: { value: 2 } };
  const visibleWhen: Condition = { all: [{ path: 'chartType', equals: 'column' }] };

  it.each([
    ['analytics-composer', Composer],
    ['analytics-composer/node', ComposerNode],
  ] as const)('are exported as runtime values by %s', (_name, entry) => {
    expect(entry.isValidCondition(visibleWhen)).toBe(true);
    expect(entry.isValidCondition({ path: 'chartType' })).toBe(false);
    expect(entry.evaluateCondition(visibleWhen, context)).toBe(true);
    expect(entry.evaluateCondition({ slot: 'value', minItems: 3 }, context)).toBe(false);
    expect(entry.isDataPanelInputVisible({ visibleWhen }, context)).toBe(true);
    expect(entry.isDataPanelInputVisible({}, context)).toBe(true);
  });

  // Type-level checks only: each assertion is `expectTypeOf`, which the rule does not count.
  // eslint-disable-next-line vitest/expect-expect
  it('exports the condition types from both entries', () => {
    expectTypeOf<Composer.Condition>().toEqualTypeOf<Condition>();
    expectTypeOf<ComposerNode.Condition>().toEqualTypeOf<Condition>();
    expectTypeOf<Composer.ConditionContext>().toEqualTypeOf<ConditionContext>();
    expectTypeOf<ComposerNode.ConditionContext>().toEqualTypeOf<ConditionContext>();
    expectTypeOf<Composer.WithVisibleWhen['visibleWhen']>().toEqualTypeOf<Condition | undefined>();
    expectTypeOf<ComposerNode.WithVisibleWhen['visibleWhen']>().toEqualTypeOf<
      Condition | undefined
    >();
  });
});
