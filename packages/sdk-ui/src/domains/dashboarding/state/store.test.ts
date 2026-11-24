import { createTestState } from './__test-helpers__/state-fixtures.js';
import { createDashboardStore } from './store.js';

describe('createDashboardStore', () => {
  afterEach(() => vi.restoreAllMocks());

  it('ST-01 replaces the state and notifies listeners synchronously, in subscription order', () => {
    const initial = createTestState();
    const store = createDashboardStore(initial);
    const calls: string[] = [];
    store.subscribe(() => calls.push(`a:${store.getState() === initial}`));
    store.subscribe(() => calls.push(`b:${store.getState() === initial}`));
    const next = { ...initial };

    store.setState(next);

    expect(store.getState()).toBe(next);
    expect(calls).toEqual(['a:false', 'b:false']);
  });

  it('ST-02 does not notify when the same reference is set', () => {
    const initial = createTestState();
    const store = createDashboardStore(initial);
    const listener = vi.fn();
    store.subscribe(listener);

    store.setState(initial);

    expect(listener).not.toHaveBeenCalled();
  });

  it('ST-03 logs a throwing listener and still notifies the others; unsubscribe stops notifications', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const store = createDashboardStore(createTestState());
    const after = vi.fn();
    const removed = vi.fn();
    store.subscribe(() => {
      throw new Error('boom');
    });
    store.subscribe(after);
    const unsubscribe = store.subscribe(removed);
    unsubscribe();

    store.setState({ ...store.getState() });

    expect(consoleError).toHaveBeenCalledWith(
      '[DashboardStore] listener failed',
      expect.any(Error),
    );
    expect(after).toHaveBeenCalledTimes(1);
    expect(removed).not.toHaveBeenCalled();
  });

  it('ST-04 destroy drops all listeners and keeps getState working', () => {
    const store = createDashboardStore(createTestState());
    const listener = vi.fn();
    store.subscribe(listener);

    store.destroy();
    const next = { ...store.getState() };
    store.setState(next);

    expect(listener).not.toHaveBeenCalled();
    expect(store.getState()).toBe(next);
  });
});
