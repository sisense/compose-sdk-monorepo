import { filterFactory } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { WidgetsPanelColumnLayout } from '@/domains/dashboarding/dashboard-model';
import {
  dashboardReducer,
  UseDashboardModelActionType,
  UseDashboardModelActionTypeInternal,
} from '@/domains/dashboarding/dashboard-model';

import {
  createDashboardWithLayout,
  createMinimalDashboardModel,
  createWidgetModel,
} from '../../__test-helpers__/create-dashboard-model.js';

describe('dashboardReducer', () => {
  const baseModel = createMinimalDashboardModel();

  describe('DASHBOARD_INIT', () => {
    it('should merge payload into state', () => {
      const payload = {
        ...baseModel,
        title: 'Initialized Dashboard',
        oid: 'new-oid',
      };

      const result = dashboardReducer(null, {
        type: UseDashboardModelActionTypeInternal.DASHBOARD_INIT,
        payload,
      });

      expect(result).toEqual(payload);
    });
  });

  describe('FILTERS_UPDATE', () => {
    it('should update filters', () => {
      const newFilters = [filterFactory.members(DM.Commerce.Date, ['01/01/2021'])];

      const result = dashboardReducer(baseModel, {
        type: UseDashboardModelActionType.FILTERS_UPDATE,
        payload: newFilters,
      });

      expect(result).toEqual({ ...baseModel, filters: newFilters });
    });
  });

  describe('UPDATE_WIDGET', () => {
    it('sets title on the target widget, leaving other widgets untouched', () => {
      const widget1 = createWidgetModel('w1');
      const widget2 = createWidgetModel('w2');
      const model = { ...baseModel, widgets: [widget1, widget2] };

      const result = dashboardReducer(model, {
        type: UseDashboardModelActionType.UPDATE_WIDGET,
        payload: { widgetOid: 'w2', update: { title: 'Updated Title' } },
      });

      expect(result?.widgets).toHaveLength(2);
      expect(result?.widgets[0]).toBe(widget1);
      expect(result?.widgets[1]).toEqual({ ...widget2, title: 'Updated Title' });
    });

    it("replaces the target widget's own filters", () => {
      const widget = {
        ...createWidgetModel('w1'),
        filters: [filterFactory.members(DM.Commerce.Gender, ['Male'])],
      };
      const filters = [filterFactory.members(DM.Commerce.Condition, ['New'])];

      const result = dashboardReducer(
        { ...baseModel, widgets: [widget] },
        {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: { widgetOid: 'w1', update: { filters } },
        },
      );

      expect(result?.widgets[0]).toEqual({ ...widget, filters });
    });

    it('takes the snapshot of a widget written whole from the DTO as written', () => {
      const widget = createWidgetModel('w1');
      const savedItem = { jaql: { dim: '[Commerce.Gender]', filter: {} }, disabled: true };
      const writtenItem = { jaql: { dim: '[Commerce.Condition]', filter: { members: ['New'] } } };
      const model = {
        ...baseModel,
        widgets: [widget],
        widgetsOptions: {
          w1: { partialDtoOptions: { type: 'pivot2', panels: [], filters: [savedItem] } },
        },
      };
      const widgetDto = {
        type: 'pivot2',
        metadata: { panels: [{ name: 'filters', items: [writtenItem] }] },
      } as never;

      const result = dashboardReducer(model as never, {
        type: UseDashboardModelActionType.UPDATE_WIDGET,
        payload: { widgetOid: 'w1', update: { filters: [] }, widgetDto },
      });

      expect(result?.widgetsOptions?.w1?.partialDtoOptions?.filters).toEqual([writtenItem]);
    });

    it('drops the saved filters from a snapshot written without any', () => {
      const savedItem = { jaql: { dim: '[Commerce.Gender]', filter: {} }, disabled: true };
      const model = {
        ...baseModel,
        widgets: [createWidgetModel('w1')],
        widgetsOptions: {
          w1: { partialDtoOptions: { type: 'pivot2', panels: [], filters: [savedItem] } },
        },
      };
      const widgetDto = {
        type: 'pivot2',
        metadata: { panels: [{ name: 'filters', items: [] }] },
      } as never;

      const result = dashboardReducer(model as never, {
        type: UseDashboardModelActionType.UPDATE_WIDGET,
        payload: { widgetOid: 'w1', update: { filters: [] }, widgetDto },
      });

      expect(result?.widgetsOptions?.w1?.partialDtoOptions).not.toHaveProperty('filters');
    });

    it('does not mutate any widget when the title target does not match', () => {
      const widget1 = createWidgetModel('w1');
      const model = { ...baseModel, widgets: [widget1] };

      const result = dashboardReducer(model, {
        type: UseDashboardModelActionType.UPDATE_WIDGET,
        payload: { widgetOid: 'non-existent', update: { title: 'No Effect' } },
      });

      expect(result?.widgets).toEqual([widget1]);
    });

    it('merges scrollerLocation into styleOptions.navigator on the target widget', () => {
      const widgetA = {
        ...createWidgetModel('w-a'),
        styleOptions: { navigator: { enabled: true } },
      };
      const widgetB = createWidgetModel('w-b');
      const model = { ...baseModel, widgets: [widgetA, widgetB] };

      const result = dashboardReducer(model, {
        type: UseDashboardModelActionType.UPDATE_WIDGET,
        payload: {
          widgetOid: 'w-a',
          update: { styleOptions: { navigator: { scrollerLocation: { min: 10, max: 90 } } } },
        },
      });

      expect((result?.widgets[0] as { styleOptions: unknown }).styleOptions).toEqual({
        navigator: { enabled: true, scrollerLocation: { min: 10, max: 90 } },
      });
      expect(result?.widgets[1]).toBe(widgetB);
    });

    it('preserves unrelated widgets and styleOptions sub-fields', () => {
      const widgetA = {
        ...createWidgetModel('w-a'),
        styleOptions: { navigator: { enabled: true }, legend: { enabled: false } },
      };
      const widgetB = createWidgetModel('w-b');
      const model = { ...baseModel, widgets: [widgetA, widgetB] };

      const result = dashboardReducer(model, {
        type: UseDashboardModelActionType.UPDATE_WIDGET,
        payload: {
          widgetOid: 'w-a',
          update: { styleOptions: { navigator: { scrollerLocation: { min: 5, max: 95 } } } },
        },
      });

      expect((result?.widgets[0] as { styleOptions: unknown }).styleOptions).toMatchObject({
        legend: { enabled: false },
        navigator: { enabled: true, scrollerLocation: { min: 5, max: 95 } },
      });
      expect(result?.widgets[1]).toBe(widgetB);
    });

    it('returns widget unchanged when update has no matching field', () => {
      const widgetA = createWidgetModel('w-a');
      const model = { ...baseModel, widgets: [widgetA] };

      const result = dashboardReducer(model, {
        type: UseDashboardModelActionType.UPDATE_WIDGET,
        payload: { widgetOid: 'w-a', update: {} },
      });

      expect(result?.widgets[0]).toEqual(widgetA);
    });

    it('merges customOptions into the target widget bag, preserving other keys', () => {
      const widgetA = {
        ...createWidgetModel('w-a'),
        customOptions: { lastPage: 0, theme: 'dark' },
      };
      const widgetB = createWidgetModel('w-b');
      const model = { ...baseModel, widgets: [widgetA, widgetB] };

      const result = dashboardReducer(model, {
        type: UseDashboardModelActionType.UPDATE_WIDGET,
        payload: { widgetOid: 'w-a', update: { customOptions: { lastPage: 4 } } },
      });

      expect((result?.widgets[0] as { customOptions: unknown }).customOptions).toEqual({
        lastPage: 4,
        theme: 'dark',
      });
      expect(result?.widgets[1]).toBe(widgetB);
    });

    it('merges opaque styleOptions into the target widget, preserving other keys', () => {
      const widgetA = {
        ...createWidgetModel('w-a'),
        styleOptions: { theme: 'dark', rowsPerPage: 10 },
      };
      const model = { ...baseModel, widgets: [widgetA] };

      const result = dashboardReducer(model, {
        type: UseDashboardModelActionType.UPDATE_WIDGET,
        payload: { widgetOid: 'w-a', update: { styleOptions: { rowsPerPage: 25 } } },
      });

      expect((result?.widgets[0] as { styleOptions: unknown }).styleOptions).toEqual({
        theme: 'dark',
        rowsPerPage: 25,
      });
    });

    it('deep-merges a nested styleOptions update, preserving nested sibling keys', () => {
      const widgetA = {
        ...createWidgetModel('w-a'),
        styleOptions: { pagination: { currentPage: 1, location: 'left' }, theme: 'dark' },
      };
      const model = { ...baseModel, widgets: [widgetA] };

      const result = dashboardReducer(model, {
        type: UseDashboardModelActionType.UPDATE_WIDGET,
        payload: {
          widgetOid: 'w-a',
          update: { styleOptions: { pagination: { currentPage: 3 } } },
        },
      });

      expect((result?.widgets[0] as { styleOptions: unknown }).styleOptions).toEqual({
        pagination: { currentPage: 3, location: 'left' },
        theme: 'dark',
      });
    });

    it('deep-merges a nested customOptions update, preserving nested sibling keys', () => {
      const widgetA = {
        ...createWidgetModel('w-a'),
        customOptions: { view: { zoom: 1, center: 'auto' }, selectedIds: [1, 2] },
      };
      const model = { ...baseModel, widgets: [widgetA] };

      const result = dashboardReducer(model, {
        type: UseDashboardModelActionType.UPDATE_WIDGET,
        payload: {
          widgetOid: 'w-a',
          update: { customOptions: { view: { zoom: 2 }, selectedIds: [3] } },
        },
      });

      // Nested plain objects merge recursively; arrays are replaced wholesale.
      expect((result?.widgets[0] as { customOptions: unknown }).customOptions).toEqual({
        view: { zoom: 2, center: 'auto' },
        selectedIds: [3],
      });
    });
  });

  describe('WIDGETS_PANEL_LAYOUT_UPDATE', () => {
    it('should update layout', () => {
      const newLayout: WidgetsPanelColumnLayout = {
        columns: [
          {
            widthPercentage: 100,
            rows: [{ cells: [{ widgetId: 'w1', widthPercentage: 100 }] }],
          },
        ],
      };

      const result = dashboardReducer(baseModel, {
        type: UseDashboardModelActionType.WIDGETS_PANEL_LAYOUT_UPDATE,
        payload: newLayout,
      });

      expect(result).toEqual({
        ...baseModel,
        layoutOptions: { ...baseModel.layoutOptions, widgetsPanel: newLayout },
      });
    });
  });

  describe('UPDATE_ON_EVERY_CHANGE_UPDATE', () => {
    it("should set the setting and keep the dashboard's other settings", () => {
      const model = { ...baseModel, settings: { useAcceleration: true } };

      const result = dashboardReducer(model, {
        type: UseDashboardModelActionType.UPDATE_ON_EVERY_CHANGE_UPDATE,
        payload: false,
      });

      expect(result).toEqual({
        ...model,
        settings: { useAcceleration: true, autoUpdateOnFiltersChange: false },
      });
    });
  });

  describe('WIDGETS_DELETE', () => {
    it('should remove widgets by oid', () => {
      const widget1 = createWidgetModel('w1');
      const widget2 = createWidgetModel('w2');
      const widget3 = createWidgetModel('w3');
      const model = { ...baseModel, widgets: [widget1, widget2, widget3] };

      const result = dashboardReducer(model, {
        type: UseDashboardModelActionType.WIDGETS_DELETE,
        payload: ['w2'],
      });

      expect(result?.widgets).toEqual([widget1, widget3]);
    });

    it('should remove multiple widgets', () => {
      const widgets = [createWidgetModel('w1'), createWidgetModel('w2'), createWidgetModel('w3')];
      const model = { ...baseModel, widgets };

      const result = dashboardReducer(model, {
        type: UseDashboardModelActionType.WIDGETS_DELETE,
        payload: ['w1', 'w3'],
      });

      expect(result?.widgets).toEqual([widgets[1]]);
    });
  });

  describe('UPDATE_WIDGETS_PANEL_LAYOUT_AND_WIDGETS_DELETE', () => {
    it('should update layout and remove widgets atomically', () => {
      const widgets = [createWidgetModel('w1'), createWidgetModel('w2'), createWidgetModel('w3')];
      const model = { ...baseModel, widgets };
      const newLayout: WidgetsPanelColumnLayout = {
        columns: [
          {
            widthPercentage: 100,
            rows: [{ cells: [{ widgetId: 'w1', widthPercentage: 100 }] }],
          },
        ],
      };

      const result = dashboardReducer(model, {
        type: UseDashboardModelActionTypeInternal.UPDATE_WIDGETS_PANEL_LAYOUT_AND_WIDGETS_DELETE,
        payload: { widgetsPanel: newLayout, widgets: ['w2', 'w3'] },
      });

      expect(result?.widgets).toEqual([widgets[0]]);
      expect(result?.layoutOptions?.widgetsPanel).toEqual(newLayout);
    });
  });

  describe('ADD_WIDGET', () => {
    it('should add widget with plain payload when no layout exists', () => {
      const newWidget = createWidgetModel('new-widget');
      const modelWithoutLayout = {
        ...baseModel,
        layoutOptions: {} as typeof baseModel.layoutOptions,
      };

      const result = dashboardReducer(modelWithoutLayout, {
        type: UseDashboardModelActionType.ADD_WIDGET,
        payload: newWidget,
      });

      expect(result?.widgets).toHaveLength(1);
      expect(result?.widgets[0]).toEqual(newWidget);
    });

    it('should add widget and append to first cell when layout exists', () => {
      const layout: WidgetsPanelColumnLayout = {
        columns: [
          {
            widthPercentage: 100,
            rows: [
              {
                cells: [{ widgetId: 'existing-widget', widthPercentage: 50 }],
              },
            ],
          },
        ],
      };
      const model = createDashboardWithLayout(layout);
      const newWidget = createWidgetModel('new-widget');

      const result = dashboardReducer(model, {
        type: UseDashboardModelActionType.ADD_WIDGET,
        payload: newWidget,
      });

      expect(result?.widgets).toHaveLength(1);
      expect(result?.widgets[0]).toEqual(newWidget);
      expect(result?.layoutOptions?.widgetsPanel?.columns[0]?.rows[0]?.cells).toHaveLength(2);
      expect(result?.layoutOptions?.widgetsPanel?.columns[0]?.rows[0]?.cells).toContainEqual({
        widgetId: 'new-widget',
        widthPercentage: 100,
      });
    });

    it('should add widget and create first row when column has no rows', () => {
      const layout: WidgetsPanelColumnLayout = {
        columns: [
          {
            widthPercentage: 100,
            rows: [],
          },
        ],
      };
      const model = createDashboardWithLayout(layout);
      const newWidget = createWidgetModel('new-widget');

      const result = dashboardReducer(model, {
        type: UseDashboardModelActionType.ADD_WIDGET,
        payload: newWidget,
      });

      expect(result?.widgets).toHaveLength(1);
      expect(result?.layoutOptions?.widgetsPanel?.columns[0]?.rows).toHaveLength(1);
      expect(result?.layoutOptions?.widgetsPanel?.columns[0]?.rows[0]?.cells).toEqual([
        { widgetId: 'new-widget', widthPercentage: 100 },
      ]);
    });

    it('should use custom layout when payload includes widgetsPanelLayout', () => {
      const model = createDashboardWithLayout({
        columns: [
          {
            widthPercentage: 100,
            rows: [{ cells: [{ widgetId: 'old', widthPercentage: 100 }] }],
          },
        ],
      });
      const newWidget = createWidgetModel('new-widget');
      const customLayout: WidgetsPanelColumnLayout = {
        columns: [
          {
            widthPercentage: 50,
            rows: [{ cells: [{ widgetId: 'new-widget', widthPercentage: 100 }] }],
          },
          {
            widthPercentage: 50,
            rows: [{ cells: [{ widgetId: 'old', widthPercentage: 100 }] }],
          },
        ],
      };

      const result = dashboardReducer(model, {
        type: UseDashboardModelActionType.ADD_WIDGET,
        payload: { widget: newWidget, widgetsPanelLayout: customLayout },
      });

      expect(result?.widgets).toHaveLength(1);
      expect(result?.layoutOptions?.widgetsPanel).toEqual(customLayout);
    });

    it('should not mutate original layout when appending widget', () => {
      const originalCells = [{ widgetId: 'existing', widthPercentage: 100 }];
      const layout: WidgetsPanelColumnLayout = {
        columns: [
          {
            widthPercentage: 100,
            rows: [{ cells: originalCells }],
          },
        ],
      };
      const model = createDashboardWithLayout(layout);
      const newWidget = createWidgetModel('new-widget');

      dashboardReducer(model, {
        type: UseDashboardModelActionType.ADD_WIDGET,
        payload: newWidget,
      });

      expect(originalCells).toHaveLength(1);
      expect(layout.columns[0].rows[0].cells).toHaveLength(1);
    });

    it('stores the tabber config under the new widget id when payload includes tabberConfig', () => {
      const newWidget = createWidgetModel('new-tabber');
      const tabberConfig = { tabs: [{ displayWidgetIds: ['a'] }, { displayWidgetIds: ['b'] }] };

      const result = dashboardReducer(baseModel, {
        type: UseDashboardModelActionType.ADD_WIDGET,
        payload: { widget: newWidget, tabberConfig },
      });

      expect(result?.config?.tabbers?.['new-tabber']).toEqual(tabberConfig);
    });

    it('leaves config.tabbers untouched when payload has no tabberConfig', () => {
      const newWidget = createWidgetModel('new-widget');

      const result = dashboardReducer(baseModel, {
        type: UseDashboardModelActionType.ADD_WIDGET,
        payload: { widget: newWidget },
      });

      expect(result?.config?.tabbers?.['new-widget']).toBeUndefined();
    });
  });

  describe('default', () => {
    it('should return state unchanged for unknown action', () => {
      const result = dashboardReducer(baseModel, {
        type: 'UNKNOWN' as UseDashboardModelActionType,
        payload: {},
      } as never);

      expect(result).toBe(baseModel);
    });
  });
});
