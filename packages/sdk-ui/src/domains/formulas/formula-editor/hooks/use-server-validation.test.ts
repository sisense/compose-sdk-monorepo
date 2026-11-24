import { type CalculatedMeasure, createAttribute, measureFactory } from '@sisense/sdk-data';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useServerValidation } from './use-server-validation';

// Hoisted so the mocked context hands back the same `app` on every render: a new one would start
// a new check each time.
const { httpClient, app } = vi.hoisted(() => {
  const client = { post: vi.fn() };
  return { httpClient: client, app: { httpClient: client } };
});

vi.mock('@/infra/contexts/sisense-context/sisense-context', () => ({
  useSisenseContext: () => ({ app }),
}));

const cost = createAttribute({
  name: 'Cost',
  type: 'numeric-attribute',
  expression: '[Commerce.Cost]',
});
const sum = measureFactory.customFormula('Formula', 'SUM([Cost])', { Cost: cost });
const max = measureFactory.customFormula('Formula', 'MAX([Cost])', { Cost: cost });

const check = (measure: CalculatedMeasure) =>
  renderHook(
    (props: { measure: CalculatedMeasure }) =>
      useServerValidation({
        dataSource: 'Sample ECommerce',
        measure: props.measure,
        expressionLength: 11,
        debounceMs: 0,
      }),
    { initialProps: { measure } },
  );

describe('useServerValidation', () => {
  beforeEach(() => {
    // A reset, not a clear: an answer queued for a check that never ran must not reach the next test.
    httpClient.post.mockReset();
  });

  it('reads the formula’s type off the server’s answer', async () => {
    httpClient.post.mockResolvedValue({ error: false, dataType: 'numeric' });
    const { result } = check(sum);

    await waitFor(() => expect(result.current.isValidating).toBe(false));
    expect(result.current.dataType).toBe('numeric');
  });

  it('drops the type as soon as the formula changes, before the server answers for it', async () => {
    httpClient.post.mockResolvedValueOnce({ error: false, dataType: 'numeric' });
    const { result, rerender } = check(sum);
    await waitFor(() => expect(result.current.dataType).toBe('numeric'));

    // The server has not answered for the new formula yet.
    httpClient.post.mockReturnValueOnce(new Promise(() => {}));
    rerender({ measure: max });

    expect(result.current.isValidating).toBe(true);
    expect(result.current.dataType).toBeUndefined();
  });

  it('names no type for a formula the server turns down', async () => {
    httpClient.post.mockResolvedValue({ error: true, message: 'Bad formula', dataType: 'numeric' });
    const { result } = check(sum);

    await waitFor(() => expect(result.current.serverDiagnostic?.message).toBe('Bad formula'));
    expect(result.current.dataType).toBeUndefined();
  });
});
