import { createAttribute, filterFactory } from '@sisense/sdk-data';
import type { Filter } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { translateWidgetsOptions } from '@/domains/dashboarding/dashboard-model/translate-dashboard-utils.js';
import type {
  WidgetsOptions,
  WidgetsPanelLayout,
} from '@/domains/dashboarding/dashboard-model/types.js';
import type { WidgetDto } from '@/domains/widgets/components/widget-by-id/types';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import {
  isCreatedByCrossFiltering,
  planSelectionFilterWidgets,
  type SelectionFilterWidgetChange,
  type SelectionFilterWidgetCreate,
  type SelectionFilterWidgetUpdate,
} from './selection-filter-widgets.js';

const otherSourceRegion = createAttribute({
  name: 'Region',
  type: 'text-attribute',
  expression: '[Stores.Region]',
  dataSource: { title: 'Sample Retail', live: false },
});

const MARK = { partialDtoOptions: { style: { createdByCrossFiltering: true } } };

const layoutOf = (...widgetIds: string[]): WidgetsPanelLayout => ({
  columns: [
    {
      widthPercentage: 100,
      rows: widgetIds.map((widgetId) => ({
        cells: [{ widgetId, widthPercentage: 100, height: 100 }],
      })),
    },
  ],
});

const filterWidget = (id: string, props: Partial<WidgetProps> = {}): WidgetProps =>
  ({
    id,
    widgetType: 'filter',
    dataSource: DM.DataSource,
    attribute: DM.Commerce.AgeRange,
    filterType: 'members',
    ...props,
  } as WidgetProps);

const chart: WidgetProps = {
  id: 'chart',
  widgetType: 'chart',
  chartType: 'column',
  dataOptions: { category: [DM.Commerce.Gender], value: [] },
};

let nextId = 0;
const plan = ({
  widgets = [chart],
  widgetsOptions = {},
  layout = layoutOf(...widgets.map((widget) => widget.id)),
  filters,
  writtenGuids = filters.map((filter) => filter.config.guid),
  defaultDataSource,
}: {
  widgets?: WidgetProps[];
  widgetsOptions?: WidgetsOptions;
  layout?: WidgetsPanelLayout;
  filters: Filter[];
  writtenGuids?: string[];
  defaultDataSource?: string;
}): SelectionFilterWidgetChange[] =>
  planSelectionFilterWidgets({
    widgets,
    widgetsOptions,
    layout,
    filters,
    writtenGuids: new Set(writtenGuids),
    defaultDataSource,
    createId: () => `new-${++nextId}`,
  });

const asCreate = (change: SelectionFilterWidgetChange | undefined): SelectionFilterWidgetCreate => {
  if (change?.kind !== 'create') throw new Error('Expected a create');
  return change;
};

const asUpdate = (change: SelectionFilterWidgetChange | undefined): SelectionFilterWidgetUpdate => {
  if (change?.kind !== 'update') throw new Error('Expected an update');
  return change;
};

const expressionsOf = (dimensions: { attribute: { expression: string } }[] | undefined) =>
  (dimensions ?? []).map((dimension) => dimension.attribute.expression);

describe('isCreatedByCrossFiltering', () => {
  it('reads the mark from the style the widget is saved with', () => {
    expect(isCreatedByCrossFiltering({ fw: MARK }, 'fw')).toBe(true);
  });

  it('reads the mark of a filter widget loaded from its saved form', () => {
    const saved = {
      oid: 'fw',
      type: 'filter',
      subtype: 'filter',
      metadata: { panels: [] },
      style: { createdByCrossFiltering: true, filterType: 'members' },
    } as unknown as WidgetDto;

    expect(isCreatedByCrossFiltering(translateWidgetsOptions([saved]), 'fw')).toBe(true);
  });

  it.each([
    ['no options', {}],
    ['no style', { fw: { partialDtoOptions: {} } }],
    [
      'a mark that is not exactly true',
      { fw: { partialDtoOptions: { style: { createdByCrossFiltering: 'true' } } } },
    ],
  ])('is false for %s', (_, widgetsOptions) => {
    expect(isCreatedByCrossFiltering(widgetsOptions, 'fw')).toBe(false);
  });
});

