import { createAttribute, createMeasure, filterFactory } from '@sisense/sdk-data';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { QueryDefinition } from '../query-definition';

const meta: Meta<typeof QueryDefinition> = {
  title: 'Visualizations/QueryDefinition',
  component: QueryDefinition,
  argTypes: {
    showTooltip: {
      control: 'boolean',
      description: 'Hover pills to see source JSON (works in Storybook without MUI theme).',
    },
    maxPillLength: {
      control: { type: 'number', min: 0 },
      description:
        'Maximum characters shown in each pill label before truncation (default 25). Pass 0 to show the full label.',
    },
    maxVisiblePills: {
      control: { type: 'number', min: 1 },
      description: 'Maximum pills shown before “Show N more” (default 4).',
    },
  },
  args: {
    showTooltip: true,
    maxPillLength: 25,
    maxVisiblePills: 4,
  },
  parameters: {
    docs: {
      description: {
        component:
          'Read-only query definition as colored pills (measures → dimensions → filters). ' +
          'Figma-aligned colors; up to `maxVisiblePills` (default 4) then “Show N more” / “Show less”. Hover pills for JSON tooltip. ' +
          'Filter pills use readable labels (e.g. `Region: North`, `Category: A, B`). ' +
          'Long labels truncate from the value side at `maxPillLength` (default 25) with an ellipsis; set `maxPillLength={0}` to disable. ' +
          'Tooltips use the viewport by default; pass `tooltipBoundaryElement` (e.g. chart card) to clamp inside a host.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof QueryDefinition>;

const regionAttr = createAttribute({
  name: 'Region',
  type: 'text-attribute',
  expression: '[Geography.Region]',
});
const categoryAttr = createAttribute({
  name: 'Product Category',
  type: 'text-attribute',
  expression: '[Category.Category]',
});
const revenueAttr = createAttribute({
  name: 'Revenue',
  type: 'numeric',
  expression: '[Commerce.Revenue]',
});
const quantityAttr = createAttribute({
  name: 'Quantity',
  type: 'numeric',
  expression: '[Commerce.Quantity]',
});
const sumOfSales = createMeasure({
  name: 'Sum of Sales',
  aggregation: 'sum',
  attribute: revenueAttr,
});
const avgPrice = createMeasure({
  name: 'Avg Price',
  aggregation: 'avg',
  attribute: revenueAttr,
});

export const MeasuresAndDimensions: Story = {
  args: {
    query: {
      measures: [sumOfSales],
      dimensions: [regionAttr],
    },
  },
};

/** Nested AND / OR tree: leaf filter pills, plus a final pill whose tooltip is the full FilterRelations object. */
export const WithFilters: Story = {
  args: {
    query: {
      measures: [sumOfSales],
      dimensions: [regionAttr, categoryAttr],
      filters: filterFactory.logic.and(
        filterFactory.members(regionAttr, ['North', 'South']),
        filterFactory.logic.or(
          filterFactory.members(categoryAttr, ['Electronics']),
          filterFactory.logic.and(
            filterFactory.greaterThan(quantityAttr, 10),
            filterFactory.greaterThan(revenueAttr, 1000),
          ),
        ),
      ),
    },
  },
};

export const ManyPillsShowsMore: Story = {
  args: {
    query: {
      measures: [sumOfSales, avgPrice],
      dimensions: [regionAttr, categoryAttr],
      filters: [
        filterFactory.members(regionAttr, ['North']),
        filterFactory.members(categoryAttr, ['Electronics']),
      ],
    },
  },
  parameters: {
    docs: {
      description: {
        story:
          'More than `maxVisiblePills` pills: use “Show N more” to expand; “Show less” to collapse. Hover any pill for source JSON.',
      },
    },
  },
};

/** One fixed-height row: the pills that fit, then a "+N" count whose tooltip lists the rest. */
export const CollapsedToOneRow: Story = {
  args: {
    overflow: 'collapse',
    query: {
      measures: [sumOfSales, avgPrice],
      dimensions: [regionAttr, categoryAttr],
      filters: [
        filterFactory.members(regionAttr, ['North']),
        filterFactory.members(categoryAttr, ['Electronics']),
      ],
    },
  },
  decorators: [
    (Story) => (
      <div style={{ width: 320 }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story:
          'With `overflow="collapse"` the row never wraps: pills that do not fit become a "+N" count. Hover or focus it to list them.',
      },
    },
  },
};

export const MeasuresOnly: Story = {
  args: {
    query: {
      measures: [sumOfSales],
    },
  },
};

export const DimensionsOnly: Story = {
  args: {
    query: {
      dimensions: [regionAttr, categoryAttr],
    },
  },
};

export const AllCategories: Story = {
  args: {
    query: {
      measures: [sumOfSales, avgPrice],
      dimensions: [regionAttr],
      filters: [filterFactory.members(regionAttr, ['North'])],
    },
  },
  parameters: {
    docs: {
      description: {
        story:
          'Measure (green), Dimension (purple), Filter (blue) per Figma tokens; connectors "by" and "where".',
      },
    },
  },
};

/** Long filter labels truncate at `maxPillLength` (default 25). Hover for the full label via tooltip or native title. */
export const TruncatedFilterLabels: Story = {
  args: {
    maxPillLength: 25,
    query: {
      filters: [
        filterFactory.members(categoryAttr, ['Calculators', 'Camera Flashes', 'Accessories']),
        filterFactory.members(regionAttr, ['North']),
      ],
    },
  },
  parameters: {
    docs: {
      description: {
        story:
          'Multi-value filters produce long readable labels (`Category: A, B, C`). ' +
          'With the default `maxPillLength={25}`, pills keep the field name and cut the value plus `...`.',
      },
    },
  },
};

export const NoLabelTruncation: Story = {
  args: {
    maxPillLength: 0,
    query: {
      filters: [
        filterFactory.members(categoryAttr, ['Calculators', 'Camera Flashes', 'Accessories']),
      ],
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Pass `maxPillLength={0}` to render the full pill label without truncation.',
      },
    },
  },
};

export const CustomGroupedFilterPill: Story = {
  args: {
    maxPillLength: 0,
    query: {
      measures: [sumOfSales],
      dimensions: [regionAttr],
      filters: [filterFactory.members(regionAttr, ['North'])],
    },
    customPills: [
      {
        category: 'filter',
        value: [
          filterFactory.members(categoryAttr, ['Electronics']),
          filterFactory.members(regionAttr, ['South']),
        ],
        label: 'Dashboard Filters',
        color: { bg: '#fcf1cc', text: '#131F29' },
      },
    ],
  },
  parameters: {
    docs: {
      description: {
        story:
          '`customPills` append host-owned chips. A `Filter[]` value is one pill; hover lists each filter label.',
      },
    },
  },
};

export const CompactPills: Story = {
  args: {
    query: { filters: [] },
    pillSize: 'compact',
    customPills: [
      {
        category: 'filter',
        value: [
          filterFactory.members(categoryAttr, ['Electronics']),
          filterFactory.members(regionAttr, ['South']),
        ],
        label: '+2 filters',
      },
    ],
  },
  parameters: {
    docs: {
      description: {
        story:
          '`pillSize="compact"` fits every pill to a single line of body text, for example a "+N filters" pill inline with a sentence.',
      },
    },
  },
};

const genderAttr = createAttribute({
  name: 'Gender',
  type: 'text-attribute',
  expression: '[Commerce.Gender]',
});

export const PivotTableInput: Story = {
  args: {
    query: {
      dataSource: 'Sample ECommerce',
      dataOptions: {
        rows: [{ column: categoryAttr, includeSubTotals: true }, regionAttr],
        columns: [{ column: genderAttr }],
        values: [{ column: sumOfSales, dataBars: true }, avgPrice],
        grandTotals: { rows: true, columns: true },
      },
      filters: [filterFactory.members(genderAttr, ['Female', 'Male'])],
    },
    maxVisiblePills: 10,
  },
  parameters: {
    docs: {
      description: {
        story:
          '`query` also takes pivot table props, of `PivotTable` (`dataSet`) or of a pivot table widget (`dataSource`): ' +
          'the values are the measures, the fields on rows and then on columns are the dimensions.',
      },
    },
  },
};
