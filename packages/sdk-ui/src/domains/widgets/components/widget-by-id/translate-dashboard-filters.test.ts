import type { BackgroundFilterJaql, FilterJaql } from '@sisense/sdk-data';

import { defined } from '@/__test-helpers__/defined';
import { sampleHealthcareDashboard } from '@/domains/dashboarding/dashboard-model/__mocks__/sample-healthcare-dashboard.js';

import type {
  CascadingFilterDto,
  DashboardDto,
  FilterDto,
} from '../../../../infra/api/types/dashboard-dto.js';
import {
  extractCombinedFilters,
  extractDashboardFiltersForWidget,
  getDashboardBackgroundFilters,
} from './translate-dashboard-filters.js';
import type { Panel, PanelItem, WidgetDto } from './types.js';
import { WidgetDashboardFilterMode } from './types.js';

let dummyDashboard: DashboardDto;
let dummyWidget: WidgetDto;

/** Returns the filters of the dummy dashboard, failing the test when it has none. */
function dashboardFilters() {
  return defined(dummyDashboard.filters, 'dashboard filters');
}

/** Returns the dummy dashboard filter at `index`, read as a regular filter. */
function dashboardFilter(index: number) {
  return dashboardFilters()[index] as FilterDto;
}

/** Returns the dummy dashboard filter at `index`, read as a cascading filter. */
function cascadingDashboardFilter(index: number) {
  return dashboardFilters()[index] as CascadingFilterDto;
}

beforeEach(() => {
  dummyDashboard = {
    filters: [
      {
        jaql: {
          dim: '[Commerce.Age Range]',
          filter: {
            members: ['0-18', '19-24', '65+'],
          },
        },
        instanceid: 'filter-1',
      },
      {
        jaql: {
          dim: '[Commerce.Gender]',
          filter: {
            members: ['Male', 'Female'],
          },
        },
        instanceid: 'filter-2',
      },
    ],
  } as DashboardDto;

  dummyWidget = {
    type: 'chart/column',
    metadata: {
      ignore: {
        all: false,
        ids: ['not existed filter id'],
      },
      panels: [
        {
          name: 'categories',
          items: [
            {
              jaql: {
                dim: '[Commerce.Age Range]',
              },
            },
            {
              jaql: {
                dim: '[Commerce.Gender]',
              },
            },
          ],
        },
      ],
    },
    options: {
      dashboardFiltersMode: WidgetDashboardFilterMode.SELECT,
    },
  } as WidgetDto;
});

describe('extractCombinedFilters', () => {
  it('should extract and merge dashboard and widget filters', () => {
    const widgetFilterJaql = {
      dim: '[Commerce.Brand]',
      filter: {
        members: ['ABC'],
      },
    } as FilterJaql;

    dummyWidget.metadata.panels.push({
      name: 'filters',
      items: [
        {
          jaql: widgetFilterJaql,
        },
      ],
    });

    const { filters, highlights } = extractCombinedFilters(dummyDashboard, dummyWidget);
    expect(filters).toHaveLength(1);
    expect(highlights).toHaveLength(2);
    expect(filters[0].jaql().jaql).toMatchObject({
      dim: widgetFilterJaql.dim,
      filter: widgetFilterJaql.filter,
    });
    expect(highlights[0].jaql().jaql).toMatchObject({
      dim: dashboardFilter(0).jaql.dim,
      filter: dashboardFilter(0).jaql.filter,
    });
    expect(highlights[1].jaql().jaql).toMatchObject({
      dim: dashboardFilter(1).jaql.dim,
      filter: dashboardFilter(1).jaql.filter,
    });
  });

  it('should keep only the widget filter when it and a dashboard filter target the same datetime level', () => {
    const dateDim = '[DimDate.Date (Calendar)]';
    const dashboard = {
      filters: [
        {
          jaql: {
            dim: dateDim,
            datatype: 'datetime',
            level: 'years',
            filter: { exclude: { members: ['2012-01-01T00:00:00'] } },
          },
          instanceid: 'dashboard-date-filter',
        },
      ],
    } as unknown as DashboardDto;
    const widget = {
      type: 'chart/column',
      metadata: {
        ignore: { all: false, ids: [] },
        panels: [
          {
            name: 'filters',
            items: [
              {
                jaql: {
                  dim: dateDim,
                  datatype: 'datetime',
                  level: 'years',
                  filter: { members: ['2012-01-01T00:00:00'] },
                },
              } as PanelItem,
            ],
          },
        ],
      },
      // slice mode so the dashboard filter is a scope filter (as in the reported scenario)
      options: { dashboardFiltersMode: WidgetDashboardFilterMode.FILTER },
    } as unknown as WidgetDto;

    const { filters, highlights } = extractCombinedFilters(dashboard, widget);

    expect(highlights).toHaveLength(0);
    expect(filters).toHaveLength(1);
    expect(filters[0].jaql().jaql).toMatchObject({
      dim: dateDim,
      level: 'years',
      filter: { members: ['2012-01-01T00:00:00'] },
    });
  });
});

