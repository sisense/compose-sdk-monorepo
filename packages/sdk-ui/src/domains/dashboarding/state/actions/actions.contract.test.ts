/**
 * Contract: internal-only actions never reuse a public action `type`, so `type` alone partitions
 * the public and the internal sets (the runtime allow-list reads nothing else).
 *
 * Type-level only: `yarn type-check` checks it, and `expectTypeOf` does not count for the rule.
 */

/* eslint-disable vitest/expect-expect */
import { expectTypeOf } from 'vitest';

import type { InternalOnlyAction } from './internal-actions.js';
import type { DashboardAction } from './public-actions.js';

describe('dashboard action sets', () => {
  it('keeps internal-only action types disjoint from the public ones', () => {
    expectTypeOf<Extract<InternalOnlyAction['type'], DashboardAction['type']>>().toBeNever();
  });
});
