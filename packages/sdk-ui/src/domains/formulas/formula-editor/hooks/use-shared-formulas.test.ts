import { createAttribute, filterFactory, measureFactory } from '@sisense/sdk-data';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useSharedFormulas } from './use-shared-formulas';

// Hoisted so the mocked context hands back the SAME `app` on every render — a fresh object would
// retrigger the load effect on each render and spin forever. Its instance has shared formulas on
// unless a test turns them off.
const { httpClient, sharedFormulas, app } = vi.hoisted(() => {
  const client = { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() };
  const feature = { key: 'sharedFormulas', active: true };
  return {
    httpClient: client,
    sharedFormulas: feature,
    app: { httpClient: client, settings: { serverFeatures: { sharedFormulas: feature } } },
  };
});

vi.mock('@/infra/contexts/sisense-context/sisense-context', () => ({
  useSisenseContext: () => ({ app, isInitialized: true }),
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

  it('saves the context its measure carries when the host builds none', async () => {
    const { result } = renderHook(() => useSharedFormulas(dataSource));
    await waitFor(() => expect(httpClient.get).toHaveBeenCalled());
    const cost = createAttribute({
      name: 'Cost',
      type: 'numeric-attribute',
      expression: '[Commerce.Cost]',
    });
    const measure = measureFactory.customFormula('Margin', 'SUM([Cost])', { '[Cost]': cost });

    await result.current.create({ ...details, expression: 'SUM([Cost])', measure });
    await result.current.update('f1', { ...details, expression: 'SUM([Cost])', measure });

    const created = httpClient.post.mock.calls[0][1];
    const updated = httpClient.patch.mock.calls[0][1];
    expect(created.context).toEqual({
      '[Cost]': expect.objectContaining({ dim: '[Commerce.Cost]' }),
    });
    expect(updated.context).toEqual(created.context);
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

  it('answers a save with the new formula’s server id, and nothing when the instance names none', async () => {
    const result = await setup();
    httpClient.post.mockResolvedValueOnce({ oid: 'new-oid', title: 'My Formula', context: {} });

    await expect(result.current.create(details)).resolves.toEqual({ oid: 'new-oid' });
    await expect(result.current.create(details)).resolves.toBeUndefined();
  });

  it('saves what Create formula picked on its own data source and type, as its onCreate', async () => {
    const result = await setup();
    const healthcare = { title: 'Sample Healthcare', type: 'elasticube' as const };

    await result.current.create({
      ...details,
      dataSource: healthcare,
      outputType: 'calculatedDimension',
    });
    await result.current.create({ ...details, dataSource: healthcare, outputType: 'measure' });

    expect(httpClient.post.mock.calls[0][1]).toMatchObject({
      datasourceTitle: 'Sample Healthcare',
      type: 'calculated_dimension',
    });
    expect(httpClient.post.mock.calls[1][1].datasourceTitle).toBe('Sample Healthcare');
    expect(httpClient.post.mock.calls[1][1]).not.toHaveProperty('type');
  });

  it('creates a calculated dimension as one, and a measure as the instance’s default', async () => {
    const result = await setup();

    await result.current.create({ ...details, outputType: 'calculatedDimension' });
    await result.current.create({ ...details, outputType: 'measure' });
    await result.current.create(details);

    expect(httpClient.post.mock.calls[0][1]).toMatchObject({ type: 'calculated_dimension' });
    expect(httpClient.post.mock.calls[1][1]).not.toHaveProperty('type');
    expect(httpClient.post.mock.calls[2][1]).not.toHaveProperty('type');
  });

  it('leaves the stored kind alone on update', async () => {
    const result = await setup();

    await result.current.update('f1', { ...details, outputType: 'calculatedDimension' });

    expect(httpClient.patch.mock.calls[0][1]).not.toHaveProperty('type');
  });

  it('never resends datasourceTitle on update — the API rejects it with a 400', async () => {
    const result = await setup();

    await result.current.update('f29f4f7f-b56c-4574-9697-7fe514df9cde', details);

    const [endpoint, body] = httpClient.patch.mock.calls[0];
    expect(endpoint).toBe('api/v1/formulas/f29f4f7f-b56c-4574-9697-7fe514df9cde?flat=true');
    expect(body).not.toHaveProperty('datasourceTitle');
    expect(body).toMatchObject({ title: 'My Formula', description: '123', aiContext: '234' });
  });

  it('sends the resolved context with a new formula and with a new definition', async () => {
    const brandId = createAttribute({
      name: 'Brand ID',
      type: 'numeric-attribute',
      expression: '[Commerce.Brand ID]',
      dataSource,
    });
    const measure = measureFactory.customFormula('My Formula', 'count([Brand ID])', {
      'Brand ID': brandId,
    });
    const result = await setup();

    await result.current.create(details);
    await result.current.update('abc', { ...details, measure });

    expect(httpClient.post.mock.calls[0][1].context).toEqual(buildContext());
    expect(httpClient.patch.mock.calls[0][1].context).toEqual(buildContext());
  });

  it('changes only the details when no definition comes with them', async () => {
    const result = await setup();

    await result.current.update('abc', details);

    // The stored formula and its context — with the shared formulas it refers to — stay as they are.
    expect(httpClient.patch.mock.calls[0][1]).toEqual({
      title: 'My Formula',
      description: '123',
      aiContext: '234',
    });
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
    httpClient.get.mockResolvedValue([stored]);
  });

  it('reads the keys the instance stored as names, and asks for no user', async () => {
    const { result } = renderHook(() => useSharedFormulas(dataSource));

    await waitFor(() => expect(result.current.formulas).toHaveLength(1));
    expect(result.current.formulas[0].expression).toBe('sum([Total Cost]) * 2');
    // The list names no one, so no user is looked up.
    expect(httpClient.get).toHaveBeenCalledTimes(1);
    expect(httpClient.get.mock.calls[0][0]).not.toContain('api/v1/users');
  });

  it('keeps the kind the instance stored it as, which decides where the editor lists it', async () => {
    httpClient.get.mockResolvedValue([{ ...stored, kind: 'calculated_dimension' }]);
    const { result } = renderHook(() => useSharedFormulas(dataSource));

    await waitFor(() => expect(result.current.formulas[0]?.kind).toBe('calculated_dimension'));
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

describe('useSharedFormulas where the instance has shared formulas off', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sharedFormulas.active = false;
  });
  afterEach(() => {
    sharedFormulas.active = true;
  });

  it('asks the instance nothing and says shared formulas are off', async () => {
    const { result } = renderHook(() => useSharedFormulas(dataSource));
    await act(async () => {});

    expect(result.current.enabled).toBe(false);
    expect(result.current.formulas).toEqual([]);
    expect(result.current.isLoading).toBe(false);
    expect(httpClient.get).not.toHaveBeenCalled();
  });

  it('drops the list it had once shared formulas are off', async () => {
    sharedFormulas.active = true;
    httpClient.get.mockResolvedValue([{ oid: 'f1', title: 'Margin', formula: 'SUM([Cost])' }]);
    const { result, rerender } = renderHook(() => useSharedFormulas(dataSource));
    await waitFor(() => expect(result.current.formulas).toHaveLength(1));

    sharedFormulas.active = false;
    rerender();

    expect(result.current.enabled).toBe(false);
    expect(result.current.formulas).toEqual([]);
    expect(result.current.isLoading).toBe(false);
  });

  it('refuses every write, sending nothing', async () => {
    const { result } = renderHook(() => useSharedFormulas(dataSource));

    await expect(result.current.create(details)).rejects.toThrow(/turned off/);
    await expect(result.current.update('f1', details)).rejects.toThrow(/turned off/);
    await expect(result.current.remove('f1')).rejects.toThrow(/turned off/);
    expect(httpClient.post).not.toHaveBeenCalled();
    expect(httpClient.patch).not.toHaveBeenCalled();
    expect(httpClient.delete).not.toHaveBeenCalled();
  });
});