describe('planSelectionFilterWidgets', () => {
  it('creates a marked List filter widget when there is none', () => {
    const selection = filterFactory.members(DM.Commerce.Gender, ['Female']);

    const changes = plan({ filters: [selection] });

    expect(changes).toHaveLength(1);
    const create = asCreate(changes[0]);
    expect(create.widget).toMatchObject({
      widgetType: 'filter',
      title: '',
      // A new filter widget, as Add to dashboard makes it: no title bar in view mode.
      showTitleInViewMode: false,
      filterType: 'members',
      attribute: { expression: DM.Commerce.Gender.expression },
      dataSource: { title: DM.DataSource },
    });
    expect(create.widget.id).toMatch(/^new-/);
    expect(create.widgetOptions.partialDtoOptions?.style).toEqual({
      createdByCrossFiltering: true,
    });
    expect(create.widgetOptions.filtersOptions?.ignoreFilters?.all).toBe(true);
  });

  it('adds the dimension to the first marked filter widget in layout order', () => {
    const selection = filterFactory.members(DM.Commerce.Gender, ['Female']);
    const widgets = [
      filterWidget('unmarked', { attribute: DM.Commerce.Condition }),
      filterWidget('second-marked', { attribute: DM.Category.Category }),
      filterWidget('first-marked', { attribute: DM.Commerce.AgeRange }),
      chart,
    ];

    const changes = plan({
      widgets,
      widgetsOptions: { 'first-marked': MARK, 'second-marked': MARK },
      layout: layoutOf('unmarked', 'first-marked', 'chart', 'second-marked'),
      filters: [selection],
    });

    expect(changes).toHaveLength(1);
    const update = asUpdate(changes[0]);
    expect(update.widgetId).toBe('first-marked');
    expect(expressionsOf(update.delta.dimensions)).toEqual([
      DM.Commerce.AgeRange.expression,
      DM.Commerce.Gender.expression,
    ]);
    expect(update.delta.dimensions?.[1]).toMatchObject({ filterType: 'members' });
  });

  it('never extends a filter widget without the mark', () => {
    const selection = filterFactory.members(DM.Commerce.Gender, ['Female']);

    const changes = plan({
      widgets: [filterWidget('unmarked'), chart],
      filters: [selection],
    });

    expect(changes.map((change) => change.kind)).toEqual(['create']);
  });

  it('does not count a marked widget outside the layout', () => {
    const selection = filterFactory.members(DM.Commerce.Gender, ['Female']);

    const changes = plan({
      widgets: [filterWidget('hidden'), chart],
      widgetsOptions: { hidden: MARK },
      layout: layoutOf('chart'),
      filters: [selection],
    });

    expect(changes.map((change) => change.kind)).toEqual(['create']);
  });

  it('skips a filter a filter widget dimension already shows', () => {
    const selection = filterFactory.members(DM.Commerce.Gender, ['Female']);

    expect(
      plan({
        widgets: [filterWidget('fw', { attribute: DM.Commerce.Gender }), chart],
        filters: [selection],
      }),
    ).toEqual([]);
  });

  it('skips a filter a filter widget dimension follows under another type', () => {
    const selection = filterFactory.members(DM.Commerce.Gender, ['Female']);

    expect(
      plan({
        widgets: [
          filterWidget('fw', { attribute: DM.Commerce.Gender, filterType: 'condition' }),
          chart,
        ],
        filters: [selection],
      }),
    ).toEqual([]);
  });

  it('skips a filter shown by one dimension of a widget with several', () => {
    const selection = filterFactory.members(DM.Commerce.Gender, ['Female']);

    expect(
      plan({
        widgets: [
          filterWidget('fw', {
            dimensions: [
              { attribute: DM.Commerce.AgeRange, filterType: 'members' },
              { attribute: DM.Commerce.Gender, filterType: 'members' },
            ],
          }),
          chart,
        ],
        filters: [selection],
      }),
    ).toEqual([]);
  });

  it('skips an include-all filter', () => {
    const cleared = filterFactory.members(DM.Commerce.Gender, []);

    expect(plan({ filters: [cleared] })).toEqual([]);
  });

  it('skips a filter the selection did not write', () => {
    const selection = filterFactory.members(DM.Commerce.Gender, ['Female']);
    const existing = filterFactory.members(DM.Commerce.AgeRange, ['35-44']);

    const changes = plan({
      filters: [existing, selection],
      writtenGuids: [selection.config.guid],
    });

    expect(changes).toHaveLength(1);
    const create = asCreate(changes[0]);
    expect(create.widget).toMatchObject({
      attribute: { expression: DM.Commerce.Gender.expression },
    });
    // A one-dimension widget is a labelled row too, as a reload reads one without a title bar.
    expect(
      expressionsOf(
        (create.widget as { dimensions?: { attribute: { expression: string } }[] }).dimensions,
      ),
    ).toEqual([DM.Commerce.Gender.expression]);
  });

  it('skips a filter that would need a confirmation to convert', () => {
    const custom = filterFactory.customFilter(DM.Commerce.Gender, {
      custom: true,
      isAdvanced: true,
      members: ['a'],
    });

    expect(plan({ filters: [custom] })).toEqual([]);
  });

  it('makes one change per data source', () => {
    const gender = filterFactory.members(DM.Commerce.Gender, ['Female']);
    const region = filterFactory.members(otherSourceRegion, ['West']);

    const changes = plan({ filters: [gender, region] });

    expect(changes).toHaveLength(2);
    const [first, second] = changes.map(asCreate);
    expect(first.widget).toMatchObject({
      attribute: { expression: DM.Commerce.Gender.expression },
      dataSource: { title: DM.DataSource },
    });
    expect(second.widget).toMatchObject({
      attribute: { expression: otherSourceRegion.expression },
      dataSource: { title: 'Sample Retail' },
    });
    expect(first.widget.id).not.toBe(second.widget.id);
  });

  it('extends only the marked widget of the same data source', () => {
    const region = filterFactory.members(otherSourceRegion, ['West']);

    const changes = plan({
      widgets: [filterWidget('marked-commerce'), chart],
      widgetsOptions: { 'marked-commerce': MARK },
      filters: [region],
    });

    expect(changes.map((change) => change.kind)).toEqual(['create']);
  });

  it('matches a marked widget without a data source of its own through the dashboard one', () => {
    const selection = filterFactory.members(DM.Commerce.Gender, ['Female']);
    const marked = filterWidget('marked', { dataSource: undefined });

    expect(
      plan({
        widgets: [marked, chart],
        widgetsOptions: { marked: MARK },
        filters: [selection],
        defaultDataSource: DM.DataSource,
      }).map((change) => change.kind),
    ).toEqual(['update']);
  });

  it('puts several new dimensions of one data source in the list of one new widget', () => {
    const gender = filterFactory.members(DM.Commerce.Gender, ['Female']);
    const ageRange = filterFactory.members(DM.Commerce.AgeRange, ['35-44']);

    const changes = plan({ filters: [gender, ageRange] });

    expect(changes).toHaveLength(1);
    const create = asCreate(changes[0]);
    expect(create.widget).toMatchObject({
      attribute: { expression: DM.Commerce.Gender.expression },
    });
    expect(
      expressionsOf(
        (create.widget as { dimensions?: { attribute: { expression: string } }[] }).dimensions,
      ),
    ).toEqual([DM.Commerce.Gender.expression, DM.Commerce.AgeRange.expression]);
  });

  it('carries the background filter of a selection as a dimension filter', () => {
    const background = filterFactory.members(DM.Commerce.Gender, ['Female', 'Male']);
    const selection = filterFactory.members(DM.Commerce.Gender, ['Female'], {
      backgroundFilter: background,
    });

    const create = asCreate(plan({ filters: [selection] })[0]);
    const { dimensionFilters } = create.widget as { dimensionFilters?: Filter[] };

    expect(dimensionFilters).toHaveLength(1);
    expect(dimensionFilters?.[0].attribute.expression).toBe(DM.Commerce.Gender.expression);
  });

  it('appends the dimension filters of new dimensions to those of the marked widget', () => {
    const kept = filterFactory.members(DM.Commerce.AgeRange, ['35-44']);
    const background = filterFactory.members(DM.Commerce.Gender, ['Female', 'Male']);
    const selection = filterFactory.members(DM.Commerce.Gender, ['Female'], {
      backgroundFilter: background,
    });

    const update = asUpdate(
      plan({
        widgets: [filterWidget('marked', { dimensionFilters: [kept] }), chart],
        widgetsOptions: { marked: MARK },
        filters: [selection],
      })[0],
    );

    expect(update.delta.dimensionFilters).toHaveLength(2);
    expect(update.delta.dimensionFilters?.[0]).toBe(kept);
  });

  it('changes nothing when the selection wrote nothing new', () => {
    expect(plan({ filters: [], writtenGuids: [] })).toEqual([]);
  });
});

