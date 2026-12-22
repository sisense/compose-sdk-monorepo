import type { Attribute, MembersFilter } from '@sisense/sdk-data';
import {
  attributeFactory,
  createAttribute,
  filterFactory,
  measureFactory,
} from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import {
  PLUGIN_ABILITY_DEFAULTS,
  type WidgetMetadataLookup,
} from '@/domains/widgets/widget-identity';
import type { WidgetMetadata } from '@/domains/widgets/widget-metadata/types';
import { BUILT_IN_KEYS } from '@/infra/plugins/__test-helpers__/widget-abilities-registry';
import type {
  AreamapDataPoint,
  BoxplotDataPoint,
  CalendarHeatmapDataPoint,
  DataPoint,
  DataPointEntry,
  KpiDataPoint,
  PivotTableDataPoint,
  ScatterDataPoint,
  ScattermapDataPoint,
} from '@/types';

import {
  createCommonFiltersOverSelections,
  getSelectableWidgetAttributes,
  getWidgetSelections,
  type WidgetSelection,
  widgetSelectionOfKey,
  widgetSelectionOfMetadata,
} from './selection-utils.js';

/**
 * The selection configuration of a plugin that declares none: every data options key holding a
 * non-measure column drives selection.
 */
const PLUGIN_SELECTION: WidgetSelection = { mode: 'items' };

