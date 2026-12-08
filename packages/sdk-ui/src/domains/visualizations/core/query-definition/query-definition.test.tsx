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

import type { PivotTableWidgetProps } from '@/domains/widgets/components/pivot-table-widget/types';
import { i18nextInstance } from '@/infra/translation/initialize-i18n';
import type { PivotTableProps } from '@/props';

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

  describe('pivot table props', () => {
    const category = createAttribute({
      name: 'Category',
      type: 'text-attribute',
      expression: '[Category.Category]',
    });
    const brand = createAttribute({
      name: 'Brand',
      type: 'text-attribute',
      expression: '[Brand.Brand]',
    });
    const gender = createAttribute({
      name: 'Gender',
      type: 'text-attribute',
      expression: '[Commerce.Gender]',
    });
    const revenue = measureFactory.sum(
      createAttribute({
        name: 'Revenue',
        type: 'numeric-attribute',
        expression: '[Commerce.Revenue]',
      }),
      'Total Revenue',
    );
    const quantity = measureFactory.sum(
      createAttribute({
        name: 'Quantity',
        type: 'numeric-attribute',
        expression: '[Commerce.Quantity]',
      }),
      'Total Quantity',
    );
    const dataOptions: PivotTableProps['dataOptions'] = {
      // A styled column and a bare one: both are valid pivot fields.
      rows: [{ column: category, includeSubTotals: true }, brand],
      columns: [{ column: gender }],
      values: [{ column: revenue, dataBars: true }, quantity],
      grandTotals: { rows: true, columns: true },
    };
    const filters = [filterFactory.members(gender, ['Female'])];

    // The whole row as text: 2 values, "by", 2 row fields, 1 column field, "where", 1 filter.
    const PILLS_IN_ORDER = 'Total revenueTotal quantitybyCategoryBrandGenderwhereGender: Female';

    it('renders the values, then the row and column fields, then the filters', () => {
      const pivotTableProps: PivotTableProps = {
        dataSet: 'Sample ECommerce',
        dataOptions,
        filters,
        styleOptions: { rowsPerPage: 25 },
      };
      const { container } = renderWithI18n(
        <QueryDefinition query={pivotTableProps} maxPillLength={0} maxVisiblePills={10} />,
      );
      expect(container.textContent).toBe(PILLS_IN_ORDER);
      expect(screen.getByText('by')).toBeInTheDocument();
      expect(screen.getByText('where')).toBeInTheDocument();
    });

    it('renders the same pills from pivot table widget props (dataSource, not dataSet)', () => {
      const fromComponentProps = renderWithI18n(
        <QueryDefinition
          query={{ dataSet: 'Sample ECommerce', dataOptions, filters }}
          maxPillLength={0}
          maxVisiblePills={10}
        />,
      );
      const expectedText = fromComponentProps.container.textContent;
      fromComponentProps.unmount();

      // The shape a host keeps for a pivot table widget.
      const pivotTableWidgetProps: PivotTableWidgetProps & { id: string; widgetType: 'pivot' } = {
        id: 'widget-1',
        widgetType: 'pivot',
        title: 'Revenue by category and gender',
        dataSource: 'Sample ECommerce',
        dataOptions,
        filters,
        styleOptions: { rowsPerPage: 25 },
      };
      const { container } = renderWithI18n(
        <QueryDefinition query={pivotTableWidgetProps} maxPillLength={0} maxVisiblePills={10} />,
      );
      expect(expectedText).toBe(PILLS_IN_ORDER);
      expect(container.textContent).toBe(PILLS_IN_ORDER);
    });

    it('renders a pivot table with row fields only, with no connector', () => {
      renderWithI18n(<QueryDefinition query={{ dataOptions: { rows: [category] } }} />);
      expect(screen.getByText('Category')).toBeInTheDocument();
      expect(screen.queryByText('by')).not.toBeInTheDocument();
      expect(screen.queryByText('where')).not.toBeInTheDocument();
    });

    it('renders filter relations of a pivot table', () => {
      const relations = filterFactory.logic.or(
        filterFactory.members(gender, ['Female']),
        filterFactory.members(category, ['Bikes']),
      );
      const { container } = renderWithI18n(
        <QueryDefinition
          query={{ dataOptions: { rows: [category], values: [revenue] }, filters: relations }}
          maxPillLength={0}
          maxVisiblePills={10}
        />,
      );
      expect(container.textContent).toBe(
        'Total revenuebyCategorywhere(Gender: FemaleORCategory: Bikes)',
      );
    });

    it('reads an input whose dataOptions is undefined as query params, without throwing', () => {
      // What `{ dataSource, dataOptions: widget?.dataOptions }` gives while the widget is not there yet.
      const noDataOptionsYet = { dataSource: 'Sample ECommerce', dataOptions: undefined };
      const { container, unmount } = renderWithI18n(<QueryDefinition query={noDataOptionsYet} />);
      expect(container.firstChild).toBeNull();
      unmount();

      const filtersOnly = { filters, dataOptions: undefined };
      const second = renderWithI18n(<QueryDefinition query={filtersOnly} maxPillLength={0} />);
      expect(second.container.textContent).toBe('Gender: Female');
    });

    it('reads an input with dimensions or measures as query params, even with dataOptions beside them', () => {
      const pivotDataOptions = { rows: [brand], values: [quantity] };
      const both = { dimensions: [category], measures: [revenue], dataOptions: pivotDataOptions };
      const first = renderWithI18n(<QueryDefinition query={both} maxPillLength={0} />);
      expect(first.container.textContent).toBe('Total revenuebyCategory');
      first.unmount();

      const dimensionsOnly = { dimensions: [category], dataOptions: pivotDataOptions };
      const second = renderWithI18n(<QueryDefinition query={dimensionsOnly} maxPillLength={0} />);
      expect(second.container.textContent).toBe('Category');
      second.unmount();

      const measuresOnly = { measures: [revenue], dataOptions: pivotDataOptions };
      const third = renderWithI18n(<QueryDefinition query={measuresOnly} maxPillLength={0} />);
      expect(third.container.textContent).toBe('Total revenue');
    });

    it('does not read a widget of another kind as a pivot table: only its filters show', () => {
      const customWidgetProps = {
        id: 'widget-2',
        widgetType: 'custom',
        customWidgetType: 'histogram',
        dataSource: 'Sample ECommerce',
        dataOptions: { rows: [brand], values: [quantity] },
        filters,
      };
      const { container } = renderWithI18n(
        <QueryDefinition query={customWidgetProps} maxPillLength={0} />,
      );
      expect(container.textContent).toBe('Gender: Female');
    });

    it('returns null for a pivot table with no fields and no filters', () => {
      const { container } = renderWithI18n(<QueryDefinition query={{ dataOptions: {} }} />);
      expect(container.firstChild).toBeNull();
    });

    it('still reads a table chart as a chart: its measure column stays a measure', () => {
      // A table chart has `dataOptions.columns` too. Read as a pivot table, both columns would be
      // dimensions and no "by" would separate the measure from the dimension.
      const { container } = renderWithI18n(
        <QueryDefinition
          query={{
            chartType: 'table',
            dataOptions: { columns: [{ column: category }, { column: revenue }] },
          }}
          maxPillLength={0}
        />,
      );
      expect(container.textContent).toMatch(/Total revenue.*by.*Category/);
    });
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
