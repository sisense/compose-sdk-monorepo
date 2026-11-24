/**
 * Round-trip tests for the panels a widget gets back when the SDK rebuilds it (e.g. on
 * duplicate): DTO → widget model → DTO, with the dashboard-level partial DTO snapshot
 * re-attached the same way the add/duplicate write path does it.
 *
 * The rebuilt panels must keep what the model does not hold (disabled items, Fusion item keys,
 * the drill chain, member colour flags, custom panel names), while everything the model holds
 * still follows the current props.
 */
import cloneDeep from 'lodash-es/cloneDeep';
import { describe, expect, it, vi } from 'vitest';

import type { JumpToDashboardConfigForPivot } from '@/domains/dashboarding/hooks/jtd/jtd-types';
import type { CartesianChartDataOptions } from '@/domains/visualizations/core/chart-data-options/types';
import type {
  DatetimeMask,
  Panel,
  PanelItem,
  WidgetDto,
} from '@/domains/widgets/components/widget-by-id/types';
import {
  fromWidgetDto,
  toWidgetDto,
} from '@/domains/widgets/widget-model/widget-model-translator/widget-model-translator.js';
import type { WidgetModel } from '@/domains/widgets/widget-model/widget-model.js';
import type { GenericDataOptions } from '@/types';

import { sampleEcommerceDashboard } from './__mocks__/sample-ecommerce-dashboard.js';
import {
  jumpToDashboardConfigFromWidgetDto,
  translateWidgetsOptions,
  withDashboardWidgetContext,
} from './translate-dashboard-utils.js';

const BAR_WIDGET_OID = '6560ce3b6f1df500326a06a5';

const baseWidget = (): WidgetDto => {
  const widget = sampleEcommerceDashboard.widgets?.find((w) => w.oid === BAR_WIDGET_OID);
  if (!widget) throw new Error('No bar widget in the sample dashboard');
  return cloneDeep(widget);
};

const widgetWith = (overrides: Partial<WidgetDto>, panels: Panel[]): WidgetDto => {
  const widget = baseWidget();
  return {
    ...widget,
    ...overrides,
    metadata: { ...widget.metadata, panels: [...panels, { name: 'filters', items: [] }] },
  };
};

/**
 * Rebuilds a widget's DTO the way the add/duplicate write path does.
 *
 * @param original - The widget DTO as loaded from Fusion
 * @param editModel - Optional edit applied to the widget model, standing in for changed props
 * @returns The rebuilt DTO
 */
const rebuild = (
  original: WidgetDto,
  editModel: (model: WidgetModel) => WidgetModel = (model) => model,
): WidgetDto => {
  const options = translateWidgetsOptions([original])[original.oid];
  const model = editModel(fromWidgetDto(cloneDeep(original)));
  return withDashboardWidgetContext({ options })(toWidgetDto(model));
};

/** Rebuilds a widget's DTO with no snapshot, as `stateApi.addWidget` does. */
const rebuildWithoutSnapshot = (original: WidgetDto): WidgetDto =>
  withDashboardWidgetContext({})(toWidgetDto(fromWidgetDto(cloneDeep(original))));

const panelOf = (widget: WidgetDto, name: string): Panel => {
  const panel = widget.metadata.panels.find((p) => p.name === name);
  if (!panel) throw new Error(`No panel ${name}`);
  return panel;
};

const editDataOptions =
  <T extends object>(edit: (dataOptions: T) => T) =>
  (model: WidgetModel): WidgetModel => ({
    ...model,
    dataOptions: edit(model.dataOptions as T),
  });

// JAQL in the shape the SDK writes it (no `table` / `column`), so a round trip compares equal.
const jaqlShapes = {
  ageRange: {
    dim: '[Commerce.Age Range]',
    datatype: 'text',
    title: 'Age Range',
  },
  country: {
    dim: '[Country.Country]',
    datatype: 'text',
    title: 'Country',
  },
  gender: { dim: '[Commerce.Gender]', datatype: 'text', title: 'Gender' },
  revenue: {
    dim: '[Commerce.Revenue]',
    datatype: 'numeric',
    agg: 'sum',
    title: 'Total Revenue',
  },
  cost: {
    dim: '[Commerce.Cost]',
    datatype: 'numeric',
    agg: 'sum',
    title: 'Total Cost',
  },
  quantity: {
    dim: '[Commerce.Quantity]',
    datatype: 'numeric',
    agg: 'sum',
    title: 'Total Quantity',
  },
  months: {
    dim: '[Commerce.Date (Calendar)]',
    datatype: 'datetime',
    level: 'months',
    title: 'Months in Date',
  },
  monthsOfCalculated: {
    type: 'calculated_dimension',
    formula: 'AddMonths([A1],[B2])',
    context: {
      '[A1]': { dim: '[Commerce.Date (Calendar)]', datatype: 'datetime', title: 'Date' },
      '[B2]': { dim: '[Commerce.Quantity]', datatype: 'numeric', title: 'Quantity' },
    },
    datatype: 'datetime',
    level: 'months',
    title: 'Months in Shifted Date',
  },
};
const jaql = jaqlShapes as unknown as Record<keyof typeof jaqlShapes, PanelItem['jaql']>;

