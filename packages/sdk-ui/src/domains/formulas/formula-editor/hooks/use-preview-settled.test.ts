import { createAttribute, measureFactory } from '@sisense/sdk-data';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  PREVIEW_PAUSE_MS,
  type PreviewServerCheck,
  usePreviewSettled,
} from './use-preview-settled';

const dataSource = { title: 'Sample ECommerce', live: false };
const cost = createAttribute({
  name: 'Cost',
  type: 'numeric-attribute',
  expression: '[Commerce.Cost]',
  dataSource,
});
const sum = measureFactory.customFormula('Total', 'SUM([Cost])', { Cost: cost });
const doubled = measureFactory.customFormula('Total', 'SUM([Cost]) * 2', { Cost: cost });

describe('usePreviewSettled', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('without a server check, settles a formula left as it is for the pause', () => {
    const { result, rerender } = renderHook(({ measure }) => usePreviewSettled(measure, null), {
      initialProps: { measure: sum },
    });
    // The formula the editor opened with runs at once.
    expect(result.current).toBe(true);

    rerender({ measure: doubled });
    expect(result.current).toBe(false);

    act(() => vi.advanceTimersByTime(PREVIEW_PAUSE_MS - 1));
    expect(result.current).toBe(false);

    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe(true);
  });

  it('with a server check, settles a formula only once the server has passed it', () => {
    const { result, rerender } = renderHook(
      ({ check }: { check: PreviewServerCheck }) => usePreviewSettled(doubled, check),
      { initialProps: { check: { isValidating: true, failed: false } } },
    );
    expect(result.current).toBe(false);

    rerender({ check: { isValidating: false, failed: true } });
    expect(result.current).toBe(false);

    rerender({ check: { isValidating: false, failed: false } });
    expect(result.current).toBe(true);
  });
});
