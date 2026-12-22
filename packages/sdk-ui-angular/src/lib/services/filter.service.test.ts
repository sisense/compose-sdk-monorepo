/** @vitest-environment jsdom */
import { DimensionalAttribute, filterFactory } from '@sisense/sdk-data';
import { HookAdapter } from '@sisense/sdk-ui-preact/internal';
import { of } from 'rxjs';
import type { Mock } from 'vitest';

import type { GetFilterMembersParams } from './filter.service';
import { FilterService } from './filter.service';
import type { SisenseContextService } from './sisense-context.service';

vi.mock('../decorators/trackable.decorator', () => ({
  TrackableService: (_target: unknown, _key: string, descriptor: PropertyDescriptor) => descriptor,
}));

vi.mock('@sisense/sdk-ui-preact', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@sisense/sdk-ui-preact')>();
  return {
    ...actual,
    useGetFilterMembers: vi.fn(),
  };
});

vi.mock('@sisense/sdk-ui-preact/internal', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@sisense/sdk-ui-preact/internal')>();
  return {
    ...actual,
    HookAdapter: vi.fn().mockImplementation(function () {
      return {
        subscribe: vi.fn(),
        run: vi.fn(),
        destroy: vi.fn(),
      };
    }),
  };
});

const MockHookAdapter = vi.mocked(HookAdapter);

/**
 * Types a stub of the `HookAdapter` instance the service constructs. The stub covers only the
 * public methods; the class's private state cannot be built from a literal, hence the double cast.
 */
const asHookAdapter = (double: { subscribe: Mock; run: Mock; destroy: Mock }) =>
  double as unknown as InstanceType<typeof HookAdapter>;

// Mock attribute for testing
const mockAttribute = new DimensionalAttribute('Country', '[Country.Country]', 'text-attribute');

describe('FilterService', () => {
  let filterService: FilterService;
  let sisenseContextServiceMock: Partial<SisenseContextService>;

  beforeEach(() => {
    vi.clearAllMocks();

    sisenseContextServiceMock = {
      getApp: vi.fn().mockResolvedValue({}),
      getApp$: vi.fn().mockReturnValue(of({ app: {} })),
      getConfig: vi.fn().mockReturnValue({
        showRuntimeErrors: false,
        appConfig: {
          trackingConfig: {
            enabled: true,
          },
        },
      }),
    };

    filterService = new FilterService(sisenseContextServiceMock as SisenseContextService);
  });

  it('should be created', () => {
    expect(filterService).toBeTruthy();
  });

  describe('getFilterMembers', () => {
    it('should retrieve filter members successfully', async () => {
      const mockData = {
        selectedMembers: [
          { key: 'USA', title: 'United States', inactive: false },
          { key: 'CAN', title: 'Canada', inactive: false },
        ],
        allMembers: [
          { key: 'USA', title: 'United States' },
          { key: 'CAN', title: 'Canada' },
          { key: 'MEX', title: 'Mexico' },
        ],
        excludeMembers: false,
        enableMultiSelection: true,
        hasBackgroundFilter: false,
      };

      const mockResult = {
        isSuccess: true,
        isLoading: false,
        isError: false,
        error: undefined,
        data: mockData,
        loadMore: vi.fn(),
      };

      // Mock HookAdapter behavior
      MockHookAdapter.mockImplementation(function () {
        return asHookAdapter({
          subscribe: vi.fn((callback) => {
            // Simulate immediate callback with result
            setTimeout(() => callback(mockResult), 0);
            return { unsubscribe: vi.fn() };
          }),
          run: vi.fn(),
          destroy: vi.fn(),
        });
      });

      const params: GetFilterMembersParams = {
        filter: filterFactory.members(mockAttribute, ['USA', 'CAN']),
      };

      const result = await filterService.getFilterMembers(params);

      expect(result.selectedMembers).toHaveLength(2);
      expect(result.allMembers).toHaveLength(3);
      expect(result.excludeMembers).toBe(false);
      expect(result.enableMultiSelection).toBe(true);
    });

    it('should handle errors correctly', async () => {
      const mockError = new Error('Query failed');
      const mockResult = {
        isSuccess: false,
        isLoading: false,
        isError: true,
        error: mockError,
        data: undefined,
        loadMore: vi.fn(),
      };

      // Mock HookAdapter behavior for error case
      MockHookAdapter.mockImplementation(function () {
        return asHookAdapter({
          subscribe: vi.fn((callback) => {
            // Simulate immediate callback with error
            setTimeout(() => callback(mockResult), 0);
            return { unsubscribe: vi.fn() };
          }),
          run: vi.fn(),
          destroy: vi.fn(),
        });
      });

      const params: GetFilterMembersParams = {
        filter: filterFactory.members(mockAttribute, ['USA', 'CAN']),
      };

      await expect(filterService.getFilterMembers(params)).rejects.toThrow('Query failed');
    });

    it('should pass correct parameters to the hook', async () => {
      const mockData = {
        selectedMembers: [],
        allMembers: [],
        excludeMembers: false,
        enableMultiSelection: true,
        hasBackgroundFilter: false,
      };

      const mockResult = {
        isSuccess: true,
        isLoading: false,
        isError: false,
        error: undefined,
        data: mockData,
        loadMore: vi.fn(),
      };

      let capturedParams: unknown;
      MockHookAdapter.mockImplementation(function () {
        return asHookAdapter({
          subscribe: vi.fn((callback) => {
            setTimeout(() => callback(mockResult), 0);
            return { unsubscribe: vi.fn() };
          }),
          run: vi.fn((params) => {
            capturedParams = params;
          }),
          destroy: vi.fn(),
        });
      });

      const params: GetFilterMembersParams = {
        filter: filterFactory.members(mockAttribute, ['USA']),
        count: 100,
        parentFilters: [],
      };

      await filterService.getFilterMembers(params);

      expect(capturedParams).toMatchObject({
        filter: params.filter,
        count: 100,
        parentFilters: [],
      });
    });
  });
});
