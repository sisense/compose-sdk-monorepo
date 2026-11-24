import type { ReactElement } from 'react';
import { I18nextProvider } from 'react-i18next';

import type { Attribute, FilterRelations, Measure } from '@sisense/sdk-data';
import {
  createAttribute,
  createMeasure,
  DateLevels,
  filterFactory,
  measureFactory,
} from '@sisense/sdk-data';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { i18nextInstance } from '@/infra/translation/initialize-i18n';

import { QueryDefinition } from './query-definition';
import { QueryPill } from './query-pill';
import type { QueryPillItem } from './types';

function renderWithI18n(ui: ReactElement) {
  return render(<I18nextProvider i18n={i18nextInstance}>{ui}</I18nextProvider>);
}

describe('QueryPill', () => {
  it('renders label and applies category styling', () => {
    const item: QueryPillItem = {
      type: 'pill',
      label: 'Sum of Sales',
      category: 'measure',
      id: 'm1',
    };
    renderWithI18n(<QueryPill item={item} />);
    expect(screen.getByText('Sum of Sales')).toBeInTheDocument();
  });

  it('uses 1px vertical padding when compact', () => {
    const item: QueryPillItem = { type: 'pill', label: '+2 filters', category: 'filter' };
    const { rerender } = renderWithI18n(<QueryPill item={item} />);
    expect(screen.getByText('+2 filters')).toHaveClass('csdk-py-1');
    rerender(
      <I18nextProvider i18n={i18nextInstance}>
        <QueryPill item={item} size="compact" />
      </I18nextProvider>,
    );
    const pill = screen.getByText('+2 filters');
    expect(pill).toHaveClass('csdk-py-px');
    expect(pill).not.toHaveClass('csdk-py-1');
  });

  it('renders dimension pill', () => {
    const item: QueryPillItem = { type: 'pill', label: 'Region', category: 'dimension' };
    renderWithI18n(<QueryPill item={item} />);
    expect(screen.getByText('Region')).toBeInTheDocument();
  });

  it('shows tooltip with Type and Formula for measure with name', async () => {
    const user = userEvent.setup();
    const item: QueryPillItem = {
      type: 'pill',
      label: 'Sum of Sales',
      category: 'measure',
      tooltipData: {
        name: 'Sum of Sales',
        aggregation: 'sum',
        attribute: {
          name: 'Revenue',
          composeCode: 'DM.Geography.Region',
        },
      } as unknown as Measure,
    };
    renderWithI18n(<QueryPill item={item} showTooltip />);
    await user.hover(screen.getByText('Sum of Sales'));
    await waitFor(() => {
      expect(screen.getByRole('tooltip')).toHaveTextContent('Type: Measure');
      expect(screen.getByRole('tooltip')).toHaveTextContent('Formula:');
    });
  });

  it('shows dimension tooltip with column and formula from DM compose path', async () => {
    const user = userEvent.setup();
    const item: QueryPillItem = {
      type: 'pill',
      label: 'Product Category',
      category: 'dimension',
      tooltipData: {
        name: 'Product Category',
        attribute: { name: 'Product Category' },
        composeCode: 'DM.Category.Category',
      } as unknown as Attribute,
    };
    renderWithI18n(<QueryPill item={item} showTooltip />);
    await user.hover(screen.getByText('Product Category'));
    await waitFor(() => {
      expect(screen.getByRole('tooltip')).toHaveTextContent('Type: Dimension');
      expect(screen.getByRole('tooltip')).toHaveTextContent('Column: Category.Category');
      const labels = Array.from(screen.getByRole('tooltip').querySelectorAll('strong'));
      expect(labels.map((label) => label.textContent)).toEqual(['Type:', 'Column:']);
      labels.forEach((label) => expect(label).toHaveStyle({ fontWeight: '600' }));
      expect(screen.getByRole('tooltip')).not.toHaveTextContent('Formula:');
    });
  });

  it('shows filter tooltip with parsed composeCode formula', async () => {
    const user = userEvent.setup();
    const item: QueryPillItem = {
      type: 'pill',
      label: 'Region',
      category: 'filter',
      tooltipData: {
        composeCode: "filterFactory.members(DM.Geography.Region, ['North', 'South'])",
        attribute: { name: 'Region' },
      } as unknown as FilterRelations,
    };
    renderWithI18n(<QueryPill item={item} showTooltip />);
    await user.hover(screen.getByText('Region'));
    await waitFor(() => {
      expect(screen.getByRole('tooltip')).toHaveTextContent('Type: Filter');
      expect(screen.getByRole('tooltip')).toHaveTextContent('Formula:');
      expect(screen.getByRole('tooltip')).not.toHaveTextContent('Formula: -');
    });
  });

  it('renders tooltip for real exclude filter', async () => {
    const user = userEvent.setup();
    const attr = createAttribute({
      name: 'Country',
      type: 'text-attribute',
      expression: '[Country.Country]',
    });
    const filter = filterFactory.exclude(
      filterFactory.members(attr, ['United States', 'United Kingdom']),
    );

    const item: QueryPillItem = {
      type: 'pill',
      label: 'Country',
      category: 'filter',
      tooltipData: filter,
    };
    renderWithI18n(<QueryPill item={item} showTooltip />);
    await user.hover(screen.getByText('Country'));
    await waitFor(() => {
      expect(screen.getByRole('tooltip')).toHaveTextContent('Type: Filter');
    });
  });

  it('does not show tooltip when showTooltip is false', async () => {
    const user = userEvent.setup();
    const item: QueryPillItem = {
      type: 'pill',
      label: 'X',
      category: 'measure',
      tooltipData: { name: 'X' } as unknown as Measure,
    };
    renderWithI18n(<QueryPill item={item} showTooltip={false} />);
    await user.hover(screen.getByText('X'));
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });
  });

  it('truncates the label when maxLength is exceeded', () => {
    const item: QueryPillItem = {
      type: 'pill',
      label: 'abcdefghijklmnopqrstuvwxyz',
      category: 'filter',
    };
    renderWithI18n(<QueryPill item={item} maxLength={10} />);
    expect(screen.getByText('abcdefghij...')).toBeInTheDocument();
    expect(screen.queryByText('abcdefghijklmnopqrstuvwxyz')).not.toBeInTheDocument();
  });

  it('shows the full label when maxLength is 0', () => {
    const item: QueryPillItem = {
      type: 'pill',
      label: 'abcdefghijklmnopqrstuvwxyz',
      category: 'filter',
    };
    renderWithI18n(<QueryPill item={item} maxLength={0} />);
    expect(screen.getByText('abcdefghijklmnopqrstuvwxyz')).toBeInTheDocument();
  });

  it('shows a relations tooltip as filter rows joined by AND/OR', async () => {
    const user = userEvent.setup();
    const item: QueryPillItem = {
      type: 'pill',
      label: 'Dashboard Filters',
      category: 'filter',
      relationsTooltip: {
        operator: 'AND',
        items: [
          { column: 'Age range', value: '0-18' },
          {
            operator: 'OR',
            items: [
              { column: 'Country', value: 'ends with "a"' },
              { column: 'Revenue', value: '< 50' },
            ],
          },
        ],
      },
    };
    renderWithI18n(<QueryPill item={item} showTooltip />);
    await user.hover(screen.getByText('Dashboard Filters'));
    await waitFor(() => {
      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toHaveTextContent(
        'Age range: 0-18AND(Country: ends with "a"ORRevenue: < 50)',
      );
      expect(tooltip).not.toHaveTextContent('logic.');
      expect(tooltip).not.toHaveTextContent('Type:');
    });
  });

  it('shows grouped filter labels in the tooltip', async () => {
    const user = userEvent.setup();
    const item: QueryPillItem = {
      type: 'pill',
      label: 'Dashboard Filters',
      category: 'filter',
      groupedTooltipLines: [
        { column: 'Region', value: 'North' },
        { column: 'Country', value: 'USA' },
      ],
      color: { bg: '#fcf1cc', text: '#131F29' },
    };
    renderWithI18n(<QueryPill item={item} showTooltip />);
    await user.hover(screen.getByText('Dashboard Filters'));
    await waitFor(() => {
      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toHaveTextContent('Region: North');
      expect(tooltip).toHaveTextContent('Country: USA');
      expect(tooltip).not.toHaveTextContent('Type:');
      expect(tooltip.querySelector('strong')?.textContent).toBe('Region');
      expect(tooltip.querySelector('strong')).toHaveStyle({ fontWeight: '600' });
    });
  });
});

