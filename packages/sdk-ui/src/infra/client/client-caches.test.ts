import { describe, expect, it, vi } from 'vitest';

import {
  clearExecuteQueryCache,
  clearRowCountQueryCache,
} from '@/domains/query-execution/core/execute-query';
import { queryClient } from '@/infra/contexts/sisense-context/sisense-query-client-provider';

import { clearClientCaches, registerClientCache } from './client-caches';

vi.mock('@/domains/query-execution/core/execute-query', () => ({
  clearExecuteQueryCache: vi.fn(),
  clearRowCountQueryCache: vi.fn(),
}));

describe('clearClientCaches', () => {
  it('clears every cache even when an earlier one fails, then throws the first error', () => {
    const failure = new Error('The cache cannot be cleared');
    vi.mocked(clearExecuteQueryCache).mockImplementationOnce(() => {
      throw failure;
    });
    const clearQueryClient = vi.spyOn(queryClient, 'clear');
    const clearModuleCache = vi.fn();
    const unregister = registerClientCache(clearModuleCache);

    try {
      expect(() => clearClientCaches()).toThrow(failure);
      expect(clearRowCountQueryCache).toHaveBeenCalled();
      expect(clearQueryClient).toHaveBeenCalled();
      expect(clearModuleCache).toHaveBeenCalled();
    } finally {
      unregister();
      clearQueryClient.mockRestore();
    }
  });
});
