import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useLastDefined } from './use-last-defined.js';

type Slice = { count: number; offset: number };
type Props = { value: Slice | null | undefined };

describe('useLastDefined', () => {
  it('returns undefined while no value has been defined yet', () => {
    const { result, rerender } = renderHook<Slice, Props>(({ value }) => useLastDefined(value), {
      initialProps: { value: null },
    });
    expect(result.current).toBeUndefined();

    rerender({ value: undefined });
    expect(result.current).toBeUndefined();
  });

  it('returns the current value while it is defined', () => {
    const first = { count: 1, offset: 0 };
    const second = { count: 2, offset: 0 };
    const { result, rerender } = renderHook<Slice, Props>(({ value }) => useLastDefined(value), {
      initialProps: { value: first },
    });
    expect(result.current).toBe(first);

    rerender({ value: second });
    expect(result.current).toBe(second);
  });

  it('returns the last defined value while the value is null or undefined', () => {
    const first = { count: 1, offset: 0 };
    const second = { count: 2, offset: 1 };
    const { result, rerender } = renderHook<Slice, Props>(({ value }) => useLastDefined(value), {
      initialProps: { value: first },
    });

    rerender({ value: null });
    expect(result.current).toEqual(first);

    rerender({ value: second });
    rerender({ value: undefined });
    expect(result.current).toEqual(second);

    rerender({ value: null });
    expect(result.current).toEqual(second);
  });
});
