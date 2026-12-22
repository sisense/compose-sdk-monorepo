import type { JaqlPanel, JaqlRequest } from '@sisense/sdk-pivot-query-client';
import {
  EVENT_QUERY_END,
  EVENT_QUERY_ERROR,
  EVENT_QUERY_START,
  PivotBuilder,
} from '@sisense/sdk-pivot-ui';
import { renderHook, waitFor } from '@testing-library/react';

import { usePivotDataLoading } from './use-pivot-data-loading';

type Listener = Parameters<PivotBuilder['on']>[1];

// Mock the PivotBuilder
class MockPivotBuilder extends PivotBuilder {
  listeners: Record<string, Listener[]> = {};

  on(event: string, callback: Listener) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  off(event: string, callback: Listener) {
    this.listeners[event] = this.listeners[event].filter((cb) => cb !== callback);
  }

  trigger(event: string, data?: unknown) {
    if (this.listeners[event]) {
      this.listeners[event].forEach((callback) => callback(data));
    }
  }

  updateJaql() {
    // Mock updateJaql method
  }
}

const pivotJaqlMock: JaqlRequest = { metadata: [] };

describe('usePivotDataLoading', () => {
  let mockPivotBuilder: MockPivotBuilder;

  beforeEach(() => {
    mockPivotBuilder = new MockPivotBuilder();
  });

  it('should initialize with isLoading = false and isNoResults = false', () => {
    const { result } = renderHook(() =>
      usePivotDataLoading({
        jaql: undefined,
        pivotBuilder: mockPivotBuilder,
        isForceReload: false,
      }),
    );

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isNoResults).toBe(false);
  });

  it('should return isLoading === true and isNoResults === false on EVENT_QUERY_START', async () => {
    const { result } = renderHook(() =>
      usePivotDataLoading({
        jaql: pivotJaqlMock,
        pivotBuilder: mockPivotBuilder,
        isForceReload: false,
      }),
    );

    // Trigger the EVENT_QUERY_START event
    mockPivotBuilder.trigger(EVENT_QUERY_START);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(true);
      expect(result.current.isNoResults).toBe(false);
    });
  });

  it('should set isLoading to false and isNoResults based on results availability in EVENT_QUERY_END', async () => {
    const { result } = renderHook(() =>
      usePivotDataLoading({
        jaql: undefined,
        pivotBuilder: mockPivotBuilder,
        isForceReload: false,
      }),
    );

    // Trigger the EVENT_QUERY_START event
    mockPivotBuilder.trigger(EVENT_QUERY_START);

    // Trigger the EVENT_QUERY_END event with no results
    mockPivotBuilder.trigger(EVENT_QUERY_END, { cellsMetadata: undefined });
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isNoResults).toBe(true);
    });

    // Trigger the EVENT_QUERY_END event with results
    mockPivotBuilder.trigger(EVENT_QUERY_END, { cellsMetadata: {} });
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isNoResults).toBe(false);
    });
  });

  it('should mark the queries after the first finished one as reloads', async () => {
    const { result } = renderHook(() =>
      usePivotDataLoading({
        jaql: undefined,
        pivotBuilder: mockPivotBuilder,
        isForceReload: false,
      }),
    );

    mockPivotBuilder.trigger(EVENT_QUERY_START);
    await waitFor(() => {
      expect(result.current.isLoading).toBe(true);
      expect(result.current.hasLoaded).toBe(false);
    });

    mockPivotBuilder.trigger(EVENT_QUERY_END, { cellsMetadata: {} });
    mockPivotBuilder.trigger(EVENT_QUERY_START);
    await waitFor(() => {
      expect(result.current.isLoading).toBe(true);
      expect(result.current.hasLoaded).toBe(true);
    });
  });

  it('should treat a query after an empty result as a first load', async () => {
    const { result } = renderHook(() =>
      usePivotDataLoading({
        jaql: undefined,
        pivotBuilder: mockPivotBuilder,
        isForceReload: false,
      }),
    );

    mockPivotBuilder.trigger(EVENT_QUERY_START);
    mockPivotBuilder.trigger(EVENT_QUERY_END, { cellsMetadata: undefined });
    mockPivotBuilder.trigger(EVENT_QUERY_START);
    await waitFor(() => {
      expect(result.current.isLoading).toBe(true);
      expect(result.current.hasLoaded).toBe(false);
    });
  });

  it('should catch the query start that updateJaql emits on the first render', async () => {
    mockPivotBuilder.updateJaql = () => mockPivotBuilder.trigger(EVENT_QUERY_START);

    const { result } = renderHook(() =>
      usePivotDataLoading({
        jaql: pivotJaqlMock,
        pivotBuilder: mockPivotBuilder,
        isForceReload: false,
      }),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(true);
    });
  });

  it('should clear loading and expose an Error on EVENT_QUERY_ERROR', async () => {
    const { result } = renderHook(() =>
      usePivotDataLoading({
        jaql: pivotJaqlMock,
        pivotBuilder: mockPivotBuilder,
        isForceReload: false,
      }),
    );

    mockPivotBuilder.trigger(EVENT_QUERY_START);
    await waitFor(() => {
      expect(result.current.isLoading).toBe(true);
    });

    // Trigger the error event with a server-streamed error payload
    mockPivotBuilder.trigger(EVENT_QUERY_ERROR, {
      type: 'query',
      subType: 'formulaNotSupported',
      details: 'Filter on calculated dimension is not supported.',
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isNoResults).toBe(false);
      expect(result.current.error).toBeInstanceOf(Error);
      expect(result.current.error?.message).toBe(
        'Filter on calculated dimension is not supported.',
      );
    });
  });

  it('should keep an error of the HTTP transport as it is, with its fields', async () => {
    const forbidden = Object.assign(new Error('Access denied (403).'), {
      httpStatus: 403,
      serverMessage: 'endpoint not permitted',
    });
    const { result } = renderHook(() =>
      usePivotDataLoading({
        jaql: pivotJaqlMock,
        pivotBuilder: mockPivotBuilder,
        isForceReload: false,
      }),
    );

    mockPivotBuilder.trigger(EVENT_QUERY_ERROR, forbidden);

    await waitFor(() => expect(result.current.error).toBe(forbidden));
  });

  it('should explain an HTTP 404 of the pivot query endpoint, keeping its fields', async () => {
    const notFound = Object.assign(new Error('Request failed with status 404.'), {
      httpStatus: 404,
      serverMessage: 'api not found',
    });
    const { result } = renderHook(() =>
      usePivotDataLoading({
        jaql: pivotJaqlMock,
        pivotBuilder: mockPivotBuilder,
        isForceReload: false,
      }),
    );

    mockPivotBuilder.trigger(EVENT_QUERY_ERROR, notFound);

    await waitFor(() => {
      expect(result.current.error?.message).toBe(
        'This Sisense version cannot load pivot table data over HTTP',
      );
      expect(result.current.error).toMatchObject({
        httpStatus: 404,
        serverMessage: 'api not found',
        cause: notFound,
      });
    });
  });

  it('should reset the error when a new query starts', async () => {
    const { result } = renderHook(() =>
      usePivotDataLoading({
        jaql: pivotJaqlMock,
        pivotBuilder: mockPivotBuilder,
        isForceReload: false,
      }),
    );

    mockPivotBuilder.trigger(EVENT_QUERY_ERROR, { details: 'boom' });
    await waitFor(() => {
      expect(result.current.error).toBeInstanceOf(Error);
    });

    mockPivotBuilder.trigger(EVENT_QUERY_START);
    await waitFor(() => {
      expect(result.current.isLoading).toBe(true);
      expect(result.current.error).toBeUndefined();
    });
  });

  it('should call jaql update in pivotBuilder when jaql changes or isForceReload is true', () => {
    const mockJaql: JaqlRequest = {
      metadata: ['some initial jaql metadata' as unknown as JaqlPanel],
    };

    const { rerender } = renderHook(
      (props) =>
        usePivotDataLoading({
          jaql: props.jaql,
          pivotBuilder: mockPivotBuilder,
          isForceReload: props.isForceReload,
        }),
      {
        initialProps: { jaql: mockJaql, isForceReload: false },
      },
    );

    const spy = vi.spyOn(mockPivotBuilder, 'updateJaql');

    const newJaql = {
      ...mockJaql,
      metadata: [...mockJaql.metadata, 'new jaql metadata' as unknown as JaqlPanel],
    };
    // Rerender with a new JAQL object
    rerender({ jaql: newJaql, isForceReload: false });
    expect(spy).toHaveBeenCalledWith(newJaql);
    expect(spy).toHaveBeenCalledTimes(1);

    // Rerender with the same JAQL object
    rerender({ jaql: newJaql, isForceReload: false });
    expect(spy).toHaveBeenCalledTimes(1);

    // Rerender with force reload set to true
    rerender({ jaql: newJaql, isForceReload: true });
    expect(spy).toHaveBeenCalledTimes(2);

    spy.mockRestore();
  });
});
