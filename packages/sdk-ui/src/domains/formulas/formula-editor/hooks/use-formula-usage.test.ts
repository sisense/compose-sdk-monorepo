import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { UNKNOWN_USAGE } from '../core/formula-usage';
import { useFormulaUsage } from './use-formula-usage';

// One app for every render, as the context gives it; a test may take it away or the provider.
const context = vi.hoisted(() => {
  const app = { httpClient: { get: vi.fn() } };
  const current: { app?: typeof app; isInitialized: boolean } = { app, isInitialized: true };
  return { app, current };
});
const get = context.app.httpClient.get;
vi.mock('@/infra/contexts/sisense-context/sisense-context', () => ({
  useSisenseContext: () => context.current,
}));

const answer = [
  {
    formulaId: 'f1',
    usedByDashboards: [{ dashboardid: 'd1', dashboardTitle: 'Q3 review' }],
    usedByWidgets: [],
    usedByFormulas: [],
    usedByAlerts: [],
  },
];

describe('useFormulaUsage', () => {
  beforeEach(() => {
    get.mockReset();
    context.current = { app: context.app, isInitialized: true };
  });

  it('loads while a provider is still making its app, and asks once it has one', async () => {
    get.mockResolvedValue(answer);
    context.current = { isInitialized: true };
    const { result, rerender } = renderHook(() => useFormulaUsage('f1'));

    // Not "could not be checked": the provider has not had the chance to ask yet.
    expect(result.current).toEqual({ usage: UNKNOWN_USAGE, isLoading: true });
    expect(get).not.toHaveBeenCalled();

    context.current = { app: context.app, isInitialized: true };
    rerender();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(get).toHaveBeenCalledWith('api/v1/formulas/usage?oids=f1', undefined, {
      skipTrackingParam: true,
    });
    expect(result.current.usage).toMatchObject({ total: 1, unknown: false });
  });

  it('asks nothing with no Sisense context, and is not loading', () => {
    context.current = { isInitialized: false };
    const { result } = renderHook(() => useFormulaUsage('f1'));

    expect(result.current).toEqual({ usage: UNKNOWN_USAGE, isLoading: false });
    expect(get).not.toHaveBeenCalled();
  });

  it('reads a failed request as unknown, never as unused', async () => {
    get.mockRejectedValue(new Error('500'));
    const { result } = renderHook(() => useFormulaUsage('f1'));

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current).toEqual({ usage: UNKNOWN_USAGE, isLoading: false }));
  });
});
