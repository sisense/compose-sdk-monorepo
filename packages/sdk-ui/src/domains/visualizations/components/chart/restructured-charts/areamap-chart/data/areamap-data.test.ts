import type { AreamapChartDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types.js';
import type { DataTable } from '@/domains/visualizations/core/chart-data-processor/table-processor.js';

import { getAreamapData } from './areamap-data.js';

describe('areamap-data', () => {
  describe('getAreamapData', () => {
    it("should process data with 'geo' category and 'color' measure", () => {
      const dataOptions: AreamapChartDataOptionsInternal = {
        geo: {
          column: {
            name: 'Country',
            type: 'text',
          },
        },

        color: {
          column: {
            name: 'Cost',
            aggregation: 'sum',
            title: 'Total Cost',
          },
        },
      };
      const dataTable: DataTable = {
        columns: [
          {
            name: 'Country',
            type: 'text',
            index: 0,
            direction: 0,
          },
          {
            name: 'Cost',
            type: 'number',
            index: 1,
            direction: 0,
          },
        ],
        rows: [
          [
            {
              rawValue: 'Afghanistan',
              displayValue: 'Afghanistan',
              compareValue: {
                value: 'Afghanistan',
                valueUndefined: false,
                valueIsNaN: false,
                lowercaseValue: 'afghanistan',
              },
            },
            {
              rawValue: 157.04485702514648,
              displayValue: '157.044857025146',
              compareValue: {
                value: 157.04485702514648,
                valueUndefined: false,
                valueIsNaN: false,
              },
            },
          ],
        ],
      };

      expect(getAreamapData(dataOptions, dataTable)).toEqual({
        type: 'areamap',
        geoData: [
          {
            geoName: 'Afghanistan',
            originalValue: 157.04485702514648,
            formattedOriginalValue: '157.04',
            color: '#5a8c95',
          },
        ],
      });
    });
  });
});
