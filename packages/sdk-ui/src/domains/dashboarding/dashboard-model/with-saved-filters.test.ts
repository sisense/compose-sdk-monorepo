import { filterFactory } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { extractWidgetFilters } from '@/domains/widgets/components/widget-by-id/translate-widget-filters.js';
import type { Panel, PanelItem } from '@/domains/widgets/components/widget-by-id/types';

import { withSavedFilters, withSavedFiltersPanel } from './with-saved-filters.js';

const savedItem = (
  column: string,
  filter: Record<string, unknown>,
  extra: Partial<PanelItem> = {},
): PanelItem => ({
  jaql: {
    table: 'Commerce',
    column,
    dim: `[Commerce.${column}]`,
    datatype: 'text',
    title: column,
    filter,
  },
  instanceid: `saved-${column}`,
  ...extra,
});

const withoutDatasource = ({ jaql: { datasource, ...jaql }, ...item }: PanelItem): PanelItem => {
  void datasource;
  return { ...item, jaql };
};

/** The filter items the writer writes for the filters loading reads from saved items. */
const writtenAsLoaded = (items: PanelItem[]): PanelItem[] =>
  extractWidgetFilters([{ name: 'filters', items }]).map((filter) => filter.jaql() as PanelItem);

const gender = savedItem('Gender', { members: ['Male'] }, { disabled: true });
const condition = savedItem('Condition', { members: ['New'] });
const ageRange = savedItem('Age Range', { members: ['0-18'] });

describe('withSavedFilters', () => {
  it('writes the saved panel as saved when the model holds every filter unchanged', () => {
    const saved = [condition, gender, ageRange];

    expect(withSavedFilters(saved)(writtenAsLoaded(saved))).toEqual(saved);
  });

  it('keeps a saved disabled filter in its saved place among the others', () => {
    const saved = [condition, gender, ageRange];
    const brand = filterFactory.members(DM.Brand.Brand, ['Apple']).jaql() as PanelItem;

    expect(withSavedFilters(saved)([...writtenAsLoaded(saved), brand])).toEqual([
      condition,
      gender,
      ageRange,
      brand,
    ]);
  });

  it('keeps a saved filter loading cannot read', () => {
    const unreadable = { jaql: { dim: '[Commerce.Gender]' }, instanceid: 'odd' } as PanelItem;

    expect(withSavedFilters([unreadable])([])).toEqual([unreadable]);
  });

  it('drops a saved filter the model cleared', () => {
    expect(withSavedFilters([condition, ageRange])(writtenAsLoaded([ageRange]))).toEqual([
      ageRange,
    ]);
  });

  it('replaces a disabled filter on a field a filter is added on, whatever its date level', () => {
    const date = (level: string, filter: Record<string, unknown>) => ({
      dim: '[Commerce.Date]',
      datatype: 'datetime',
      level,
      title: 'Date',
      filter,
    });
    const disabledMonths = {
      jaql: date('months', { members: ['2013-01-01T00:00:00'] }),
      instanceid: 'saved-date',
      disabled: true,
    } as PanelItem;
    const years = { jaql: date('years', { members: ['2014-01-01T00:00:00'] }) } as PanelItem;

    expect(
      withSavedFilters([disabledMonths, condition])([...writtenAsLoaded([condition]), years]),
    ).toEqual([{ ...disabledMonths, jaql: years.jaql, disabled: false }, condition]);
  });

  it('leaves a disabled filter on a field whose enabled filter is edited', () => {
    const conditionDisabled = { ...condition, instanceid: 'disabled', disabled: true };
    const used = filterFactory.members(DM.Commerce.Condition, ['Used']).jaql() as PanelItem;

    expect(withSavedFilters([condition, conditionDisabled])([used])).toEqual([
      { ...condition, jaql: { ...condition.jaql, filter: { members: ['Used'] } } },
      conditionDisabled,
    ]);
  });

  it('writes an edited filter with a background filter so it loads back as edited', () => {
    const withBackground = savedItem('Condition', {
      members: ['New'],
      filter: { members: ['New', 'Used'] },
    });
    const [, background] = writtenAsLoaded([withBackground]);
    const used = filterFactory.members(DM.Commerce.Condition, ['Used']).jaql() as PanelItem;

    const [edited] = withSavedFilters([withBackground])([used, background]);

    expect(writtenAsLoaded([edited])).toEqual([used, background].map(withoutDatasource));
  });

  it('matches each written filter to one saved filter only', () => {
    const twin = { ...condition, instanceid: 'twin' };

    expect(withSavedFilters([condition, twin])(writtenAsLoaded([condition]))).toEqual([condition]);
  });
});

describe('withSavedFiltersPanel', () => {
  const rows: Panel = { name: 'rows', items: [] };

  it('adds a filters panel for saved filters the writer wrote none for', () => {
    expect(withSavedFiltersPanel([gender])([rows])).toEqual([
      rows,
      { name: 'filters', items: [gender] },
    ]);
  });

  it('adds no filters panel when nothing is left', () => {
    expect(withSavedFiltersPanel([condition])([rows])).toEqual([rows]);
  });

  it('overlays the written filters panel in its place', () => {
    const panels = [{ name: 'filters', items: writtenAsLoaded([condition]) }, rows];

    expect(withSavedFiltersPanel([condition, gender])(panels)).toEqual([
      { name: 'filters', items: [condition, gender] },
      rows,
    ]);
  });
});