describe('extractDashboardFiltersForWidget', () => {
  it('should extract all "highlight" filters', () => {
    const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

    expect(filters).toHaveLength(0);
    expect(highlights).toHaveLength(2);
    expect(highlights[0].jaql().jaql.dim).toEqual(dashboardFilter(0).jaql.dim);
    expect(highlights[0].jaql().jaql.filter).toEqual(dashboardFilter(0).jaql.filter);
    expect(highlights[1].jaql().jaql.dim).toEqual(dashboardFilter(1).jaql.dim);
    expect(highlights[1].jaql().jaql.filter).toEqual(dashboardFilter(1).jaql.filter);
  });

  it('should extract "highlight" filters that not disabled in widget options', () => {
    // disables second dashboard filter
    dummyWidget.metadata.ignore?.ids.push(
      defined(dashboardFilters()[1].instanceid, 'dashboard filter instanceid'),
    );

    const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

    expect(filters).toHaveLength(0);
    expect(highlights).toHaveLength(1);
    expect(highlights[0].jaql().jaql.dim).toEqual(dashboardFilter(0).jaql.dim);
    expect(highlights[0].jaql().jaql.filter).toEqual(dashboardFilter(0).jaql.filter);
  });

  it('should extract "highlight" filters that applicable to widget, other will be "slice" filters', () => {
    // removes "Commerce.Gender" category that blocks corresponding filter to be highlight one
    dummyWidget.metadata.panels[0].items.pop();
    const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

    expect(filters).toHaveLength(1);
    expect(highlights).toHaveLength(1);
    expect(highlights[0].jaql().jaql.dim).toEqual(dashboardFilter(0).jaql.dim);
    expect(highlights[0].jaql().jaql.filter).toEqual(dashboardFilter(0).jaql.filter);
    expect(filters[0].jaql().jaql.dim).toEqual(dashboardFilter(1).jaql.dim);
    expect(filters[0].jaql().jaql.filter).toEqual(dashboardFilter(1).jaql.filter);
  });

  it('should extract no filters when all dashboard filters are blocked in widget options', () => {
    // set widget to ignore all dashboard filters
    defined(dummyWidget.metadata.ignore, 'widget ignore options').all = true;
    const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

    expect(filters).toHaveLength(0);
    expect(highlights).toHaveLength(0);
  });

  it('should extract all "slice" filters', () => {
    // set "filter/slice" mode in widget options
    defined(dummyWidget.options, 'widget options').dashboardFiltersMode =
      WidgetDashboardFilterMode.FILTER;
    const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

    expect(filters).toHaveLength(2);
    expect(highlights).toHaveLength(0);
    expect(filters[0].jaql().jaql.dim).toEqual(dashboardFilter(0).jaql.dim);
    expect(filters[0].jaql().jaql.filter).toEqual(dashboardFilter(0).jaql.filter);
    expect(filters[1].jaql().jaql.dim).toEqual(dashboardFilter(1).jaql.dim);
    expect(filters[1].jaql().jaql.filter).toEqual(dashboardFilter(1).jaql.filter);
  });

  it('should treat matching dashboard filters as highlights for sankey category panel', () => {
    dummyWidget.type = 'sankey';
    dummyWidget.metadata.panels = [
      {
        name: 'category',
        items: [{ jaql: { dim: '[Commerce.Age Range]' } }, { jaql: { dim: '[Commerce.Gender]' } }],
      },
    ] as Panel[];
    defined(dummyWidget.options, 'widget options').dashboardFiltersMode =
      WidgetDashboardFilterMode.SELECT;

    const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

    expect(filters).toHaveLength(0);
    expect(highlights).toHaveLength(2);
    expect(highlights[0].jaql().jaql.dim).toEqual(dashboardFilter(0).jaql.dim);
    expect(highlights[1].jaql().jaql.dim).toEqual(dashboardFilter(1).jaql.dim);
  });

  it('should highlight a KPI by its category, and slice by the measures it compares', () => {
    // The KPI's headline follows a highlight on its category; the value and comparison panels hold
    // measures, which a dashboard filter never highlights.
    dummyWidget.type = 'kpi';
    dummyWidget.metadata.panels = [
      { name: 'value', items: [{ jaql: { dim: '[Commerce.Revenue]', agg: 'sum' } }] },
      { name: 'category', items: [{ jaql: { dim: '[Commerce.Age Range]' } }] },
      { name: 'comparisonValue', items: [{ jaql: { dim: '[Commerce.Gender]' } }] },
    ] as Panel[];
    dummyWidget.options = {
      selector: true,
      ...dummyWidget.options,
      dashboardFiltersMode: WidgetDashboardFilterMode.SELECT,
    };

    const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

    expect(highlights.map((h) => h.jaql().jaql.dim)).toEqual(['[Commerce.Age Range]']);
    expect(filters.map((f) => f.jaql().jaql.dim)).toEqual(['[Commerce.Gender]']);
  });

  /** A relative-date dashboard filter on `[Commerce.Date]`: the last two years. */
  const lastTwoYearsFilter: FilterDto = {
    jaql: {
      dim: '[Commerce.Date]',
      datatype: 'datetime',
      table: 'Commerce',
      column: 'Date',
      title: 'Date',
      level: 'years',
      filter: { last: { count: 2, offset: 0 } },
    },
    instanceid: 'range',
  };

  it("should slice a KPI by a non-member filter on its category, like the KPI's own loader", () => {
    // A relative-date filter on the category reaches the KPI's highlight panel, but only member selections
    // highlight a KPI: the rest must slice, here as in the chart's loader, so that callers querying
    // the widget's data themselves (useExecuteQueryByWidgetId) get the rows the card shows.
    dummyDashboard = {
      filters: [
        {
          jaql: { dim: '[Commerce.Age Range]', filter: { members: ['0-18'] } },
          instanceid: 'members',
        },
        lastTwoYearsFilter,
      ],
    } as DashboardDto;
    dummyWidget.type = 'kpi';
    dummyWidget.metadata.panels = [
      { name: 'value', items: [{ jaql: { dim: '[Commerce.Revenue]', agg: 'sum' } }] },
      {
        name: 'category',
        items: [{ jaql: { dim: '[Commerce.Age Range]' } }, { jaql: { dim: '[Commerce.Date]' } }],
      },
    ] as Panel[];
    dummyWidget.options = {
      selector: true,
      ...dummyWidget.options,
      dashboardFiltersMode: WidgetDashboardFilterMode.SELECT,
    };

    const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

    expect(highlights.map((h) => h.jaql().jaql.dim)).toEqual(['[Commerce.Age Range]']);
    expect(filters.map((f) => f.jaql().jaql.dim)).toEqual(['[Commerce.Date]']);
    // Its instance id survives, so the dashboard's filter relations still find it.
    expect(filters[0].config.guid).toBe('range');
  });

  it("should keep a KPI's non-member category filter in its place among the dashboard filters", () => {
    // Order matters downstream: `mergeFilters` replaces the first filter on the same attribute.
    dummyDashboard = {
      filters: [
        lastTwoYearsFilter,
        {
          jaql: { dim: '[Commerce.Gender]', filter: { members: ['Male'] } },
          instanceid: 'gender',
        },
      ],
    } as DashboardDto;
    dummyWidget.type = 'kpi';
    dummyWidget.metadata.panels = [
      { name: 'value', items: [{ jaql: { dim: '[Commerce.Revenue]', agg: 'sum' } }] },
      { name: 'category', items: [{ jaql: { dim: '[Commerce.Date]' } }] },
    ] as Panel[];
    dummyWidget.options = {
      selector: true,
      ...dummyWidget.options,
      dashboardFiltersMode: WidgetDashboardFilterMode.SELECT,
    };

    const { filters, highlights } = extractCombinedFilters(dummyDashboard, dummyWidget);

    expect(highlights).toHaveLength(0);
    expect(filters.map((f) => f.config.guid)).toEqual(['range', 'gender']);
  });

  it('should keep an exclude-members filter on a KPI category a highlight', () => {
    // An exclusion is a members filter too, as it is to the KPI chart's own loader.
    dummyDashboard = {
      filters: [
        {
          jaql: { dim: '[Commerce.Age Range]', filter: { exclude: { members: ['65+'] } } },
          instanceid: 'exclude',
        },
      ],
    } as DashboardDto;
    dummyWidget.type = 'kpi';
    dummyWidget.metadata.panels = [
      { name: 'value', items: [{ jaql: { dim: '[Commerce.Revenue]', agg: 'sum' } }] },
      { name: 'category', items: [{ jaql: { dim: '[Commerce.Age Range]' } }] },
    ] as Panel[];
    dummyWidget.options = {
      selector: true,
      ...dummyWidget.options,
      dashboardFiltersMode: WidgetDashboardFilterMode.SELECT,
    };

    const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

    expect(filters).toHaveLength(0);
    expect(highlights.map((h) => h.jaql().jaql.dim)).toEqual(['[Commerce.Age Range]']);
  });

  it('should keep a non-member highlight of any other widget type a highlight', () => {
    dummyDashboard = { filters: [lastTwoYearsFilter] } as DashboardDto;
    dummyWidget.metadata.panels = [
      { name: 'categories', items: [{ jaql: { dim: '[Commerce.Date]' } }] },
    ] as Panel[];
    dummyWidget.options = {
      selector: true,
      ...dummyWidget.options,
      dashboardFiltersMode: WidgetDashboardFilterMode.SELECT,
    };

    const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

    expect(filters).toHaveLength(0);
    expect(highlights.map((h) => h.jaql().jaql.dim)).toEqual(['[Commerce.Date]']);
  });

  it.each(['pivot', 'pivot2'] as const)(
    'should treat matching dashboard filters as highlights for "%s" rows and columns panels',
    (widgetType) => {
      dummyWidget.type = widgetType;
      dummyWidget.metadata.panels = [
        { name: 'rows', items: [{ jaql: { dim: '[Commerce.Age Range]' } }] },
        { name: 'columns', items: [{ jaql: { dim: '[Commerce.Gender]' } }] },
      ] as Panel[];

      const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

      expect(filters).toHaveLength(0);
      expect(highlights.map((h) => h.jaql().jaql.dim)).toEqual([
        '[Commerce.Age Range]',
        '[Commerce.Gender]',
      ]);
    },
  );

  describe('calculated dimensions', () => {
    /** A datetime calculated dimension as Fusion stores it: each copy has its own context key. */
    const dateCdJaql = (key: string, formula = `adddays([${key}],7)`) => ({
      type: 'calculated_dimension',
      title: 'Admission + 7',
      formula,
      context: {
        [`[${key}]`]: {
          dim: '[Admissions.Admission_Time]',
          datatype: 'datetime',
          title: 'Admission_Time',
          table: 'Admissions',
        },
      },
      datatype: 'datetime',
      level: 'years',
    });
    const dashboardCdFilter = {
      jaql: {
        ...dateCdJaql('7FCC4-314'),
        filter: { explicit: true, multiSelection: true, members: ['2012-01-01T00:00:00'] },
      },
    } as unknown as FilterDto;
    /** Sets a highlight-mode pivot widget whose rows hold the given calculated dimension. */
    const withPivotRows = (rowJaql: object) => {
      dummyDashboard.filters = [dashboardCdFilter];
      dummyWidget.type = 'pivot2';
      dummyWidget.metadata.panels = [{ name: 'rows', items: [{ jaql: rowJaql }] }] as Panel[];
    };

    it('should highlight the widget copy of a calculated dimension whose context keys differ', () => {
      withPivotRows(dateCdJaql('B6453-605'));

      const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

      expect(highlights.map((h) => h.jaql().jaql.formula)).toEqual(['adddays([7FCC4-314],7)']);
      expect(filters).toHaveLength(0);
    });

    it('should slice by a calculated dimension the widget does not show', () => {
      withPivotRows(dateCdJaql('B6453-605', 'adddays([B6453-605],8)'));

      const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

      expect(highlights).toHaveLength(0);
      expect(filters.map((f) => f.jaql().jaql.formula)).toEqual(['adddays([7FCC4-314],7)']);
    });
  });

  it('should extract highlights for the legacy "pivot" widget of the healthcare dashboard', () => {
    const pivotWidget = sampleHealthcareDashboard.widgets?.find(({ type }) => type === 'pivot');
    if (!pivotWidget) throw new Error('Fixture is missing its legacy "pivot" widget');

    const { filters, highlights } = extractDashboardFiltersForWidget(
      sampleHealthcareDashboard,
      pivotWidget,
    );

    expect(highlights.map((h) => h.jaql().jaql.dim)).toEqual(['[Diagnosis.Description]']);
    expect(filters.map((f) => f.jaql().jaql.dim)).not.toContain('[Diagnosis.Description]');
  });

  it('should extract "slice" filters that not disabled in widget options', () => {
    defined(dummyWidget.options, 'widget options').dashboardFiltersMode =
      WidgetDashboardFilterMode.FILTER;
    // disables second dashboard filter
    dummyWidget.metadata.ignore?.ids.push(
      defined(dashboardFilters()[1].instanceid, 'dashboard filter instanceid'),
    );

    const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

    expect(filters).toHaveLength(1);
    expect(highlights).toHaveLength(0);
    expect(filters[0].jaql().jaql.dim).toEqual(dashboardFilter(0).jaql.dim);
    expect(filters[0].jaql().jaql.filter).toEqual(dashboardFilter(0).jaql.filter);
  });

  it('should extract no filters when all dashboard filters are disabled', () => {
    // disables dashboard filters
    dummyDashboard.filters?.forEach((filterDto) => {
      filterDto.disabled = true;
    });
    const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

    expect(filters).toHaveLength(0);
    expect(highlights).toHaveLength(0);
  });

  describe('Cascading filters', () => {
    beforeEach(() => {
      dummyDashboard.filters = [
        {
          isCascading: true,
          instanceid: 'cascading-filter-1',
          levels: [
            {
              dim: '[Commerce.Age Range]',
              filter: {
                members: ['0-18', '19-24', '65+'],
              },
            },
            {
              dim: '[Commerce.Gender]',
              filter: {
                members: ['Male', 'Female'],
              },
            },
          ],
        } as CascadingFilterDto,
      ];
    });

    it('should extract all "highlight" filters', () => {
      const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

      expect(filters).toHaveLength(0);
      expect(highlights).toHaveLength(2);
      expect(highlights[0].jaql().jaql.dim).toEqual(cascadingDashboardFilter(0).levels[0].dim);
      expect(highlights[0].jaql().jaql.filter).toEqual(
        cascadingDashboardFilter(0).levels[0].filter,
      );
      expect(highlights[1].jaql().jaql.dim).toEqual(cascadingDashboardFilter(0).levels[1].dim);
      expect(highlights[1].jaql().jaql.filter).toEqual(
        cascadingDashboardFilter(0).levels[1].filter,
      );
    });

    it('should extract all "slice" filters', () => {
      // set "filter/slice" mode in widget options
      defined(dummyWidget.options, 'widget options').dashboardFiltersMode =
        WidgetDashboardFilterMode.FILTER;

      const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

      expect(filters).toHaveLength(2);
      expect(highlights).toHaveLength(0);
      expect(filters[0].jaql().jaql.dim).toEqual(cascadingDashboardFilter(0).levels[0].dim);
      expect(filters[0].jaql().jaql.filter).toEqual(cascadingDashboardFilter(0).levels[0].filter);
      expect(filters[1].jaql().jaql.dim).toEqual(cascadingDashboardFilter(0).levels[1].dim);
      expect(filters[1].jaql().jaql.filter).toEqual(cascadingDashboardFilter(0).levels[1].filter);
    });

    it('should extract filters', () => {
      // set "filter/slice" mode in widget options
      defined(dummyWidget.options, 'widget options').dashboardFiltersMode =
        WidgetDashboardFilterMode.FILTER;

      const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

      expect(filters).toHaveLength(2);
      expect(highlights).toHaveLength(0);
      expect(filters[0].jaql().jaql.dim).toEqual(cascadingDashboardFilter(0).levels[0].dim);
      expect(filters[0].jaql().jaql.filter).toEqual(cascadingDashboardFilter(0).levels[0].filter);
      expect(filters[1].jaql().jaql.dim).toEqual(cascadingDashboardFilter(0).levels[1].dim);
      expect(filters[1].jaql().jaql.filter).toEqual(cascadingDashboardFilter(0).levels[1].filter);
    });

    it('should extract "highlight" filters that applicable to widget, other will be "slice" filters', () => {
      // removes "Commerce.Gender" category that blocks corresponding filter to be highlight one
      dummyWidget.metadata.panels[0].items.pop();

      const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

      expect(filters).toHaveLength(1);
      expect(highlights).toHaveLength(1);
      expect(highlights[0].jaql().jaql.dim).toEqual(cascadingDashboardFilter(0).levels[0].dim);
      expect(highlights[0].jaql().jaql.filter).toEqual(
        cascadingDashboardFilter(0).levels[0].filter,
      );
      expect(filters[0].jaql().jaql.dim).toEqual(cascadingDashboardFilter(0).levels[1].dim);
      expect(filters[0].jaql().jaql.filter).toEqual(cascadingDashboardFilter(0).levels[1].filter);
    });

    it('should extract no filters when cascading dashboard filters is disabled', () => {
      // disables dashboard filters
      dummyDashboard.filters?.forEach((filterDto) => {
        filterDto.disabled = true;
      });
      const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

      expect(filters).toHaveLength(0);
      expect(highlights).toHaveLength(0);
    });
  });

  describe('Background filters', () => {
    beforeEach(() => {
      dummyDashboard.filters = [
        {
          jaql: {
            dim: '[Commerce.Age Range]',
            filter: {
              members: ['0-18'],
              // background filter
              filter: {
                members: ['0-18', '19-24', '65+'],
              },
            },
          },
          instanceid: 'filter-1',
        },
        {
          jaql: {
            dim: '[Commerce.Gender]',
            filter: {
              members: ['Female'],
              filter: {
                members: ['Male', 'Female'],
              },
            },
          },
          instanceid: 'filter-2',
        },
      ] as FilterDto[];
    });

    it('should carry the parent filter identity onto its background filter', () => {
      // A FilterWidget excludes its own linked filter from its member query by guid; without
      // the identity the background hanging off it survived that and pinned the dropdown.
      const { filters } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);
      const backgrounds = filters.slice(-2);

      expect(backgrounds.map((f) => f.config.guid)).toEqual(['filter-1', 'filter-2']);
    });

    it('should extract background filters as "slice" filters', () => {
      const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

      const dashboardFiltersSplited = dashboardFilters().map((filterItem) => {
        const { filter: backgroundFilter, ...filter } = (filterItem as FilterDto).jaql.filter;
        return {
          filter,
          backgroundFilter,
        };
      });

      expect(filters).toHaveLength(2);
      expect(highlights).toHaveLength(2);
      expect(highlights[0].jaql().jaql.dim).toEqual(dashboardFilter(0).jaql.dim);
      expect(highlights[0].jaql().jaql.filter).toEqual(dashboardFiltersSplited[0].filter);
      expect(highlights[1].jaql().jaql.dim).toEqual(dashboardFilter(1).jaql.dim);
      expect(highlights[1].jaql().jaql.filter).toEqual(dashboardFiltersSplited[1].filter);
      // background filters check
      expect(filters[0].jaql().jaql.dim).toEqual(dashboardFilter(0).jaql.dim);
      expect(filters[0].jaql().jaql.filter).toEqual(dashboardFiltersSplited[0].backgroundFilter);
      expect(filters[1].jaql().jaql.dim).toEqual(dashboardFilter(1).jaql.dim);
      expect(filters[1].jaql().jaql.filter).toEqual(dashboardFiltersSplited[1].backgroundFilter);
    });

    it('should extract background filters even when dashboard filters disabled in widget options', () => {
      // set widget to ignore all dashboard filters
      defined(dummyWidget.metadata.ignore, 'widget ignore options').all = true;
      const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

      expect(filters).toHaveLength(2);
      expect(highlights).toHaveLength(0);

      // background filters check
      expect(filters[0].jaql().jaql.dim).toEqual(dashboardFilter(0).jaql.dim);
      expect(filters[0].jaql().jaql.filter).toEqual(dashboardFilter(0).jaql.filter.filter);
      expect(filters[1].jaql().jaql.dim).toEqual(dashboardFilter(1).jaql.dim);
      expect(filters[1].jaql().jaql.filter).toEqual(dashboardFilter(1).jaql.filter.filter);
    });

    it('should extract only background filters when dashboard filters are disabled', () => {
      // disables dashboard filters
      dummyDashboard.filters?.forEach((filterDto) => {
        filterDto.disabled = true;
      });
      const { filters, highlights } = extractDashboardFiltersForWidget(dummyDashboard, dummyWidget);

      const dashboardFiltersSplited = dashboardFilters().map((filterItem) => {
        const { filter: backgroundFilter, ...filter } = (filterItem as FilterDto).jaql.filter;
        return {
          filter,
          backgroundFilter,
        };
      });

      expect(filters).toHaveLength(2);
      expect(highlights).toHaveLength(0);
      // background filters check
      expect(filters[0].jaql().jaql.dim).toEqual(dashboardFilter(0).jaql.dim);
      expect(filters[0].jaql().jaql.filter).toEqual(dashboardFiltersSplited[0].backgroundFilter);
      expect(filters[1].jaql().jaql.dim).toEqual(dashboardFilter(1).jaql.dim);
      expect(filters[1].jaql().jaql.filter).toEqual(dashboardFiltersSplited[1].backgroundFilter);
    });

    describe('datetime background filter level', () => {
      const datetimeFilterWithBackgroundLevel = (level: string | undefined): FilterDto => ({
        instanceid: 'date-filter',
        jaql: {
          dim: '[Commerce.Date (Calendar)]',
          table: 'Commerce',
          column: 'Date',
          datatype: 'datetime',
          title: 'Date',
          level: 'years',
          filter: {
            members: ['2013-01-01T00:00:00'],
            // sdk-data types the background `level` as the literal 'string'; Fusion stores a level
            filter: {
              members: ['2013-01-01T00:00:00', '2014-01-01T00:00:00'],
              level,
            } as BackgroundFilterJaql,
          },
        },
      });

      it.each(['years', 'quarters', 'months', 'weeks', 'days', 'minutes'])(
        'should take JAQL level "%s" from the background filter',
        (level) => {
          const [background] = getDashboardBackgroundFilters([
            datetimeFilterWithBackgroundLevel(level),
          ]);

          expect(background.instanceid).toBe('date-filter');
          expect(background.jaql.level).toBe(level);
        },
      );

      it('should drop a background level that is not a JAQL level, as it does an absent one', () => {
        const [unknownLevel] = getDashboardBackgroundFilters([
          datetimeFilterWithBackgroundLevel('hours'),
        ]);
        const [absentLevel] = getDashboardBackgroundFilters([
          datetimeFilterWithBackgroundLevel(undefined),
        ]);

        expect(unknownLevel.jaql).toHaveProperty('level', undefined);
        expect(absentLevel.jaql).toHaveProperty('level', undefined);
      });
    });
  });
});
