import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { readPermissions, useFormulaPermissions } from './use-formula-permissions';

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

describe('readPermissions', () => {
  it('reads the flags, and allows what the instance does not say', () => {
    expect(readPermissions({ canEdit: false, canDelete: true })).toEqual({
      canEdit: false,
      canDelete: true,
    });
    expect(readPermissions({ title: 'From before formula permissions' })).toEqual({
      canEdit: true,
      canDelete: true,
    });
    expect(readPermissions(null)).toEqual({ canEdit: true, canDelete: true });
  });
});

describe('useFormulaPermissions', () => {
  beforeEach(() => {
    get.mockReset();
    context.current = { app: context.app, isInitialized: true };
  });

  it("asks the formula's page details, and loads until they answer", async () => {
    get.mockResolvedValue({ canEdit: false, canDelete: false, canShare: false });
    const { result } = renderHook(() => useFormulaPermissions('f 1'));

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current).toMatchObject({ canEdit: false, canDelete: false });
    expect(get).toHaveBeenCalledWith('api/v1/formulas/f%201?view=page', undefined, {
      skipTrackingParam: true,
    });
  });

  it('allows both when the request fails, as an instance without that page answers', async () => {
    get.mockRejectedValue(new Error('400'));
    const { result } = renderHook(() => useFormulaPermissions('f1'));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current).toMatchObject({ canEdit: true, canDelete: true });
  });

  it('asks nothing without a Sisense context, and allows both', () => {
    context.current = { isInitialized: false };
    const { result } = renderHook(() => useFormulaPermissions('f1'));

    expect(result.current).toEqual({ canEdit: true, canDelete: true, isLoading: false });
    expect(get).not.toHaveBeenCalled();
  });

  it('loads again for a new formula, not showing what the last one allowed', () => {
    get.mockResolvedValue({ canEdit: true, canDelete: true });
    const { result, rerender } = renderHook(({ oid }) => useFormulaPermissions(oid), {
      initialProps: { oid: undefined as string | undefined },
    });
    expect(result.current.isLoading).toBe(false);

    get.mockReturnValue(new Promise(() => {}));
    rerender({ oid: 'a' });

    expect(result.current.isLoading).toBe(true);
  });

  it("keeps a late answer for the last formula off the new one's permissions", async () => {
    let answerA: (raw: unknown) => void = () => {};
    get
      .mockReturnValueOnce(new Promise((resolve) => (answerA = resolve)))
      .mockResolvedValueOnce({ canEdit: false, canDelete: false });
    const initialProps: { oid: string | undefined } = { oid: 'a' };
    const { result, rerender } = renderHook(({ oid }) => useFormulaPermissions(oid), {
      initialProps,
    });

    // Back from Manage on A, then Manage on B, which the user may not change.
    rerender({ oid: undefined });
    rerender({ oid: 'b' });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    // A's answer comes after B's: it must not reach B's state.
    await act(async () => {
      answerA({ canEdit: true, canDelete: true });
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(result.current).toMatchObject({ canEdit: false, canDelete: false });
  });

  it('asks nothing without a formula, even with an app, and allows both', () => {
    const { result } = renderHook(() => useFormulaPermissions(undefined));

    expect(result.current).toEqual({ canEdit: true, canDelete: true, isLoading: false });
    expect(get).not.toHaveBeenCalled();
  });
});
