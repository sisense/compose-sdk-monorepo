import { createAttribute, filterFactory, measureFactory } from '@sisense/sdk-data';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSharedFormulas } from './use-shared-formulas';

// Hoisted so the mocked context hands back the SAME `app` on every render — a fresh object would
// retrigger the load effect on each render and spin forever.
const { httpClient, app } = vi.hoisted(() => {
  const client = { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() };
  return { httpClient: client, app: { httpClient: client } };
});

vi.mock('@/infra/contexts/sisense-context/sisense-context', () => ({
  useSisenseContext: () => ({ app }),
}));

const dataSource = { title: 'Sample ECommerce', type: 'elasticube' as const };
const details = {
  name: 'My Formula',
  expression: 'count([Brand ID])',
  description: '123',
  aiContext: '234',
};
const buildContext = () => ({ '[Brand ID]': { dim: '[Commerce.Brand ID]' } });

const setup = async () => {
  const { result } = renderHook(() => useSharedFormulas(dataSource, buildContext));
  await waitFor(() => expect(httpClient.get).toHaveBeenCalled());
  return result;
};

describe('useSharedFormulas write payloads', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    httpClient.get.mockResolvedValue([]);
    httpClient.post.mockResolvedValue(undefined);
    httpClient.patch.mockResolvedValue(undefined);
    httpClient.delete.mockResolvedValue(undefined);
  });

  it('scopes a NEW formula to its data source', async () => {
    const result = await setup();

    await result.current.create(details);

    const [endpoint, body] = httpClient.post.mock.calls[0];
    expect(endpoint).toBe('api/v1/formulas');
    expect(body).toMatchObject({
      title: 'My Formula',
      formula: 'count([Brand ID])',
      description: '123',
      aiContext: '234',
      datasourceTitle: 'Sample ECommerce',
    });
  });

  it('never resends datasourceTitle on update — the API rejects it with a 400', async () => {
    const result = await setup();

    await result.current.update('f29f4f7f-b56c-4574-9697-7fe514df9cde', details);

    const [endpoint, body] = httpClient.patch.mock.calls[0];
    expect(endpoint).toBe('api/v1/formulas/f29f4f7f-b56c-4574-9697-7fe514df9cde?flat=true');
    expect(body).not.toHaveProperty('datasourceTitle');
    expect(body).toMatchObject({ title: 'My Formula', description: '123', aiContext: '234' });
  });

  it('sends the resolved context with both writes', async () => {
    const result = await setup();

    await result.current.create(details);
    await result.current.update('abc', details);

    expect(httpClient.post.mock.calls[0][1].context).toEqual(buildContext());
    expect(httpClient.patch.mock.calls[0][1].context).toEqual(buildContext());
  });

  it('deletes by oid', async () => {
    const result = await setup();

    await result.current.remove('abc-123');

    expect(httpClient.delete).toHaveBeenCalledWith('api/v1/formulas/abc-123');
  });
});

describe('useSharedFormulas writes, against what the instance accepts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    httpClient.get.mockResolvedValue([]);
    httpClient.post.mockResolvedValue(undefined);
  });

  it('saves the text its context was built from, which names each token filter', async () => {
    const cost = createAttribute({
      name: 'Cost',
      type: 'numeric-attribute',
      expression: '[Commerce.Cost]',
      dataSource,
    });
    const measure = measureFactory.customFormula('Filtered', '(SUM([Cost]), [csdkFilter0])', {
      Cost: cost,
      csdkFilter0: filterFactory.between(cost, 100, 1000),
    });
    const result = await setup();

    await result.current.create({ ...details, expression: 'SUM([Cost])', measure });

    expect(httpClient.post.mock.calls[0][1].formula).toBe('(SUM([Cost]), [csdkFilter0])');
  });

  it('stores a shared formula it uses as a reference to it', async () => {
    const { result } = renderHook(() =>
      useSharedFormulas(dataSource, () => ({
        '[My Formula]': { title: 'My Formula', formula: 'sum([Cost])', context: {}, oid: 'f-1' },
      })),
    );
    await waitFor(() => expect(httpClient.get).toHaveBeenCalled());

    await result.current.create(details);

    expect(httpClient.post.mock.calls[0][1].context).toEqual({
      '[My Formula]': { formulaRef: 'f-1' },
    });
  });
});

describe('useSharedFormulas reads', () => {
  const stored = {
    oid: 'f-2',
    title: 'QA test',
    formula: 'sum([7BB00-7A4]) * 2',
    owner: 'u-1',
    context: {
      '[7BB00-7A4]': {
        dim: '[Commerce.Cost]',
        table: 'Commerce',
        column: 'Cost',
        datatype: 'numeric',
        agg: 'sum',
        title: 'Total Cost',
      },
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    httpClient.get.mockImplementation((url: string) =>
      Promise.resolve(
        url.startsWith('api/v1/users/u-1')
          ? { firstName: 'Ada', lastName: 'Lovelace', userName: 'ada@example.com' }
          : [stored],
      ),
    );
  });

  it('reads the keys the instance stored as names, and names the owner', async () => {
    const { result } = renderHook(() => useSharedFormulas(dataSource));

    await waitFor(() => expect(result.current.formulas[0]?.ownerName).toBe('Ada Lovelace'));
    expect(result.current.formulas[0].expression).toBe('sum([Total Cost]) * 2');
    expect(httpClient.get).toHaveBeenCalledWith(
      'api/v1/users/u-1?fields=firstName,lastName,userName',
      undefined,
      { skipTrackingParam: true },
    );
  });

  it('keeps the list while a refresh loads', async () => {
    const { result } = renderHook(() => useSharedFormulas(dataSource));
    await waitFor(() => expect(result.current.formulas).toHaveLength(1));
    httpClient.get.mockReturnValue(new Promise(() => {}));

    act(() => result.current.refresh());

    expect(result.current.isLoading).toBe(true);
    expect(result.current.formulas).toHaveLength(1);
  });
});
