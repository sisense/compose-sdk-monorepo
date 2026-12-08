import type { DashboardInput } from '@/modules/analytics-composer/index-node.js';

import {
  SAMPLE_ECOMMERCE_DATA_SOURCE,
  SAMPLE_ECOMMERCE_TABLES,
  SAMPLE_RETAIL_DATA_SOURCE,
  SAMPLE_RETAIL_TABLES,
} from './data-schemas.js';
import {
  SAMPLE_ECOMMERCE_DASHBOARD_FILTER_WIDGETS,
  SAMPLE_ECOMMERCE_DASHBOARD_MULTI_CHART,
  SAMPLE_ECOMMERCE_DASHBOARD_MULTI_DIMENSION_FILTER_WIDGET,
  SAMPLE_ECOMMERCE_DASHBOARD_OVERVIEW,
  SAMPLE_ECOMMERCE_DASHBOARD_SAVED_FEATURES,
  SAMPLE_MULTI_SOURCE_DASHBOARD,
} from './example-dashboards.js';

export const DATA_SOURCE_DASHBOARD_REGISTRY: Record<string, Record<string, DashboardInput>> = {
  'Sample ECommerce': {
    'ECommerce Overview': {
      data: SAMPLE_ECOMMERCE_DASHBOARD_OVERVIEW,
      context: [
        {
          dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE,
          tables: SAMPLE_ECOMMERCE_TABLES,
        },
      ],
    },
    'Multi-Chart Dashboard': {
      data: SAMPLE_ECOMMERCE_DASHBOARD_MULTI_CHART,
      context: [
        {
          dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE,
          tables: SAMPLE_ECOMMERCE_TABLES,
        },
      ],
    },
    'Filter Widgets': {
      data: SAMPLE_ECOMMERCE_DASHBOARD_FILTER_WIDGETS,
      context: [
        {
          dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE,
          tables: SAMPLE_ECOMMERCE_TABLES,
        },
      ],
    },
    'Multi-Dimension Filter Widget': {
      data: SAMPLE_ECOMMERCE_DASHBOARD_MULTI_DIMENSION_FILTER_WIDGET,
      context: [
        {
          dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE,
          tables: SAMPLE_ECOMMERCE_TABLES,
        },
      ],
    },
    'Saved Dashboard Features': {
      data: SAMPLE_ECOMMERCE_DASHBOARD_SAVED_FEATURES,
      context: [
        {
          dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE,
          tables: SAMPLE_ECOMMERCE_TABLES,
        },
      ],
    },
    'Multi-Source Dashboard (ECommerce + Retail)': {
      data: SAMPLE_MULTI_SOURCE_DASHBOARD,
      context: [
        {
          dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE,
          tables: SAMPLE_ECOMMERCE_TABLES,
        },
        {
          dataSource: SAMPLE_RETAIL_DATA_SOURCE,
          tables: SAMPLE_RETAIL_TABLES,
        },
      ],
    },
  },
};