describe('planSelectionFilterWidgets — a locked marked widget', () => {
  const selection = filterFactory.members(DM.Commerce.Gender, ['Female'], { guid: 'f-gender' });
  const ageFilter = (locked: boolean) =>
    filterFactory.members(DM.Commerce.AgeRange, ['19-24'], { guid: 'f-age', locked });
  const categoryFilter = (locked: boolean) =>
    filterFactory.members(DM.Category.Category, ['Cell Phones'], { guid: 'f-category', locked });
  const markedLinkedTo = (filterId: string) => ({
    ...MARK,
    filterWidgetOptions: { filterId },
  });
  const ageWidget = filterWidget('age', { attribute: DM.Commerce.AgeRange });
  const categoryWidget = filterWidget('category', { attribute: DM.Category.Category });

  it('is never extended: a new marked widget is created', () => {
    const changes = plan({
      widgets: [ageWidget, chart],
      widgetsOptions: { age: markedLinkedTo('f-age') },
      filters: [ageFilter(true), selection],
      writtenGuids: ['f-gender'],
    });

    expect(changes.map((change) => change.kind)).toEqual(['create']);
    expect(asCreate(changes[0]).widget).toMatchObject({
      attribute: { expression: DM.Commerce.Gender.expression },
    });
  });

  it('gives way to the first marked widget that is not locked', () => {
    const changes = plan({
      widgets: [ageWidget, categoryWidget, chart],
      widgetsOptions: { age: markedLinkedTo('f-age'), category: markedLinkedTo('f-category') },
      filters: [ageFilter(true), categoryFilter(false), selection],
      writtenGuids: ['f-gender'],
    });

    expect(asUpdate(changes[0]).widgetId).toBe('category');
  });

  it('makes a new widget when every marked widget is locked', () => {
    const changes = plan({
      widgets: [ageWidget, categoryWidget, chart],
      widgetsOptions: { age: markedLinkedTo('f-age'), category: markedLinkedTo('f-category') },
      filters: [ageFilter(true), categoryFilter(true), selection],
      writtenGuids: ['f-gender'],
    });

    expect(changes.map((change) => change.kind)).toEqual(['create']);
  });

  it('still extends a partly locked marked widget', () => {
    const both = filterWidget('both', {
      attribute: DM.Commerce.AgeRange,
      dimensions: [{ attribute: DM.Commerce.AgeRange }, { attribute: DM.Category.Category }],
    });

    const changes = plan({
      widgets: [both, chart],
      widgetsOptions: { both: MARK },
      filters: [ageFilter(true), categoryFilter(false), selection],
      writtenGuids: ['f-gender'],
    });

    expect(asUpdate(changes[0]).widgetId).toBe('both');
  });
});