describe('selection-utils', () => {
  describe('createCommonFiltersOverSelections()', () => {
    const filters: MembersFilter[] = [
      filterFactory.members(DM.Commerce.AgeRange, ['0-18', '19-24'], {
        guid: '123',
      }) as MembersFilter,
      filterFactory.members(DM.Commerce.Gender, ['Male'], { guid: '234' }) as MembersFilter,
    ];

    /* A filter switched off (by the panel or a filter widget) comes back on with what the reader
       selected, under its own guid. */
    it('turns a switched-off filter on again with the selection, under its guid', () => {
      const off = filterFactory.members(DM.Commerce.Gender, ['Male'], {
        guid: 'off-gender',
        disabled: true,
      });

      const { filters: created, isSelection } = createCommonFiltersOverSelections(
        [{ attribute: DM.Commerce.Gender, values: ['Female'], displayValues: ['Female'] }],
        [off],
      );

      expect(isSelection).toBe(true);
      expect(created[0].config.guid).toBe('off-gender');
      expect(created[0].config.disabled).toBe(false);
      expect((created[0] as MembersFilter).members).toEqual(['Female']);
    });

    it('should create new filters by selections', () => {
      const { filters: createdFilters, isSelection } = createCommonFiltersOverSelections(
        [
          {
            attribute: DM.Commerce.Condition,
            values: ['New'],
            displayValues: ['New'],
          },
        ],
        filters,
      );

      expect(createdFilters.length).toBe(1);
      expect(createdFilters[0].attribute).toEqual(DM.Commerce.Condition);
      expect((createdFilters[0] as MembersFilter).members).toEqual(['New']);
      expect(isSelection).toBe(true);
    });

    it('should update existing filter (creates new filter with same guid) by selections', () => {
      const { filters: createdFilters, isSelection } = createCommonFiltersOverSelections(
        [
          {
            attribute: DM.Commerce.AgeRange,
            values: ['65+'],
            displayValues: ['65+'],
          },
        ],
        filters,
      );

      expect(createdFilters.length).toBe(1);
      expect(createdFilters[0].attribute).toEqual(DM.Commerce.AgeRange);
      expect((createdFilters[0] as MembersFilter).members).toEqual(['65+']);
      expect(createdFilters[0].config.guid).toEqual(filters[0].config.guid);
      expect(isSelection).toBe(true);
    });

    it('should keep the filter tile expand state of the existing filter', () => {
      const expandedFilter = filterFactory.members(DM.Commerce.AgeRange, ['0-18'], {
        guid: '123',
        collapsed: false,
      });

      const { filters: createdFilters } = createCommonFiltersOverSelections(
        [{ attribute: DM.Commerce.AgeRange, values: ['65+'], displayValues: ['65+'] }],
        [expandedFilter],
      );

      expect(createdFilters[0].config.collapsed).toBe(false);
    });

    it('should preserve the existing filter attribute (and its title) when updating by a selection with a different attribute instance', () => {
      // Existing filter uses an attribute with a custom title (e.g., user-defined title on a filter tile)
      const filterAttribute = createAttribute({
        name: 'Age Range',
        type: 'text-attribute',
        expression: '[Commerce.Age Range]',
      });
      filterAttribute.title = 'Customer Age Group';

      // Chart's selection uses a different attribute instance with the same expression but a different title
      const chartAttribute = createAttribute({
        name: 'Age Range',
        type: 'text-attribute',
        expression: '[Commerce.Age Range]',
      });

      const existingFilters: MembersFilter[] = [
        filterFactory.members(filterAttribute, ['0-18'], { guid: 'abc' }) as MembersFilter,
      ];

      const { filters: createdFilters } = createCommonFiltersOverSelections(
        [
          {
            attribute: chartAttribute,
            values: ['65+'],
            displayValues: ['65+'],
          },
        ],
        existingFilters,
      );

      expect(createdFilters.length).toBe(1);
      expect(createdFilters[0].attribute).toBe(filterAttribute);
      expect(createdFilters[0].attribute.title).toBe('Customer Age Group');
      expect((createdFilters[0] as MembersFilter).members).toEqual(['65+']);
      expect(createdFilters[0].config.guid).toBe('abc');
    });

    it('should deselect all filters if they matches the existing filters', () => {
      const selections = filters.map(({ attribute, members: values }) => ({
        attribute,
        values,
        displayValues: values,
      }));
      const { filters: createdFilters, isSelection } = createCommonFiltersOverSelections(
        selections,
        filters,
      );

      expect(createdFilters.length).toBe(2);
      expect(createdFilters[0].attribute).toEqual(filters[0].attribute);
      expect((createdFilters[0] as MembersFilter).members).toEqual([]); // include all filter
      expect(createdFilters[0].config.guid).toEqual(filters[0].config.guid);
      expect(createdFilters[1].attribute).toEqual(filters[1].attribute);
      expect((createdFilters[1] as MembersFilter).members).toEqual([]); // include all filter
      expect(createdFilters[1].config.guid).toEqual(filters[1].config.guid);
      expect(isSelection).toBe(false);
    });

    it('should deselect some members of the filter if "allowPartialUnselection" enabled', () => {
      const allowPartialUnselection = true;
      const { filters: createdFilters, isSelection } = createCommonFiltersOverSelections(
        [
          {
            attribute: DM.Commerce.AgeRange,
            values: ['0-18'],
            displayValues: ['0-18'],
          },
          {
            attribute: DM.Commerce.Condition,
            values: ['New'],
            displayValues: ['New'],
          },
        ],
        [filters[0]],
        allowPartialUnselection,
      );

      expect(createdFilters.length).toBe(2);
      expect(createdFilters[0].attribute).toEqual(filters[0].attribute);
      expect((createdFilters[0] as MembersFilter).members).toEqual(['0-18']);
      expect(createdFilters[0].config.guid).toEqual(filters[0].config.guid);
      expect(createdFilters[1].attribute).toEqual(DM.Commerce.Condition);
      expect((createdFilters[1] as MembersFilter).members).toEqual(['New']);
      expect(isSelection).toBe(true);
    });

    it('should select filters for 2 attributes when one filter already selected (allowPartialUnselection=enabled)', () => {
      const allowPartialUnselection = true;
      const { filters: createdFilters, isSelection } = createCommonFiltersOverSelections(
        [
          {
            attribute: DM.Commerce.AgeRange,
            values: ['0-18'],
            displayValues: ['0-18'],
          },
        ],
        filters,
        allowPartialUnselection,
      );

      expect(createdFilters.length).toBe(1);
      expect(createdFilters[0].attribute).toEqual(filters[0].attribute);
      expect((createdFilters[0] as MembersFilter).members).toEqual(['19-24']); // excluded '0-18'
      expect(createdFilters[0].config.guid).toEqual(filters[0].config.guid);
      expect(isSelection).toBe(false);
    });
  });

  describe('getSelectableWidgetAttributes()', () => {
    const attributes: Attribute[] = [
      DM.Commerce.Condition,
      DM.Commerce.AgeRange,
      DM.Commerce.Gender,
      DM.Category.Category,
    ];

    it('should return no selectable attributes for "custom" widget', () => {
      const selectableAttributes = getSelectableWidgetAttributes(PLUGIN_SELECTION, {});

      expect(selectableAttributes).toEqual([]);
    });

    it('should ignore non-array fields in custom widget dataOptions (e.g. pivot grandTotals)', () => {
      const selectableAttributes = getSelectableWidgetAttributes(PLUGIN_SELECTION, {
        rows: [DM.Commerce.AgeRange],
        columns: [DM.Commerce.Gender],
        values: [],
        grandTotals: { rows: true, columns: true },
      });

      expect(selectableAttributes).toHaveLength(2);
    });

    it('should return selectable attributes for "pivot" widget', () => {
      const selectableAttributes = getSelectableWidgetAttributes(widgetSelectionOfKey('pivot'), {
        rows: [attributes[0]],
        columns: attributes.slice(1),
      });

      selectableAttributes.forEach((attribute, index) => {
        expect(attribute.expression).toEqual(attributes[index].expression);
      });
    });

    it('should return selectable attributes for a "column" widget', () => {
      const selectableAttributes = getSelectableWidgetAttributes(widgetSelectionOfKey('column'), {
        category: attributes,
        value: [],
      });

      selectableAttributes.forEach((attribute, index) => {
        expect(attribute.expression).toEqual(attributes[index].expression);
      });
    });

    it('should return selectable attributes for "scatter" widget', () => {
      const selectableAttributes = getSelectableWidgetAttributes(widgetSelectionOfKey('scatter'), {
        x: attributes[0],
        y: attributes[1],
        breakByPoint: attributes[2],
        breakByColor: attributes[3],
      });

      selectableAttributes.forEach((attribute, index) => {
        expect(attribute.expression).toEqual(attributes[index].expression);
      });
    });

    it('should return selectable attributes for a "scattermap" widget', () => {
      const selectableAttributes = getSelectableWidgetAttributes(
        widgetSelectionOfKey('scattermap'),
        {
          geo: [attributes[0]],
        },
      );

      selectableAttributes.forEach((attribute, index) => {
        expect(attribute.expression).toEqual(attributes[index].expression);
      });
    });

    it('excludes calculated dimensions by default (e.g. for drilldown targets)', () => {
      const calcDim = attributeFactory.customFormula('Bucket', "IF([rev] > 1000, 'A', 'B')", {
        rev: DM.Commerce.Revenue,
      });

      const selectableAttributes = getSelectableWidgetAttributes(widgetSelectionOfKey('column'), {
        category: [calcDim, DM.Commerce.AgeRange],
        value: [],
      });

      expect(selectableAttributes).toHaveLength(1);
      expect(selectableAttributes[0].expression).toEqual(DM.Commerce.AgeRange.expression);
    });

    it('includes calculated dimensions when opted in (for cross-filtering)', () => {
      const calcDim = attributeFactory.customFormula('Bucket', "IF([rev] > 1000, 'A', 'B')", {
        rev: DM.Commerce.Revenue,
      });

      const selectableAttributes = getSelectableWidgetAttributes(
        widgetSelectionOfKey('column'),
        {
          category: [calcDim, DM.Commerce.AgeRange],
          value: [],
        },
        true,
      );

      expect(selectableAttributes).toHaveLength(2);
      expect(selectableAttributes.map((a) => a.expression)).toEqual([
        calcDim.expression,
        DM.Commerce.AgeRange.expression,
      ]);
    });

    it('excludes calculated dimensions for treemap/sunburst even when opted in', () => {
      const calcDim = attributeFactory.customFormula('Bucket', "IF([rev] > 1000, 'A', 'B')", {
        rev: DM.Commerce.Revenue,
      });

      // Treemap/sunburst selection is level-based and cannot represent a calculated dimension, so it
      // must never be selectable there — otherwise the widget registers a dead cross-filter handler.
      (['treemap', 'sunburst'] as const).forEach((widgetType) => {
        const selectableAttributes = getSelectableWidgetAttributes(
          widgetSelectionOfKey(widgetType),
          {
            category: [calcDim, DM.Commerce.AgeRange],
            value: [],
          },
          true,
        );

        expect(selectableAttributes).toHaveLength(1);
        expect(selectableAttributes[0].expression).toEqual(DM.Commerce.AgeRange.expression);
      });
    });

    it('should return selectable attributes for "sankey" widget', () => {
      const selectableAttributes = getSelectableWidgetAttributes(widgetSelectionOfKey('sankey'), {
        category: attributes.slice(0, 3),
        value: [measureFactory.sum(DM.Commerce.Revenue)],
      });

      expect(selectableAttributes).toHaveLength(3);
      selectableAttributes.forEach((attribute, index) => {
        expect(attribute.expression).toEqual(attributes[index].expression);
      });
    });
  });

  describe('getWidgetSelections()', () => {
    it('should return no selections for "custom" widget', () => {
      const selections = getWidgetSelections(PLUGIN_SELECTION, {}, []);
      expect(selections).toEqual([]);
    });

    it('should handle custom widget dataOptions with pivot grandTotals for selections', () => {
      const selections = getWidgetSelections(
        PLUGIN_SELECTION,
        {
          rows: [DM.Commerce.AgeRange],
          columns: [DM.Commerce.Gender],
          values: [],
          grandTotals: { rows: true, columns: true },
        },
        [],
      );
      expect(selections).toEqual([]);
    });

    it('should return no selections for "pivot" widget', () => {
      const selections = getWidgetSelections(widgetSelectionOfKey('pivot'), {}, []);
      expect(selections).toEqual([]);
    });

    it('should return selections for a "column" widget', () => {
      const dataOptions = {
        category: [DM.Commerce.AgeRange],
        value: [],
      };
      const points = [
        {
          entries: {
            category: [
              {
                attribute: DM.Commerce.AgeRange,
                value: '65+',
              },
            ],
          },
        },
      ] as DataPoint[];
      const selections = getWidgetSelections(widgetSelectionOfKey('column'), dataOptions, points);
      expect(selections[0].attribute.expression).toEqual(DM.Commerce.AgeRange.expression);
      expect(selections[0].values).toEqual(['65+']);
    });

    it('produces a cross-filter selection for a calculated-dimension data point', () => {
      const calcDim = attributeFactory.customFormula('Bucket', "IF([rev] > 1000, 'A', 'B')", {
        rev: DM.Commerce.Revenue,
      });
      const dataOptions = { category: [calcDim], value: [] };
      const points = [
        {
          entries: {
            category: [{ attribute: calcDim, value: 'A' }],
          },
        },
      ] as unknown as DataPoint[];

      const selections = getWidgetSelections(widgetSelectionOfKey('column'), dataOptions, points);
      expect(selections).toHaveLength(1);
      expect(selections[0].attribute.expression).toEqual(calcDim.expression);
      expect(selections[0].values).toEqual(['A']);
    });

    it('should keep datetime attributes with the same expression as separate selections by granularity', () => {
      const dataOptions = {
        category: [DM.Commerce.Date.Weeks, DM.Commerce.Date.Days],
        value: [measureFactory.sum(DM.Commerce.Revenue)],
      };
      const points = [
        {
          entries: {
            category: [
              {
                dataOption: DM.Commerce.Date.Weeks,
                attribute: DM.Commerce.Date.Weeks,
                value: '2023-01-01T00:00:00',
              },
              {
                dataOption: DM.Commerce.Date.Days,
                attribute: DM.Commerce.Date.Days,
                value: '2023-01-01T00:00:00',
              },
            ],
            value: [],
          },
        },
      ] as DataPoint[];

      const selections = getWidgetSelections(widgetSelectionOfKey('column'), dataOptions, points);

      expect(selections).toHaveLength(2);
      expect(selections[0].attribute).toEqual(DM.Commerce.Date.Weeks);
      expect(selections[0].values).toEqual(['2023-01-01T00:00:00']);
      expect(selections[1].attribute).toEqual(DM.Commerce.Date.Days);
      expect(selections[1].values).toEqual(['2023-01-01T00:00:00']);
    });

    it('should return selections for a "treemap" widget', () => {
      const dataOptions = {
        category: [DM.Commerce.AgeRange],
        value: [],
      };
      const points = [
        {
          entries: {
            category: [
              {
                attribute: DM.Commerce.AgeRange,
                value: '65+',
              },
            ],
          },
        },
      ] as DataPoint[];
      const selections = getWidgetSelections(widgetSelectionOfKey('treemap'), dataOptions, points);
      expect(selections[0].attribute.expression).toEqual(DM.Commerce.AgeRange.expression);
      expect(selections[0].values).toEqual(['65+']);
    });

    it('should return selections for "boxplot" widget', () => {
      const dataOptions = {
        category: [DM.Commerce.AgeRange],
        value: [],
      };
      const points = [
        {
          entries: {
            category: [
              {
                attribute: DM.Commerce.AgeRange,
                value: '65+',
              },
            ],
          },
        },
        {
          entries: {
            category: [
              {
                attribute: DM.Commerce.AgeRange,
                value: '0-18',
              },
            ],
          },
        },
      ] as BoxplotDataPoint[];
      const selections = getWidgetSelections(widgetSelectionOfKey('boxplot'), dataOptions, points);
      expect(selections[0].attribute.expression).toEqual(DM.Commerce.AgeRange.expression);
      expect(selections[0].values).toEqual(['65+', '0-18']);
    });

    it('should return selections for "scatter" widget', () => {
      const dataOptions = {
        x: DM.Commerce.AgeRange,
        y: DM.Commerce.Gender,
        breakByColor: DM.Commerce.Condition,
        breakByPoint: DM.Commerce.CategoryID,
      };
      const points = [
        {
          entries: {
            x: {
              attribute: DM.Commerce.AgeRange,
              value: '0-18',
            },
            y: {
              attribute: DM.Commerce.Gender,
              value: 'Male',
            },
            breakByPoint: {
              attribute: DM.Commerce.CategoryID,
              value: '1',
            },
            breakByColor: {
              attribute: DM.Commerce.Condition,
              value: 'New',
            },
          },
        },
      ] as ScatterDataPoint[];
      const selections = getWidgetSelections(widgetSelectionOfKey('scatter'), dataOptions, points);
      expect(selections[0].attribute.expression).toEqual(DM.Commerce.AgeRange.expression);
      expect(selections[0].values).toEqual(['0-18']);
      expect(selections[1].attribute.expression).toEqual(DM.Commerce.Gender.expression);
      expect(selections[1].values).toEqual(['Male']);
      expect(selections[2].attribute.expression).toEqual(DM.Commerce.CategoryID.expression);
      expect(selections[2].values).toEqual(['1']);
      expect(selections[3].attribute.expression).toEqual(DM.Commerce.Condition.expression);
      expect(selections[3].values).toEqual(['New']);
    });

    it('should return selections for "scattermap" widget', () => {
      const dataOptions = {
        geo: [DM.Country.Country],
        value: [],
      };
      const points = [
        {
          entries: {
            geo: [
              {
                attribute: DM.Country.Country,
                value: 'Ukraine',
              },
            ],
          },
        },
      ] as ScattermapDataPoint[];
      const selections = getWidgetSelections(
        widgetSelectionOfKey('scattermap'),
        dataOptions,
        points,
      );
      expect(selections[0].attribute.expression).toEqual(DM.Country.Country.expression);
      expect(selections[0].values).toEqual(['Ukraine']);
    });

    it('should return selections for "areamap" widget', () => {
      const dataOptions = {
        geo: [DM.Country.Country],
        value: [],
      };
      const points = [
        {
          entries: {
            geo: [
              {
                attribute: DM.Country.Country,
                value: 'USA',
              },
            ],
          },
        },
      ] as AreamapDataPoint[];
      const selections = getWidgetSelections(widgetSelectionOfKey('areamap'), dataOptions, points);
      expect(selections[0].attribute.expression).toEqual(DM.Country.Country.expression);
      expect(selections[0].values).toEqual(['USA']);
    });

    it('should return selections for "sankey" widget (node click)', () => {
      const dataOptions = {
        category: [DM.Commerce.Gender, DM.Commerce.AgeRange],
        value: [measureFactory.sum(DM.Commerce.Revenue)],
      };
      const points = [
        {
          entries: {
            category: [
              {
                attribute: DM.Commerce.Gender,
                value: 'Male',
                displayValue: 'Male',
              },
            ],
          },
        },
      ] as DataPoint[];
      const selections = getWidgetSelections(widgetSelectionOfKey('sankey'), dataOptions, points);
      expect(selections).toHaveLength(1);
      expect(selections[0].attribute.expression).toEqual(DM.Commerce.Gender.expression);
      expect(selections[0].values).toEqual(['Male']);
    });

    it('should return selections for "sankey" widget (link click)', () => {
      const dataOptions = {
        category: [DM.Commerce.Gender, DM.Commerce.AgeRange],
        value: [measureFactory.sum(DM.Commerce.Revenue)],
      };
      const points = [
        {
          entries: {
            category: [
              {
                attribute: DM.Commerce.Gender,
                value: 'Male',
                displayValue: 'Male',
              },
              {
                attribute: DM.Commerce.AgeRange,
                value: '19-24',
                displayValue: '19-24',
              },
            ],
          },
        },
      ] as DataPoint[];
      const selections = getWidgetSelections(widgetSelectionOfKey('sankey'), dataOptions, points);
      expect(selections).toHaveLength(2);
      expect(selections[0].attribute.expression).toEqual(DM.Commerce.Gender.expression);
      expect(selections[0].values).toEqual(['Male']);
      expect(selections[1].attribute.expression).toEqual(DM.Commerce.AgeRange.expression);
      expect(selections[1].values).toEqual(['19-24']);
    });

    it('should return selections for "calendar-heatmap" widget', () => {
      const dataOptions = {
        date: DM.Commerce.Date.Days,
        value: DM.Commerce.Revenue,
      };
      const points = [
        {
          entries: {
            date: {
              attribute: DM.Commerce.Date.Days,
              value: '2023-01-15',
              displayValue: 'Jan 15, 2023',
              dataOption: {} as DataPointEntry['dataOption'],
            },
            value: {
              attribute: DM.Commerce.Revenue,
              value: 1500,
              displayValue: '$1,500',
              dataOption: {} as DataPointEntry['dataOption'],
            },
          },
        },
        {
          entries: {
            date: {
              attribute: DM.Commerce.Date.Days,
              value: '2023-01-16',
              displayValue: 'Jan 16, 2023',
              dataOption: {} as DataPointEntry['dataOption'],
            },
            value: {
              attribute: DM.Commerce.Revenue,
              value: 2000,
              displayValue: '$2,000',
              dataOption: {} as DataPointEntry['dataOption'],
            },
          },
        },
      ] as CalendarHeatmapDataPoint[];
      const selections = getWidgetSelections(
        widgetSelectionOfKey('calendar-heatmap'),
        dataOptions,
        points,
      );
      expect(selections[0].attribute.expression).toEqual(DM.Commerce.Date.Days.expression);
      expect(selections[0].values).toEqual(['2023-01-15', '2023-01-16']);
      expect(selections[0].displayValues).toEqual(['Jan 15, 2023', 'Jan 16, 2023']);
    });
  });

  describe('selection from the declared slots', () => {
    const revenue = measureFactory.sum(DM.Commerce.Revenue);
    const calcDim = attributeFactory.customFormula('Bucket', "IF([rev] > 1000, 'A', 'B')", {
      rev: DM.Commerce.Revenue,
    });

    /** Metadata of a plugin, with or without a declared selection. */
    const pluginMetadata = (selection?: readonly string[]): WidgetMetadata => ({
      key: 'custom:test-plugin',
      displayName: 'Test plugin',
      abilities: PLUGIN_ABILITY_DEFAULTS,
      ...(selection && { dataPanel: { config: { selection } } }),
    });

    /** An attribute entry of a data point. */
    const entry = (attribute: Attribute, value: string) => ({
      attribute,
      dataOption: attribute,
      value,
      displayValue: value,
    });

    describe('selectable attributes', () => {
      /** One data options object holding a distinct attribute under every built-in slot name. */
      const everySlot = {
        category: [DM.Commerce.AgeRange, DM.Commerce.Gender],
        value: [revenue],
        breakBy: [DM.Commerce.Condition],
        x: DM.Commerce.CategoryID,
        y: DM.Category.Category,
        breakByPoint: DM.Country.Country,
        breakByColor: DM.Commerce.Condition,
        size: revenue,
        geo: [DM.Country.Country],
        details: [DM.Commerce.Condition],
        colorBy: revenue,
        color: [revenue],
        date: DM.Commerce.Date.Days,
        secondary: revenue,
        comparisonValue: revenue,
        columns: [DM.Commerce.Gender],
        rows: [DM.Commerce.AgeRange],
        values: [revenue],
      };

      it('pins the selectable attributes of every built-in type, in order', () => {
        // Drilldown takes the first selectable attribute as its initial dimension, so the order is
        // part of the contract. Text, narrative and filter declare no data panel, so they fall to
        // the rule for a type that declares no selection — every key holding a non-measure column,
        // a key holding one column alone included. They are never asked, having no data options of
        // their own.
        const matrix = BUILT_IN_KEYS.map((key) => {
          const attributes = getSelectableWidgetAttributes(widgetSelectionOfKey(key), everySlot);
          return `${key}: [${attributes.map(({ name }) => name).join(', ')}]`;
        }).join('\n');
        expect(matrix).toMatchInlineSnapshot(`
          "line: [Age Range, Gender]
          area: [Age Range, Gender]
          bar: [Age Range, Gender]
          column: [Age Range, Gender]
          polar: [Age Range, Gender]
          streamgraph: [Age Range, Gender]
          pie: [Age Range, Gender]
          funnel: [Age Range, Gender]
          treemap: [Age Range, Gender]
          sunburst: [Age Range, Gender]
          sankey: [Age Range, Gender]
          scatter: [Category ID, Category, Country, Condition]
          indicator: []
          kpi: [Age Range, Gender]
          boxplot: [Age Range, Gender]
          scattermap: [Country]
          areamap: [Country]
          calendar-heatmap: [Days]
          arearange: [Age Range, Gender]
          table: []
          pivot: [Age Range, Gender]
          text: [Age Range, Gender, Condition, Category ID, Category, Country, Condition, Country, Condition, Days, Gender, Age Range]
          narrative: [Age Range, Gender, Condition, Category ID, Category, Country, Condition, Country, Condition, Days, Gender, Age Range]
          filter: [Age Range, Gender, Condition, Category ID, Category, Country, Condition, Country, Condition, Days, Gender, Age Range]"
        `);
      });

      it('leaves out the measure items of a selection slot', () => {
        // Scatter's `y` accepts a measure too (`acceptsBoth`): a measure in it never selects.
        const attributes = getSelectableWidgetAttributes(widgetSelectionOfKey('scatter'), {
          x: DM.Commerce.AgeRange,
          y: revenue,
        });
        expect(attributes.map(({ expression }) => expression)).toEqual([
          DM.Commerce.AgeRange.expression,
        ]);
      });
    });

    it('selects only the non-measure entries of a selection slot', () => {
      // A measure entry carries a `measure` and no `attribute`, so it contributes no selection.
      const selections = getWidgetSelections(
        widgetSelectionOfKey('scatter'),
        { x: DM.Commerce.AgeRange, y: revenue },
        [
          {
            entries: {
              x: entry(DM.Commerce.AgeRange, '0-18'),
              y: { measure: revenue, dataOption: revenue, value: 100 },
            },
          },
        ],
      );
      expect(selections).toHaveLength(1);
      expect(selections[0].attribute.expression).toEqual(DM.Commerce.AgeRange.expression);
    });

    it('creates a selection for an area range point', () => {
      // An area range click created no filter before the selection slots were declared.
      const selections = getWidgetSelections(
        widgetSelectionOfKey('arearange'),
        { category: [DM.Commerce.AgeRange], value: [revenue] },
        [{ entries: { category: [entry(DM.Commerce.AgeRange, '65+')] } }],
      );
      expect(selections).toHaveLength(1);
      expect(selections[0].attribute.expression).toEqual(DM.Commerce.AgeRange.expression);
      expect(selections[0].values).toEqual(['65+']);
    });

    describe('KPI', () => {
      const kpiDataOptions = { value: revenue, category: DM.Commerce.Date.Months };
      const monthEntry = {
        attribute: DM.Commerce.Date.Months,
        dataOption: DM.Commerce.Date.Months,
        value: '2013-03-01T00:00:00',
        displayValue: 'Mar 2013',
      };
      const revenueEntry = { measure: revenue, dataOption: revenue, value: 100 };
      /**
       * A KPI point as the KPI chart reports it. The chart hands it to the connector as a
       * `DataPoint`, which `KpiDataPoint` (single entries rather than lists) isn't typed as.
       */
      const kpiPoint = (origin: KpiDataPoint['origin']): DataPoint => {
        const point: KpiDataPoint = {
          origin,
          entries: { value: revenueEntry, category: monthEntry },
        };
        return point as unknown as DataPoint;
      };

      it('selects the bucket of a sparkline point', () => {
        const selections = getWidgetSelections(widgetSelectionOfKey('kpi'), kpiDataOptions, [
          kpiPoint('sparkline'),
        ]);
        expect(selections).toHaveLength(1);
        expect(selections[0].attribute.expression).toEqual(DM.Commerce.Date.Months.expression);
        expect(selections[0].values).toEqual(['2013-03-01T00:00:00']);
      });

      it('selects nothing for the card as a whole, though it carries the headline bucket', () => {
        const selections = getWidgetSelections(widgetSelectionOfKey('kpi'), kpiDataOptions, [
          kpiPoint('card'),
        ]);
        expect(selections).toEqual([]);
      });

      it('has no selectable attribute without a category', () => {
        expect(
          getSelectableWidgetAttributes(widgetSelectionOfKey('kpi'), { value: revenue }, true),
        ).toEqual([]);
      });
    });

    it('reads a selection mode it does not know as "items"', () => {
      const selections = getWidgetSelections(
        { slots: ['category'], mode: 'fromTheFuture' as WidgetSelection['mode'] },
        { category: [DM.Commerce.AgeRange], value: [revenue] },
        [{ entries: { category: [entry(DM.Commerce.AgeRange, '65+')] } }],
      );
      expect(selections).toHaveLength(1);
      expect(selections[0].values).toEqual(['65+']);
    });

    describe("'hierarchyLevel' selection (treemap, sunburst)", () => {
      const levels = [DM.Commerce.AgeRange, DM.Commerce.Gender, DM.Commerce.Condition];
      const dataOptions = { category: levels, value: [revenue] };
      /** A point clicked at the given level: it carries one entry per level down to it. */
      const pointAtLevel = (categories: Attribute[]) => [
        {
          entries: { category: categories.map((attribute) => entry(attribute, 'x')) },
        },
      ];

      it('selects the clicked level and clears every other level', () => {
        const selections = getWidgetSelections(
          widgetSelectionOfKey('treemap'),
          dataOptions,
          pointAtLevel([levels[0], levels[1]]),
        );
        expect(selections.map(({ attribute, values }) => [attribute.expression, values])).toEqual([
          [levels[0].expression, []],
          [levels[1].expression, ['x']],
          [levels[2].expression, []],
        ]);
      });

      it('selects nothing when the clicked level is a calculated dimension', () => {
        const selections = getWidgetSelections(
          widgetSelectionOfKey('sunburst'),
          { category: [DM.Commerce.AgeRange, calcDim], value: [revenue] },
          pointAtLevel([DM.Commerce.AgeRange, calcDim]),
        );
        expect(selections).toEqual([]);
      });

      it('skips a calculated dimension at another level', () => {
        const selections = getWidgetSelections(
          widgetSelectionOfKey('treemap'),
          { category: [calcDim, DM.Commerce.AgeRange], value: [revenue] },
          pointAtLevel([calcDim, DM.Commerce.AgeRange]),
        );
        // The clicked level selects its value: a cleared `AgeRange` (`values: []`) is not what the
        // click means, so the values are part of the assertion.
        expect(selections.map(({ attribute, values }) => [attribute.expression, values])).toEqual([
          [DM.Commerce.AgeRange.expression, ['x']],
        ]);
      });

      it('contributes nothing for a point with no entry in the selection slot', () => {
        const selections = getWidgetSelections(widgetSelectionOfKey('treemap'), dataOptions, [
          { entries: {} },
        ]);
        expect(selections).toEqual([]);
      });
    });

    describe("'identifyingPath' selection (pivot)", () => {
      const dataOptions = {
        rows: [DM.Commerce.AgeRange, DM.Commerce.Gender],
        columns: [DM.Commerce.Condition],
        values: [revenue],
      };
      const rows = [entry(DM.Commerce.AgeRange, '0-18'), entry(DM.Commerce.Gender, 'Male')];
      const columns = [entry(DM.Commerce.Condition, 'New')];
      const cell = (overrides: Partial<PivotTableDataPoint>): PivotTableDataPoint[] =>
        [
          {
            isDataCell: true,
            isCaptionCell: false,
            isTotalCell: false,
            entries: { rows, columns },
            ...overrides,
          },
        ] as PivotTableDataPoint[];
      const selectionsOf = (points: PivotTableDataPoint[]) =>
        getWidgetSelections(widgetSelectionOfKey('pivot'), dataOptions, points).map(
          ({ attribute, values }) => [attribute.expression, values],
        );

      it('contributes nothing for a point outside the data grid', () => {
        expect(selectionsOf(cell({ isDataCell: false }))).toEqual([]);
      });

      it('contributes nothing for a total cell', () => {
        expect(selectionsOf(cell({ isTotalCell: true }))).toEqual([]);
      });

      it('selects the deepest row and column entry of a cell with no measure entry', () => {
        expect(selectionsOf(cell({}))).toEqual([
          [DM.Commerce.Gender.expression, ['Male']],
          [DM.Commerce.Condition.expression, ['New']],
        ]);
      });

      it('selects every row and column entry of a cell with a measure entry', () => {
        const values = [{ measure: revenue, dataOption: revenue, value: 100 }];
        expect(selectionsOf(cell({ entries: { rows, columns, values } }))).toEqual([
          [DM.Commerce.AgeRange.expression, ['0-18']],
          [DM.Commerce.Gender.expression, ['Male']],
          [DM.Commerce.Condition.expression, ['New']],
        ]);
      });

      describe('with a calculated dimension', () => {
        const values = [{ measure: revenue, dataOption: revenue, value: 100 }];
        const calcDimRows = [entry(calcDim, 'A'), entry(DM.Commerce.Gender, 'Male')];

        it('selects nothing for a cell with a measure entry whose rows hold one', () => {
          expect(selectionsOf(cell({ entries: { rows: calcDimRows, columns, values } }))).toEqual(
            [],
          );
        });

        it('selects nothing for a cell with a measure entry whose columns hold one', () => {
          expect(
            selectionsOf(cell({ entries: { rows, columns: [entry(calcDim, 'A')], values } })),
          ).toEqual([]);
        });

        it('selects nothing for a header cell whose deepest entry is one', () => {
          expect(
            selectionsOf(
              cell({
                entries: { rows: [entry(DM.Commerce.AgeRange, '0-18'), entry(calcDim, 'A')] },
              }),
            ),
          ).toEqual([]);
        });

        it('selects a header cell whose calculated dimension is only an outer level', () => {
          // A header cell is identified by its deepest entry, so an outer calculated dimension is
          // not part of the selection.
          expect(selectionsOf(cell({ entries: { rows: calcDimRows } }))).toEqual([
            [DM.Commerce.Gender.expression, ['Male']],
          ]);
        });
      });
    });

    describe('plugins', () => {
      const dataOptions = {
        rows: [DM.Commerce.AgeRange],
        columns: [DM.Commerce.Gender],
        values: [revenue],
      };

      it('gives a plugin that declares selection exactly those slots, in order', () => {
        const selection = widgetSelectionOfMetadata(pluginMetadata(['columns', 'rows']));
        expect(
          getSelectableWidgetAttributes(selection, dataOptions).map(({ expression }) => expression),
        ).toEqual([DM.Commerce.Gender.expression, DM.Commerce.AgeRange.expression]);
      });

      it('gives a plugin that declares none every key holding a non-measure column', () => {
        const selection = widgetSelectionOfMetadata(pluginMetadata());
        expect(
          getSelectableWidgetAttributes(selection, dataOptions).map(({ expression }) => expression),
        ).toEqual([DM.Commerce.AgeRange.expression, DM.Commerce.Gender.expression]);
      });

      it('reads a key of a plugin that declares none that holds one column, not a list', () => {
        // The key of a `cardinality: 'single'` slot holds its one item directly, not in a list
        // (`widget-metadata/data-options-mapping.ts`, `toSlotValue`), and the default rule is
        // stated over every data options key holding a non-measure column.
        const selection = widgetSelectionOfMetadata(pluginMetadata());
        const singleSlotDataOptions = { region: DM.Commerce.AgeRange, value: [revenue] };
        const points = [{ entries: { region: entry(DM.Commerce.AgeRange, '0-18') } }];
        expect(
          getSelectableWidgetAttributes(selection, singleSlotDataOptions).map(
            ({ expression }) => expression,
          ),
        ).toEqual([DM.Commerce.AgeRange.expression]);
        expect(
          getWidgetSelections(selection, singleSlotDataOptions, points).map(
            ({ attribute, values }) => [attribute.expression, values],
          ),
        ).toEqual([[DM.Commerce.AgeRange.expression, ['0-18']]]);
      });

      it('skips a setting whose `column` is not an object instead of throwing', () => {
        // A plugin that declares no selection has every data options key passed to the measure
        // check, which unwraps `column` and reads `'aggregation' in column` — a read that throws
        // on a non-object. One such setting must not take down slot discovery for the widget.
        const selection = widgetSelectionOfMetadata(pluginMetadata());
        const withOddSetting = { ...dataOptions, grandTotals: { column: null } };
        expect(
          getSelectableWidgetAttributes(selection, withOddSetting).map(
            ({ expression }) => expression,
          ),
        ).toEqual([DM.Commerce.AgeRange.expression, DM.Commerce.Gender.expression]);
      });

      it('gives an unregistered custom widget type no selection slots, and so no selections', () => {
        // A `custom:` key the registry does not hold resolves to no metadata, so it gets no
        // selection slots — not the rule for a type that declares none. Nothing in a dashboard
        // asks it for a selection either: it resolves to `UNKNOWN_WIDGET_ABILITIES`, which
        // declares no interactions.
        const emptyRegistry: WidgetMetadataLookup = { get: () => undefined };
        const selection = widgetSelectionOfKey('custom:unregistered-plugin', emptyRegistry);
        const points = [{ entries: { rows: [entry(DM.Commerce.AgeRange, '0-18')] } }];
        expect(getSelectableWidgetAttributes(selection, dataOptions)).toEqual([]);
        expect(getWidgetSelections(selection, dataOptions, points)).toEqual([]);
      });
    });
  });
});
