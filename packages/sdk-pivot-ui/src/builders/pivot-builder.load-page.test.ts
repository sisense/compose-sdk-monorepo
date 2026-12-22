import type { DataServiceI } from '@sisense/sdk-pivot-query-client';
import { LoadingCanceledError } from '@sisense/sdk-pivot-query-client';
import { describe, expect, it, vi } from 'vitest';

import {
  EVENT_LOADING_END,
  EVENT_QUERY_END,
  EVENT_QUERY_ERROR,
  EVENT_QUERY_START,
  PivotBuilder,
} from './pivot-builder.js';

const createBuilder = (getSelectedPageData: () => Promise<unknown>) => {
  const dataService = { on: vi.fn(), off: vi.fn(), getSelectedPageData };
  const builder = new PivotBuilder(dataService as unknown as DataServiceI);
  const events: string[] = [];
  const errors: unknown[] = [];
  for (const event of [EVENT_QUERY_START, EVENT_QUERY_END, EVENT_LOADING_END]) {
    builder.on(event, () => events.push(event));
  }
  builder.on(EVENT_QUERY_ERROR, (error: unknown) => {
    events.push(EVENT_QUERY_ERROR);
    errors.push(error);
  });
  return { builder, events, errors };
};

describe('PivotBuilder.loadPageData', () => {
  it('ends the loading and reports the error when the page request fails', async () => {
    const failure = new Error('page request failed');
    const getSelectedPageData = vi.fn().mockRejectedValueOnce(failure);
    const { builder, events, errors } = createBuilder(getSelectedPageData);

    builder.loadPageData(1);
    await vi.waitFor(() => expect(events).toContain(EVENT_QUERY_ERROR));

    expect(events).toEqual([EVENT_QUERY_START, EVENT_LOADING_END, EVENT_QUERY_ERROR]);
    expect(errors).toEqual([failure]);
  });

  it('lets a later page load after a failed one', async () => {
    const getSelectedPageData = vi
      .fn()
      .mockRejectedValueOnce(new Error('page request failed'))
      .mockReturnValueOnce(new Promise(() => {}));
    const { builder, events } = createBuilder(getSelectedPageData);

    builder.loadPageData(1);
    await vi.waitFor(() => expect(events).toContain(EVENT_QUERY_ERROR));
    builder.loadPageData(2);

    expect(getSelectedPageData).toHaveBeenCalledTimes(2);
  });

  it('reports no error for a page request a new load cancelled', async () => {
    const getSelectedPageData = vi
      .fn()
      .mockRejectedValueOnce(new LoadingCanceledError())
      .mockReturnValueOnce(new Promise(() => {}));
    const { builder, events } = createBuilder(getSelectedPageData);

    builder.loadPageData(1);
    await vi.waitFor(() => expect(getSelectedPageData).toHaveBeenCalledTimes(1));
    await new Promise((resolve) => setTimeout(resolve, 0));
    builder.loadPageData(2);

    expect(events).not.toContain(EVENT_QUERY_ERROR);
    expect(getSelectedPageData).toHaveBeenCalledTimes(2);
  });
});
