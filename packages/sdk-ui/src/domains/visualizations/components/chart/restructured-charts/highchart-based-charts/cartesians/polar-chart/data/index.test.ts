import { loadDataBySingleQuery } from '../../../../helpers/data-loading.js';
import { getCartesianChartData } from '../../helpers/data.js';
import { dataTranslators } from './index.js';

// Mock the helper functions
vi.mock('../../../../helpers/data-loading', () => ({
  loadDataBySingleQuery: vi.fn(),
}));

vi.mock('../../helpers/data', () => ({
  getCartesianChartData: vi.fn(),
}));

describe('polar-chart data', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('dataTranslators', () => {
    it('should export the correct data translator functions', () => {
      expect(dataTranslators).toEqual({
        loadData: loadDataBySingleQuery,
        getChartData: getCartesianChartData,
      });
    });

    it('should use cartesian data translators for polar charts', () => {
      // Verify that polar charts reuse cartesian chart data logic
      expect(dataTranslators.loadData).toBe(loadDataBySingleQuery);
      expect(dataTranslators.getChartData).toBe(getCartesianChartData);
    });

    it('should delegate loadData calls to loadDataBySingleQuery', () => {
      // Shaped unlike the real options on purpose: only the delegation is checked.
      const mockQueryParams = {
        dataSource: 'mock-datasource',
        attributes: [],
        measures: [],
        filters: [],
      } as unknown as Parameters<typeof dataTranslators.loadData>[0];

      dataTranslators.loadData(mockQueryParams);
      expect(loadDataBySingleQuery).toHaveBeenCalledWith(mockQueryParams);
    });

    it('should delegate getChartData calls to getCartesianChartData', () => {
      // Passed in an order unlike the real signature on purpose: only the delegation is checked.
      const mockQueryResult = { data: [], columns: [] } as unknown as Parameters<
        typeof dataTranslators.getChartData
      >[0];
      const mockDataOptions = { x: [], y: [], breakBy: [] } as unknown as Parameters<
        typeof dataTranslators.getChartData
      >[1];

      dataTranslators.getChartData(mockQueryResult, mockDataOptions);
      expect(getCartesianChartData).toHaveBeenCalledWith(mockQueryResult, mockDataOptions);
    });
  });
});
