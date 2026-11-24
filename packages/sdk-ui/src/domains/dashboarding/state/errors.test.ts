import type { DashboardAction } from './actions/index.js';
import { DashboardControllerError, isDashboardControllerError } from './errors.js';

describe('DashboardControllerError', () => {
  it('carries the code, action and cause', () => {
    const cause = new Error('server down');
    const action: DashboardAction = { type: 'filters/set', payload: { filters: [] } };
    const error = new DashboardControllerError('persistenceFailed', 'Failed', action, { cause });

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('DashboardControllerError');
    expect(error.code).toBe('persistenceFailed');
    expect(error.message).toBe('Failed');
    expect(error.action).toBe(action);
    expect(error.cause).toBe(cause);
  });

  it('is recognized by isDashboardControllerError', () => {
    expect(isDashboardControllerError(new DashboardControllerError('disposed', 'Disposed'))).toBe(
      true,
    );
    expect(isDashboardControllerError(new Error('other'))).toBe(false);
    expect(isDashboardControllerError({ code: 'disposed' })).toBe(false);
  });
});