const breakByMembers = {
  Male: { color: '#ff0000', colored: true, isHandPickedColor: true },
  Female: { color: '#00cee6', colored: true, isHandPickedColor: false },
  'a%46b': { color: '#111111', colored: true, isHandPickedColor: false },
  Unspecified: { color: '#222222', colored: true },
};

const cartesianPanels = (): Panel[] => [
  {
    name: 'categories',
    items: [
      {
        jaql: jaql.ageRange,
        instanceid: 'CAT-1',
        field: { id: '[Commerce.Age Range]', index: 0 },
        handlers: [{ name: 'h' }],
      },
    ],
  },
  {
    name: 'values',
    items: [
      { jaql: jaql.revenue, instanceid: 'VAL-1' },
      { jaql: jaql.cost, instanceid: 'VAL-2', disabled: true },
      { jaql: jaql.quantity, instanceid: 'VAL-3' },
    ],
  },
  {
    name: 'break by',
    items: [
      { jaql: jaql.gender, instanceid: 'BRK-1', format: { members: cloneDeep(breakByMembers) } },
    ],
  },
];

const cartesianWidget = (): WidgetDto =>
  widgetWith({ type: 'chart/column', subtype: 'column/classic' }, cartesianPanels());

describe('widget panels round trip', () => {
  describe('cartesian', () => {
    it('keeps disabled items, Fusion item keys and member colours of an unchanged chart', () => {
      const rebuilt = rebuild(cartesianWidget());

      expect(rebuilt.metadata.panels.map((p) => p.name)).toEqual([
        'categories',
        'values',
        'break by',
        'filters',
      ]);
      expect(panelOf(rebuilt, 'categories').items[0]).toMatchObject({
        instanceid: 'CAT-1',
        field: { id: '[Commerce.Age Range]', index: 0 },
        handlers: [{ name: 'h' }],
      });
      expect(
        panelOf(rebuilt, 'values').items.map((item) => [item.instanceid, item.disabled]),
      ).toEqual([
        ['VAL-1', undefined],
        ['VAL-2', true],
        ['VAL-3', undefined],
      ]);
      const breakBy = panelOf(rebuilt, 'break by').items[0];
      expect(breakBy.instanceid).toBe('BRK-1');
      expect(breakBy.format?.members).toEqual(breakByMembers);
    });

    it('writes a changed member colour as hand-picked and keeps the others as saved', () => {
      const rebuilt = rebuild(
        cartesianWidget(),
        editDataOptions<CartesianChartDataOptions>((dataOptions) => ({
          ...dataOptions,
          seriesToColorMap: { ...dataOptions.seriesToColorMap, Female: '#123456' },
        })),
      );

      expect(panelOf(rebuilt, 'break by').items[0].format?.members).toEqual({
        ...breakByMembers,
        Female: { color: '#123456', colored: true, isHandPickedColor: true },
      });
    });

    it('follows the model when one item changes and keeps the keys of the others', () => {
      const rebuilt = rebuild(
        cartesianWidget(),
        editDataOptions<CartesianChartDataOptions>((dataOptions) => ({
          ...dataOptions,
          value: [
            dataOptions.value[1],
            dataOptions.category[0],
          ] as CartesianChartDataOptions['value'],
        })),
      );

      const values = panelOf(rebuilt, 'values').items;
      // The disabled Cost was saved after Revenue, which the model dropped: no saved item before
      // it is written, so it goes first.
      expect(values.map((item) => item.jaql.title)).toEqual([
        'Total Cost',
        'Total Quantity',
        'Age Range',
      ]);
      expect(values.map((item) => item.instanceid)).toEqual(['VAL-2', 'VAL-3', undefined]);
      expect(panelOf(rebuilt, 'categories').items[0].instanceid).toBe('CAT-1');
      expect(panelOf(rebuilt, 'break by').items[0].format?.members).toEqual(breakByMembers);
    });

    it('keeps the drill chain of a drilled item with the model item as its root', () => {
      const through = { jaql: { ...jaql.ageRange, filter: { members: ['25-34'] } } };
      const drilled: PanelItem = {
        jaql: jaql.country,
        instanceid: 'DRILL-TOP',
        through: through,
        parent: { jaql: jaql.ageRange, instanceid: 'DRILL-ROOT' },
      };
      const widget = widgetWith({ type: 'chart/column', subtype: 'column/classic' }, [
        { name: 'categories', items: [drilled] },
        { name: 'values', items: [{ jaql: jaql.revenue }] },
        { name: 'break by', items: [] },
      ]);

      const item = panelOf(rebuild(widget), 'categories').items[0];

      expect(item.jaql).toEqual(jaql.country);
      expect(item.instanceid).toBe('DRILL-TOP');
      expect(item.through).toEqual(through);
      expect(item.parent?.instanceid).toBe('DRILL-ROOT');
      expect(item.parent?.jaql).toMatchObject({ dim: '[Commerce.Age Range]', title: 'Age Range' });
      expect(item.parent?.parent).toBeUndefined();
    });

    it('writes what it writes today when there is no snapshot', () => {
      const rebuilt = rebuildWithoutSnapshot(cartesianWidget());

      expect(panelOf(rebuilt, 'values').items).toHaveLength(2);
      expect(panelOf(rebuilt, 'values').items.some((item) => item.instanceid)).toBe(false);
      expect(rebuilt.metadata.panels).toEqual(
        toWidgetDto(fromWidgetDto(cartesianWidget())).metadata.panels,
      );
    });
  });

  describe('saved panels the writer does not emit', () => {
    const allItems = (widget: WidgetDto): PanelItem[] =>
      widget.metadata.panels.flatMap((panel) => panel.items);

    it('does not duplicate a pie size panel that loading read into the value', () => {
      const pie = widgetWith({ type: 'chart/pie', subtype: 'pie/classic' }, [
        { name: 'categories', items: [{ jaql: jaql.ageRange }] },
        { name: 'values', items: [{ jaql: jaql.revenue }] },
        {
          name: 'size',
          items: [
            { jaql: jaql.quantity, instanceid: 'PIE-SIZE' },
            { jaql: jaql.cost, instanceid: 'PIE-OFF', disabled: true },
          ],
        },
      ]);

      const rebuilt = rebuild(pie);

      expect(rebuilt.metadata.panels.map((p) => p.name)).toEqual([
        'categories',
        'values',
        'size',
        'filters',
      ]);
      expect(allItems(rebuilt).filter((item) => item.jaql.title === 'Total Quantity')).toHaveLength(
        1,
      );
      expect(panelOf(rebuilt, 'size').items.map((item) => item.instanceid)).toEqual(['PIE-OFF']);
    });

    it('does not duplicate a treemap values panel that loading read into the value', () => {
      const treemap = widgetWith({ type: 'treemap', subtype: 'treemap', style: {} }, [
        { name: 'categories', items: [{ jaql: jaql.ageRange }] },
        { name: 'size', items: [{ jaql: jaql.revenue }] },
        { name: 'color', items: [] },
        { name: 'values', items: [{ jaql: jaql.quantity, instanceid: 'TREE-VAL' }] },
      ]);

      const rebuilt = rebuild(treemap);

      expect(allItems(rebuilt).filter((item) => item.jaql.title === 'Total Quantity')).toHaveLength(
        1,
      );
      expect(panelOf(rebuilt, 'values').items).toEqual([]);
    });

    it('writes a saved panel that loading did not read whole', () => {
      const legacy: Panel = {
        name: 'legacy',
        items: [
          { jaql: jaql.country, instanceid: 'LEG-1' },
          { jaql: jaql.cost, instanceid: 'LEG-2', disabled: true },
        ],
      };
      const column = widgetWith({ type: 'chart/column', subtype: 'column/classic' }, [
        ...cartesianPanels(),
        legacy,
      ]);

      const rebuilt = rebuild(column);

      expect(rebuilt.metadata.panels.map((p) => p.name)).toEqual([
        'categories',
        'values',
        'break by',
        'legacy',
        'filters',
      ]);
      expect(panelOf(rebuilt, 'legacy')).toEqual(legacy);
    });
  });

  describe('widget type', () => {
    it('applies a snapshot saved under a type alias (pivot → pivot2)', () => {
      const legacyPivot = widgetWith({ type: 'pivot', subtype: 'pivot', style: {} }, [
        { name: 'rows', items: [{ jaql: jaql.gender, instanceid: 'ROW-1', panel: 'rows' }] },
        { name: 'columns', items: [] },
        { name: 'values', items: [{ jaql: jaql.cost, instanceid: 'VAL-1', panel: 'measures' }] },
      ]);

      const rebuilt = rebuild(legacyPivot);

      expect(rebuilt.type).toBe('pivot2');
      expect(panelOf(rebuilt, 'rows').items[0].instanceid).toBe('ROW-1');
      expect(panelOf(rebuilt, 'values').items[0].instanceid).toBe('VAL-1');
    });

    it('applies a snapshot saved under a type alias (tablewidgetagg → tablewidget)', () => {
      const legacyTable = widgetWith(
        { type: 'tablewidgetagg', subtype: 'tablewidgetagg', style: {} },
        [
          {
            name: 'columns',
            items: [
              { jaql: jaql.ageRange, instanceid: 'COL-1' },
              { jaql: jaql.cost, instanceid: 'COL-OFF', disabled: true },
            ],
          },
        ],
      );

      const rebuilt = rebuild(legacyTable);

      expect(rebuilt.type).toBe('tablewidget');
      expect(panelOf(rebuilt, 'columns').items.map((item) => item.instanceid)).toEqual([
        'COL-1',
        'COL-OFF',
      ]);
    });

    it('applies a snapshot of a plugin to the same plugin type', () => {
      const plugin = widgetWith({ type: 'myPlugin', subtype: 'myPlugin', style: {} }, [
        { name: 'break by', items: [{ jaql: jaql.gender, instanceid: 'P-1' }] },
      ]);

      const rebuilt = rebuild(plugin);

      expect(rebuilt.type).toBe('myPlugin');
      expect(rebuilt.metadata.panels).toEqual(plugin.metadata.panels);
    });

    it('ignores a snapshot saved with another widget type', () => {
      const lineWidget = widgetWith({ type: 'chart/line', subtype: 'line/basic' }, [
        { name: 'x-axis', items: [{ jaql: jaql.ageRange, instanceid: 'LINE-X' }] },
        {
          name: 'values',
          items: [
            { jaql: jaql.revenue, instanceid: 'LINE-VAL' },
            { jaql: jaql.cost, instanceid: 'LINE-OFF', disabled: true },
          ],
        },
        { name: 'break by', items: [] },
      ]);
      const pieWidget = widgetWith({ type: 'chart/pie', subtype: 'pie/classic' }, [
        { name: 'categories', items: [{ jaql: jaql.ageRange }] },
        { name: 'values', items: [{ jaql: jaql.revenue }] },
      ]);
      const options = translateWidgetsOptions([lineWidget])[lineWidget.oid];
      const pieDto = toWidgetDto(fromWidgetDto(cloneDeep(pieWidget)));

      expect(withDashboardWidgetContext({ options })(pieDto).metadata.panels).toEqual(
        pieDto.metadata.panels,
      );
    });
  });

  describe('pivot with JTD', () => {
    const pivotWidget = (): WidgetDto => ({
      ...widgetWith({ type: 'pivot2', subtype: 'pivot2', style: {} }, [
        {
          name: 'rows',
          items: [
            { jaql: jaql.gender, instanceid: 'ROW-GENDER', panel: 'rows' },
            { jaql: jaql.country, instanceid: 'ROW-COUNTRY', panel: 'rows', disabled: true },
          ],
        },
        { name: 'columns', items: [] },
        {
          name: 'values',
          items: [{ jaql: jaql.cost, instanceid: 'VAL-COST', panel: 'measures' }],
        },
      ]),
      drillToDashboardConfig: {
        drillToDashboardRightMenuCaption: 'Jump to ',
        drillToDashboardNavigateType: 2,
        drillToDashboardNavigateTypePivot: 2,
        displayToolbarRow: true,
        displayFilterPane: true,
        modalWindowMeasurement: '%',
        dashboardIds: [
          {
            oid: 'target-dashboard',
            id: 'target-dashboard',
            caption: 'Target',
            pivotDimensions: ['ROW-GENDER'],
          },
        ],
        enabled: true,
        version: '1',
      } as unknown as WidgetDto['drillToDashboardConfig'],
    });

    it('points the JTD target at the saved instanceid and keeps disabled rows in place', () => {
      const original = pivotWidget();
      const options = translateWidgetsOptions([original])[original.oid];
      expect((options.jtdConfig as JumpToDashboardConfigForPivot).targets).toBeInstanceOf(Map);

      const rebuilt = withDashboardWidgetContext({ options })(
        toWidgetDto(fromWidgetDto(cloneDeep(original))),
      );

      const dashboardIds = rebuilt.drillToDashboardConfig?.dashboardIds ?? [];
      expect(dashboardIds).toHaveLength(1);
      expect((dashboardIds[0] as { pivotDimensions?: string[] }).pivotDimensions).toEqual([
        'ROW-GENDER',
      ]);
      expect(panelOf(rebuilt, 'rows').items.map((item) => item.instanceid)).toEqual([
        'ROW-GENDER',
        'ROW-COUNTRY',
      ]);
      expect(panelOf(rebuilt, 'rows').items[1].disabled).toBe(true);
      expect(panelOf(rebuilt, 'values').items[0].instanceid).toBe('VAL-COST');

      const reread = jumpToDashboardConfigFromWidgetDto(rebuilt) as JumpToDashboardConfigForPivot;
      expect([...reread.targets.values()][0][0].caption).toBe('Target');
    });
  });

  describe('pivot with JTD and a disabled row before the target', () => {
    it('resolves the JTD target to the enabled row, not the disabled one kept before it', () => {
      const original: WidgetDto = {
        ...widgetWith({ type: 'pivot2', subtype: 'pivot2', style: {} }, [
          {
            name: 'rows',
            items: [
              { jaql: jaql.gender, instanceid: 'ROW-GENDER-OFF', panel: 'rows', disabled: true },
              { jaql: jaql.country, instanceid: 'ROW-COUNTRY-OFF', panel: 'rows', disabled: true },
              { jaql: jaql.gender, instanceid: 'ROW-GENDER', panel: 'rows' },
            ],
          },
          { name: 'columns', items: [] },
          { name: 'values', items: [{ jaql: jaql.cost, instanceid: 'VAL-COST' }] },
        ]),
        drillToDashboardConfig: {
          drillToDashboardNavigateTypePivot: 2,
          dashboardIds: [
            {
              oid: 'target-dashboard',
              id: 'target-dashboard',
              caption: 'Target',
              pivotDimensions: ['ROW-GENDER'],
            },
          ],
          enabled: true,
          version: '1',
        } as unknown as WidgetDto['drillToDashboardConfig'],
      };

      const rebuilt = rebuild(original);

      expect(
        panelOf(rebuilt, 'rows').items.map((item) => [item.instanceid, item.disabled]),
      ).toEqual([
        ['ROW-GENDER-OFF', true],
        ['ROW-COUNTRY-OFF', true],
        ['ROW-GENDER', undefined],
      ]);
      expect(
        (rebuilt.drillToDashboardConfig?.dashboardIds ?? []).map(
          (target) => (target as { pivotDimensions?: string[] }).pivotDimensions,
        ),
      ).toEqual([['ROW-GENDER']]);
      const reread = jumpToDashboardConfigFromWidgetDto(rebuilt) as JumpToDashboardConfigForPivot;
      expect([...reread.targets.values()].map((targets) => targets[0].caption)).toEqual(['Target']);
    });

    it('keeps a JTD target saved on a disabled row that has no enabled twin', () => {
      const target = (id: string, pivotDimensions: string[]) => ({
        oid: id,
        id,
        caption: id,
        pivotDimensions,
      });
      const original: WidgetDto = {
        ...widgetWith({ type: 'pivot2', subtype: 'pivot2', style: {} }, [
          {
            name: 'rows',
            items: [
              { jaql: jaql.gender, instanceid: 'G', panel: 'rows' },
              { jaql: jaql.country, instanceid: 'C-OFF', panel: 'rows', disabled: true },
            ],
          },
          { name: 'columns', items: [] },
          { name: 'values', items: [{ jaql: jaql.cost, instanceid: 'VAL-COST' }] },
        ]),
        drillToDashboardConfig: {
          drillToDashboardNavigateTypePivot: 2,
          dashboardIds: [target('country-target', ['C-OFF']), target('gender-target', ['G'])],
          enabled: true,
          version: '1',
        } as unknown as WidgetDto['drillToDashboardConfig'],
      };

      const rebuilt = rebuild(original);

      expect(
        panelOf(rebuilt, 'rows').items.map((item) => [item.instanceid, item.disabled]),
      ).toEqual([
        ['G', undefined],
        ['C-OFF', true],
      ]);
      const pivotDimensionsById = Object.fromEntries(
        (rebuilt.drillToDashboardConfig?.dashboardIds ?? []).map((saved) => {
          const { oid, pivotDimensions } = saved as { oid: string; pivotDimensions?: string[] };
          return [oid, pivotDimensions];
        }),
      );
      expect(pivotDimensionsById).toEqual({
        'country-target': ['C-OFF'],
        'gender-target': ['G'],
      });
    });
  });

  describe('date items', () => {
    // A date mask as Fusion saves it: an entry for every level and the flag that says the user
    // never changed it. The model holds only the current level's entry.
    const savedMask = {
      isdefault: true,
      years: 'yyyy',
      quarters: 'yyyy Q',
      months: 'MM/yyyy',
      weeks: 'ww yyyy',
      days: 'shortDate',
      minutes: 'HH:mm',
      seconds: 'HH:mm:ss',
      type: 'date',
    };
    const dateItem = (dateJaql: PanelItem['jaql']): PanelItem => ({
      jaql: dateJaql,
      instanceid: 'DATE-1',
      format: { mask: cloneDeep(savedMask) as DatetimeMask },
    });
    const dateChart = (dateJaql: PanelItem['jaql']): WidgetDto =>
      widgetWith({ type: 'chart/column', subtype: 'column/classic' }, [
        { name: 'categories', items: [dateItem(dateJaql)] },
        { name: 'values', items: [{ jaql: jaql.revenue, instanceid: 'VAL-1' }] },
        { name: 'break by', items: [] },
      ]);
    const maskOf = (widget: WidgetDto, panelName: string) =>
      panelOf(widget, panelName).items[0].format?.mask;

    it('keeps every level of a saved mask on an unchanged date column', () => {
      expect(maskOf(rebuild(dateChart(jaql.months)), 'categories')).toEqual(savedMask);
    });

    it('keeps every level of a saved mask on a datetime calculated dimension', () => {
      expect(maskOf(rebuild(dateChart(jaql.monthsOfCalculated)), 'categories')).toEqual(savedMask);
    });

    it('keeps every level of a saved mask on a pivot row', () => {
      const pivot = widgetWith({ type: 'pivot2', subtype: 'pivot2', style: {} }, [
        { name: 'rows', items: [{ ...dateItem(jaql.months), panel: 'rows' }] },
        { name: 'columns', items: [] },
        {
          name: 'values',
          items: [{ jaql: jaql.revenue, instanceid: 'VAL-1', panel: 'measures' }],
        },
      ]);

      expect(maskOf(rebuild(pivot), 'rows')).toEqual(savedMask);
    });

    it('writes a changed date format for the current level only, with isdefault false', () => {
      const rebuilt = rebuild(
        dateChart(jaql.months),
        editDataOptions<CartesianChartDataOptions>((dataOptions) => ({
          ...dataOptions,
          category: [
            { ...dataOptions.category[0], dateFormat: 'MMM yy' },
          ] as CartesianChartDataOptions['category'],
        })),
      );

      expect(maskOf(rebuilt, 'categories')).toEqual({
        ...savedMask,
        months: 'MMM yy',
        isdefault: false,
      });
    });

    it('writes the current level alone when there is no snapshot, as today', () => {
      expect(maskOf(rebuildWithoutSnapshot(dateChart(jaql.months)), 'categories')).toEqual({
        months: 'MM/yyyy',
      });
    });
  });

  describe('pivot field numbering', () => {
    it('keeps a sort by measure: field is numbered across rows, columns and values', () => {
      const sortDetails = { dir: 'desc', field: 2, measurePath: {} };
      const pivot = widgetWith({ type: 'pivot2', subtype: 'pivot2', style: {} }, [
        {
          name: 'rows',
          items: [
            {
              jaql: jaql.gender,
              instanceid: 'ROW-1',
              field: { id: '[Commerce.Gender]', index: 0 },
              handlers: [{ name: 'h' }],
              panel: 'rows',
            },
          ],
        },
        {
          name: 'columns',
          items: [
            {
              jaql: jaql.ageRange,
              instanceid: 'COL-1',
              field: { id: '[Commerce.Age Range]', index: 1 },
              panel: 'columns',
            },
          ],
        },
        {
          name: 'values',
          items: [
            {
              jaql: { ...jaql.cost, sortDetails } as PanelItem['jaql'],
              instanceid: 'VAL-1',
              field: { id: '[Commerce.Cost]', index: 2 },
              panel: 'measures',
            },
          ],
        },
      ]);
      const rowsSortOf = (widget: WidgetDto) =>
        (fromWidgetDto(cloneDeep(widget)).dataOptions as { rows: { sortType?: unknown }[] }).rows[0]
          .sortType;

      const rebuilt = rebuild(pivot);

      expect(rowsSortOf(rebuilt)).toEqual(rowsSortOf(pivot));
      expect(rowsSortOf(rebuilt)).toMatchObject({ by: { valuesIndex: 0 } });
      const row = panelOf(rebuilt, 'rows').items[0];
      // Fusion numbers `field` across rows, then columns, then values, and reads
      // `sortDetails.field` against that numbering.
      expect(row.field).toEqual({ id: '[Commerce.Gender]', index: 0 });
      expect(row.instanceid).toBe('ROW-1');
      expect(row.handlers).toEqual([{ name: 'h' }]);
      expect(panelOf(rebuilt, 'columns').items[0].field).toEqual({
        id: '[Commerce.Age Range]',
        index: 1,
      });
      const value = panelOf(rebuilt, 'values').items[0];
      expect(value).toMatchObject({
        instanceid: 'VAL-1',
        field: { id: '[Commerce.Cost]_sum', index: 2 },
      });
      expect(value.jaql).toMatchObject({
        sort: 'desc',
        sortDetails: { dir: 'desc', field: 2, initialized: true, sortingLastDimension: true },
      });
    });
  });

  describe('pivot field numbering with a disabled value', () => {
    it('renumbers over the merged panels, so a restored disabled item keeps the sort valid', () => {
      const sortDetails = { dir: 'asc', field: 3, measurePath: {} };
      const pivot = widgetWith({ type: 'pivot2', subtype: 'pivot2', style: {} }, [
        {
          name: 'rows',
          items: [
            {
              jaql: jaql.gender,
              field: { id: '[Commerce.Gender]', index: 1 },
              panel: 'rows',
            },
          ],
        },
        { name: 'columns', items: [] },
        {
          name: 'values',
          items: [
            {
              jaql: jaql.quantity,
              instanceid: 'VAL-OFF',
              field: { id: '[Commerce.Quantity]', index: 0 },
              disabled: true,
              panel: 'measures',
            },
            {
              jaql: { ...jaql.cost, sortDetails } as PanelItem['jaql'],
              instanceid: 'VAL-1',
              field: { id: '[Commerce.Cost]', index: 3 },
              panel: 'measures',
            },
          ],
        },
      ]);
      const rowsSortOf = (widget: WidgetDto) =>
        (fromWidgetDto(cloneDeep(widget)).dataOptions as { rows: { sortType?: unknown }[] }).rows[0]
          .sortType;

      const rebuilt = rebuild(pivot);

      // One numbering over every item the merge produced, the restored disabled one counted,
      // in Fusion's rows → columns → values order.
      const fieldIndexes = rebuilt.metadata.panels
        .flatMap((panel) => panel.items)
        .flatMap((item) => (item.field ? [item.field.index] : []));
      expect(fieldIndexes).toEqual([0, 1, 2]);
      expect(
        panelOf(rebuilt, 'values').items.map((item) => [item.instanceid, item.disabled]),
      ).toEqual([
        ['VAL-OFF', true],
        ['VAL-1', undefined],
      ]);
      const value = panelOf(rebuilt, 'values').items[1];
      // The writer numbered the sorted value 1 (no disabled item yet); putting the disabled
      // item back moved it to 2, and the sort reference moved with it.
      expect(value.field).toEqual({ id: '[Commerce.Cost]_sum', index: 2 });
      expect(value.jaql).toMatchObject({ sort: 'asc', sortDetails: { dir: 'asc', field: 2 } });
      expect(rowsSortOf(rebuilt)).toEqual(rowsSortOf(pivot));
      expect(rowsSortOf(rebuilt)).toMatchObject({ by: { valuesIndex: 0 } });
    });
  });

  describe('pivot field numbering with a disabled row', () => {
    it('re-keys measurePath when the merged pass shifts the column numbering', () => {
      const sortDetails = { dir: 'asc', field: 3, measurePath: { 2: 'Male' } };
      const pivot = widgetWith({ type: 'pivot2', subtype: 'pivot2', style: {} }, [
        {
          name: 'rows',
          items: [
            {
              jaql: jaql.gender,
              instanceid: 'ROW-OFF',
              field: { id: '[Commerce.Gender]', index: 0 },
              disabled: true,
              panel: 'rows',
            },
            {
              jaql: jaql.country,
              instanceid: 'ROW-1',
              field: { id: '[Country.Country]', index: 1 },
              panel: 'rows',
            },
          ],
        },
        {
          name: 'columns',
          items: [
            {
              jaql: jaql.ageRange,
              instanceid: 'COL-1',
              field: { id: '[Commerce.Age Range]', index: 2 },
              panel: 'columns',
            },
          ],
        },
        {
          name: 'values',
          items: [
            {
              jaql: { ...jaql.cost, sortDetails } as PanelItem['jaql'],
              instanceid: 'VAL-1',
              field: { id: '[Commerce.Cost]', index: 3 },
              panel: 'measures',
            },
          ],
        },
      ]);

      const rebuilt = rebuild(pivot);

      // The writer saw one row, so it numbered the column 1; putting the disabled row back
      // moved the column to 2, and every `measurePath` key names a column item.
      expect(
        panelOf(rebuilt, 'rows').items.map((item) => [item.instanceid, item.disabled]),
      ).toEqual([
        ['ROW-OFF', true],
        ['ROW-1', undefined],
      ]);
      const columnIndex = panelOf(rebuilt, 'columns').items[0].field?.index;
      expect(columnIndex).toBe(2);
      const value = panelOf(rebuilt, 'values').items[0];
      expect(value.jaql).toMatchObject({
        sort: 'asc',
        sortDetails: {
          dir: 'asc',
          field: 3,
          sortingLastDimension: true,
          measurePath: { [columnIndex as number]: 'Male' },
        },
      });
    });

    it('leaves the sort of a restored disabled row alone: its reference is not the writer’s', () => {
      const pivot = widgetWith({ type: 'pivot2', subtype: 'pivot2', style: {} }, [
        {
          name: 'rows',
          items: [
            {
              jaql: {
                ...jaql.gender,
                sort: 'desc',
                sortDetails: { dir: 'desc', field: 0, initialized: true },
              } as unknown as PanelItem['jaql'],
              instanceid: 'ROW-OFF',
              field: { id: '[Commerce.Gender]', index: 0 },
              disabled: true,
              panel: 'rows',
            },
            {
              jaql: jaql.country,
              instanceid: 'ROW-1',
              field: { id: '[Country.Country]', index: 1 },
              panel: 'rows',
            },
          ],
        },
        { name: 'columns', items: [] },
        {
          name: 'values',
          items: [
            {
              jaql: jaql.cost,
              instanceid: 'VAL-1',
              field: { id: '[Commerce.Cost]', index: 2 },
              panel: 'measures',
            },
          ],
        },
      ]);

      const rebuilt = rebuild(pivot);

      // The overlay restores a disabled item without `field`, so its `sortDetails.field` is
      // still Fusion's own numbering, not the one the writer gave the enabled items. It is
      // left as saved rather than read against the writer's map.
      const disabledRow = panelOf(rebuilt, 'rows').items[0];
      expect(disabledRow.instanceid).toBe('ROW-OFF');
      expect(disabledRow.jaql).toMatchObject({
        sort: 'desc',
        sortDetails: { dir: 'desc', field: 0, initialized: true },
      });
    });
  });

  describe('plugin', () => {
    const pluginPanels = (): Panel[] => [
      { name: 'category', items: [{ jaql: jaql.ageRange, instanceid: 'P-CAT' }] },
      {
        name: 'break by',
        items: [
          { jaql: jaql.gender, instanceid: 'P-BRK' },
          { jaql: jaql.country, instanceid: 'P-BRK-OFF', disabled: true },
        ],
      },
      {
        name: 'value',
        items: [
          {
            jaql: jaql.revenue,
            instanceid: 'P-VAL',
            panel: 'measures',
            format: {
              members: {
                Male: { color: '#ff0000', isHandPickedColor: true },
                Female: { color: '#00cee6', isHandPickedColor: false },
              },
            },
          },
        ],
      },
      { name: 'details', items: [] },
    ];
    const pluginWidget = (panels: Panel[] = pluginPanels()): WidgetDto =>
      widgetWith({ type: 'myPlugin', subtype: 'myPlugin', style: {} }, panels);

    it('writes the same panels for an unchanged plugin widget', () => {
      const original = pluginWidget();

      expect(rebuild(original).metadata.panels).toEqual(original.metadata.panels);
    });

    it('follows the model in a changed slot, keeps saved names and appends new keys', () => {
      const rebuilt = rebuild(
        pluginWidget(),
        editDataOptions<GenericDataOptions>((dataOptions) => ({
          ...dataOptions,
          breakBy: [...dataOptions.breakBy, ...dataOptions.value],
          extra: dataOptions.category,
        })),
      );

      expect(rebuilt.metadata.panels.map((p) => p.name)).toEqual([
        'category',
        'break by',
        'value',
        'details',
        'extra',
        'filters',
      ]);
      expect(
        panelOf(rebuilt, 'break by').items.map((item) => [item.jaql.title, item.instanceid]),
      ).toEqual([
        ['Gender', 'P-BRK'],
        ['Country', 'P-BRK-OFF'],
        ['Total Revenue', undefined],
      ]);
      expect(panelOf(rebuilt, 'value')).toEqual(pluginPanels()[2]);
    });

    it('keeps the drill chain of a drilled plugin item', () => {
      const panels = pluginPanels();
      panels[0] = {
        name: 'category',
        items: [
          {
            jaql: jaql.country,
            instanceid: 'P-DRILL',
            through: { jaql: { ...jaql.ageRange, filter: { members: ['65+'] } } } as PanelItem,
            parent: { jaql: jaql.ageRange, instanceid: 'P-CAT' },
          },
        ],
      };

      const item = panelOf(rebuild(pluginWidget(panels)), 'category').items[0];

      expect(item.jaql).toEqual(jaql.country);
      expect(item.instanceid).toBe('P-DRILL');
      expect(item.parent?.instanceid).toBe('P-CAT');
      expect(item.parent?.jaql).toMatchObject({ dim: '[Commerce.Age Range]' });
    });

    it('matches the panel with the exact name in a camelCase collision and keeps the other as saved', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const panelA: Panel = { name: 'break by', items: [{ jaql: jaql.gender, instanceid: 'A' }] };
      const panelB: Panel = { name: 'breakBy', items: [{ jaql: jaql.country, instanceid: 'B' }] };

      const rebuilt = rebuild(pluginWidget([panelA, panelB]));

      expect(rebuilt.metadata.panels.map((p) => p.name)).toEqual([
        'breakBy',
        'break by',
        'filters',
      ]);
      expect(panelOf(rebuilt, 'break by')).toEqual(panelA);
      expect(panelOf(rebuilt, 'breakBy').items.map((item) => item.instanceid)).toEqual(['B']);
      expect(warn).toHaveBeenCalledTimes(1);
      warn.mockRestore();
    });

    it('renames a non-camelCase panel when there is no snapshot, as today', () => {
      const rebuilt = rebuildWithoutSnapshot(pluginWidget());

      expect(rebuilt.metadata.panels.map((p) => p.name)).toEqual([
        'category',
        'breakBy',
        'value',
        'details',
        'filters',
      ]);
    });
  });

  describe('KPI saved with fewer panels', () => {
    it('writes the KPI panel list in writer order and keeps the saved disabled item', () => {
      const widget = widgetWith({ type: 'kpi', subtype: 'kpi/standard', style: {} }, [
        {
          name: 'value',
          items: [
            { jaql: jaql.revenue, instanceid: 'KPI-VAL' },
            { jaql: jaql.cost, instanceid: 'KPI-OFF', disabled: true },
          ],
        },
      ]);

      const rebuilt = rebuild(widget);

      expect(rebuilt.metadata.panels.map((p) => p.name)).toEqual([
        'value',
        'category',
        'target',
        'comparisonValue',
        'filters',
      ]);
      expect(panelOf(rebuilt, 'value').items.map((item) => item.instanceid)).toEqual([
        'KPI-VAL',
        'KPI-OFF',
      ]);
    });
  });
});