describe('QueryDefinition', () => {
  it('returns null when query has no dimensions, measures, or filters', () => {
    const { container } = renderWithI18n(<QueryDefinition query={{}} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders measures and dimensions with connectors', () => {
    const attr = createAttribute({
      name: 'Region',
      type: 'text-attribute',
      expression: '[Geography.Region]',
    });
    const measureAttr = createAttribute({
      name: 'Revenue',
      type: 'numeric',
      expression: '[Commerce.Revenue]',
    });
    const measure = createMeasure({
      name: 'Sum of Sales',
      aggregation: 'sum',
      attribute: measureAttr,
    });
    renderWithI18n(
      <QueryDefinition
        query={{
          measures: [measure],
          dimensions: [attr],
        }}
      />,
    );
    expect(screen.getByText('Sum of sales')).toBeInTheDocument();
    expect(screen.getByText('Region')).toBeInTheDocument();
    expect(screen.getByText('by')).toBeInTheDocument();
  });

  it('renders date-level dimension pill with granularity in column (i18n)', () => {
    const dateAtMonth = createAttribute({
      name: 'Date',
      expression: '[Commerce.Date]',
      granularity: DateLevels.Months,
    });
    const measureAttr = createAttribute({
      name: 'Revenue',
      type: 'numeric',
      expression: '[Commerce.Revenue]',
    });
    const measure = createMeasure({
      name: 'Total Revenue',
      aggregation: 'sum',
      attribute: measureAttr,
    });
    renderWithI18n(
      <QueryDefinition
        query={{
          measures: [measure],
          dimensions: [dateAtMonth],
        }}
      />,
    );
    expect(screen.getByText('Months in Date')).toBeInTheDocument();
  });

  it('shows "Show N more" when more than 4 pills; expands and collapses', async () => {
    const attr = createAttribute({
      name: 'Region',
      type: 'text-attribute',
      expression: '[Geography.Region]',
    });
    const measureAttr = createAttribute({
      name: 'Revenue',
      type: 'numeric',
      expression: '[Commerce.Revenue]',
    });
    const measure = createMeasure({
      name: 'Sum of Sales',
      aggregation: 'sum',
      attribute: measureAttr,
    });
    const dimensions = [
      attr,
      createAttribute({
        name: 'Category',
        type: 'text-attribute',
        expression: '[Category.Category]',
      }),
      createAttribute({
        name: 'Product',
        type: 'text-attribute',
        expression: '[Product.Name]',
      }),
      createAttribute({
        name: 'Year',
        type: 'date',
        expression: '[Date.Year]',
      }),
    ];
    renderWithI18n(
      <QueryDefinition
        query={{
          measures: [measure],
          dimensions,
        }}
      />,
    );
    const user = userEvent.setup();
    expect(screen.getByRole('button', { name: /Show 1 more/i })).toBeInTheDocument();
    expect(screen.queryByText('Year')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Show 1 more/i }));
    expect(screen.getByText('Year')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Show less/i }));
    expect(screen.queryByText('Year')).not.toBeInTheDocument();
  });

  it('shows all pills when maxVisiblePills covers the full set', () => {
    const attr = createAttribute({
      name: 'Region',
      type: 'text-attribute',
      expression: '[Geography.Region]',
    });
    const measure = createMeasure({
      name: 'Sum of Sales',
      aggregation: 'sum',
      attribute: createAttribute({
        name: 'Revenue',
        type: 'numeric',
        expression: '[Commerce.Revenue]',
      }),
    });
    renderWithI18n(
      <QueryDefinition
        query={{
          measures: [measure],
          dimensions: [
            attr,
            createAttribute({
              name: 'Category',
              type: 'text-attribute',
              expression: '[Category.Category]',
            }),
            createAttribute({
              name: 'Product',
              type: 'text-attribute',
              expression: '[Product.Name]',
            }),
            createAttribute({
              name: 'Year',
              type: 'date',
              expression: '[Date.Year]',
            }),
          ],
        }}
        maxVisiblePills={5}
      />,
    );
    expect(screen.getByText('Year')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Show \d+ more/i })).not.toBeInTheDocument();
  });

  it('renders every pill compact with pillSize="compact"', () => {
    const attr = createAttribute({
      name: 'Region',
      type: 'text-attribute',
      expression: '[Geography.Region]',
    });
    const measure = createMeasure({
      name: 'Revenue',
      aggregation: 'sum',
      attribute: createAttribute({
        name: 'Revenue',
        type: 'numeric',
        expression: '[Commerce.Revenue]',
      }),
    });
    renderWithI18n(
      <QueryDefinition query={{ measures: [measure], dimensions: [attr] }} pillSize="compact" />,
    );
    expect(screen.getByText('Region')).toHaveClass('csdk-py-px');
    expect(screen.getByText('Revenue')).toHaveClass('csdk-py-px');
  });

  it('renders filters with "where" connector', () => {
    const attr = createAttribute({
      name: 'Region',
      type: 'text-attribute',
      expression: '[Geography.Region]',
    });
    const filter = filterFactory.members(attr, ['North']);
    renderWithI18n(
      <QueryDefinition
        query={{
          dimensions: [attr],
          filters: [filter],
        }}
      />,
    );
    expect(screen.getByText('where')).toBeInTheDocument();
    expect(screen.getByText('Region: North')).toBeInTheDocument();
  });

  it('truncates pill labels to maxPillLength by default', () => {
    const category = createAttribute({
      name: 'Category',
      type: 'text-attribute',
      expression: '[Category.Category]',
    });
    const filter = filterFactory.members(category, [
      'Calculators',
      'Camera Flashes',
      'Accessories',
    ]);
    const fullLabel = 'Category: Calculators, Camera Flashes, Accessories';
    renderWithI18n(<QueryDefinition query={{ filters: [filter] }} />);
    expect(screen.getByText('Category: Calculators, Ca...')).toBeInTheDocument();
    expect(screen.queryByText(fullLabel)).not.toBeInTheDocument();
  });

  it('shows full pill labels when maxPillLength is 0', () => {
    const category = createAttribute({
      name: 'Category',
      type: 'text-attribute',
      expression: '[Category.Category]',
    });
    const filter = filterFactory.members(category, ['Calculators', 'Camera Flashes']);
    const fullLabel = 'Category: Calculators, Camera Flashes';
    renderWithI18n(<QueryDefinition query={{ filters: [filter] }} maxPillLength={0} />);
    expect(screen.getByText(fullLabel)).toBeInTheDocument();
  });

  it('renders pills from restructured chart props (areamap)', () => {
    const country = createAttribute({
      name: 'Country',
      type: 'text-attribute',
      expression: '[Country.Country]',
    });
    const revenueAttr = createAttribute({
      name: 'Revenue',
      type: 'numeric',
      expression: '[Commerce.Revenue]',
    });
    const revenue = createMeasure({
      name: 'Revenue',
      aggregation: 'sum',
      attribute: revenueAttr,
    });
    renderWithI18n(
      <QueryDefinition
        query={{
          chartType: 'areamap',
          dataOptions: {
            geo: [country],
            color: [revenue],
          },
        }}
      />,
    );
    expect(screen.getByText('Revenue')).toBeInTheDocument();
    expect(screen.getByText('Country')).toBeInTheDocument();
    expect(screen.getByText('by')).toBeInTheDocument();
  });

  it('renders pills from table chart props', () => {
    const months = createAttribute({
      name: 'Months',
      type: 'datelevel',
      expression: '[Commerce.Date (Month)]',
    });
    const revenue = measureFactory.sum(
      createAttribute({
        name: 'Revenue',
        type: 'numeric-attribute',
        expression: '[Commerce.Revenue]',
      }),
      'Revenue',
    );
    renderWithI18n(
      <QueryDefinition
        query={{
          chartType: 'table',
          dataOptions: {
            columns: [{ column: months }, { column: revenue }],
          },
        }}
      />,
    );
    expect(screen.getByText('Revenue')).toBeInTheDocument();
    expect(screen.getByText('Months')).toBeInTheDocument();
  });

  it('renders Trend/Forecast pills for a table column carrying .trend/.forecast', () => {
    const months = createAttribute({
      name: 'Months',
      type: 'datelevel',
      expression: '[Commerce.Date (Month)]',
    });
    const revenue = measureFactory.sum(
      createAttribute({
        name: 'Revenue',
        type: 'numeric-attribute',
        expression: '[Commerce.Revenue]',
      }),
      'Revenue',
    );
    renderWithI18n(
      <QueryDefinition
        query={{
          chartType: 'table',
          dataOptions: {
            columns: [
              { column: months },
              {
                column: revenue,
                trend: { modelType: 'linear' },
                forecast: { forecastHorizon: 3 },
              },
            ],
          },
        }}
      />,
    );
    // The table query itself now includes the synthesized Trend/Forecast measures (matching
    // what actually renders/exports), so the pill summary reflects them too. Their internal
    // `$trend_` / `$forecast_` names are shown as readable labels.
    expect(screen.getByText('Revenue')).toBeInTheDocument();
    expect(screen.getByText('Revenue trend')).toBeInTheDocument();
    expect(screen.getByText('Revenue forecast')).toBeInTheDocument();
  });

  it('appends a custom grouped filter pill after query chips', async () => {
    const user = userEvent.setup();
    const region = createAttribute({
      name: 'Region',
      type: 'text-attribute',
      expression: '[Geography.Region]',
    });
    const country = createAttribute({
      name: 'Country',
      type: 'text-attribute',
      expression: '[Country.Country]',
    });
    renderWithI18n(
      <QueryDefinition
        query={{
          dimensions: [region],
          filters: [filterFactory.members(region, ['North'])],
        }}
        customPills={[
          {
            category: 'filter',
            value: [
              filterFactory.members(country, ['USA']),
              filterFactory.members(country, ['UK']),
            ],
            label: 'Dashboard Filters',
            color: { bg: '#fcf1cc', text: '#131F29' },
          },
        ]}
        maxPillLength={0}
      />,
    );
    expect(screen.getByText('Region: North')).toBeInTheDocument();
    expect(screen.getByText('Dashboard Filters')).toBeInTheDocument();
    await user.hover(screen.getByText('Dashboard Filters'));
    await waitFor(() => {
      expect(screen.getByRole('tooltip')).toHaveTextContent('Country: USA');
      expect(screen.getByRole('tooltip')).toHaveTextContent('Country: UK');
    });
  });

  it('keeps a pinned custom pill visible when collapsing', () => {
    const attr = createAttribute({
      name: 'Region',
      type: 'text-attribute',
      expression: '[Geography.Region]',
    });
    const dimensions = [
      attr,
      createAttribute({
        name: 'Category',
        type: 'text-attribute',
        expression: '[Category.Category]',
      }),
      createAttribute({
        name: 'Product',
        type: 'text-attribute',
        expression: '[Product.Name]',
      }),
      createAttribute({
        name: 'Year',
        type: 'date',
        expression: '[Date.Year]',
      }),
    ];
    renderWithI18n(
      <QueryDefinition
        query={{ dimensions }}
        customPills={[
          {
            category: 'filter',
            value: [filterFactory.members(attr, ['North'])],
            label: 'Dashboard Filters',
          },
        ]}
      />,
    );
    expect(screen.getByText('Dashboard Filters')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Show 1 more/i })).toBeInTheDocument();
    expect(screen.queryByText('Year')).not.toBeInTheDocument();
  });
});
