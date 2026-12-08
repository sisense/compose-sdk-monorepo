import { filterFactory } from '@sisense/sdk-data';

import { Commerce } from '@/__test-helpers__/sample-ecommerce';
import type { UseDashboardModelResult } from '@/domains/dashboarding/dashboard-model';
import { UseDashboardModelActionType } from '@/domains/dashboarding/dashboard-model/use-dashboard-model/dashboard-model-reducer/types.js';
import type { FilterWidgetProps } from '@/domains/widgets/components/filter-widget/types';
import type { WidgetModel } from '@/domains/widgets/widget-model';

import { createDashboardPersistenceManager } from './persistence-manager.js';

describe('createDashboardPersistenceManager', () => {
  describe('addWidget', () => {
    it('resolves with the persisted widget props for a filter widget', async () => {
      // Echo the dispatched action, standing in for the persisting middleware, with a server oid.
      const dispatchChanges = vi.fn((action: { type: string; payload: unknown }) => {
        const payload = action.payload as { widget: WidgetModel };
        return Promise.resolve({
          ...action,
          payload: { ...payload, widget: { ...payload.widget, oid: 'server-oid' } },
        });
      }) as unknown as UseDashboardModelResult['dispatchChanges'];
      const persistence = createDashboardPersistenceManager(dispatchChanges);
      const dimensionFilters = [filterFactory.members(Commerce.Condition, ['New'])];

      const { widget } = await persistence.addWidget(
        {
          id: 'temp-filter',
          widgetType: 'filter',
          attribute: Commerce.AgeRange,
          title: 'Age Range',
          filterType: 'condition',
          isMultiselect: false,
          dimensionFilters,
          parentFilters: dimensionFilters,
        },
        { columns: [] },
      );

      expect(dispatchChanges).toHaveBeenCalledWith(
        expect.objectContaining({
          type: UseDashboardModelActionType.ADD_WIDGET,
          payload: expect.objectContaining({
            widget: expect.objectContaining({ oid: 'temp-filter', widgetType: 'filter' }),
          }),
        }),
      );
      expect(widget.id).toBe('server-oid');
      expect(widget.widgetType).toBe('filter');
      const filterProps = widget as FilterWidgetProps;
      expect(filterProps.attribute).toBe(Commerce.AgeRange);
      expect(filterProps.title).toBe('Age Range');
      expect(filterProps.filterType).toBe('condition');
      expect(filterProps.isMultiselect).toBe(false);
      expect(filterProps.dimensionFilters).toEqual(dimensionFilters);
    });

    it('resolves with the widget DTO the persisting middleware wrote', async () => {
      const writtenDto = { oid: 'server-oid', type: 'richtexteditor' };
      const dispatchChanges = vi.fn((action: { type: string; payload: unknown }) => {
        const payload = action.payload as { widget: WidgetModel };
        return Promise.resolve({
          ...action,
          payload: {
            ...payload,
            widget: { ...payload.widget, oid: 'server-oid' },
            widgetDto: writtenDto,
          },
        });
      }) as unknown as UseDashboardModelResult['dispatchChanges'];
      const persistence = createDashboardPersistenceManager(dispatchChanges);

      const result = await persistence.addWidget(
        {
          id: 'temp-text',
          widgetType: 'text',
          styleOptions: { html: '<p>x</p>', vAlign: 'valign-middle', bgColor: '#FFFFFF' },
        },
        { columns: [] },
      );

      expect(result.widgetDto).toBe(writtenDto);
    });

    it('resolves without a widget DTO when nothing was written', async () => {
      const dispatchChanges = vi.fn((action: { type: string; payload: unknown }) =>
        Promise.resolve(action),
      ) as unknown as UseDashboardModelResult['dispatchChanges'];
      const persistence = createDashboardPersistenceManager(dispatchChanges);

      const result = await persistence.addWidget(
        {
          id: 'temp-text',
          widgetType: 'text',
          styleOptions: { html: '<p>x</p>', vAlign: 'valign-middle', bgColor: '#FFFFFF' },
        },
        { columns: [] },
      );

      expect(result).not.toHaveProperty('widgetDto');
    });
  });

  describe('updateWidget', () => {
    it('dispatches the update and resolves with the widget DTO the persisting middleware wrote', async () => {
      const writtenDto = { oid: 'fw', type: 'filter' };
      const dispatchChanges = vi.fn((action: { type: string; payload: object }) =>
        Promise.resolve({ ...action, payload: { ...action.payload, widgetDto: writtenDto } }),
      ) as unknown as UseDashboardModelResult['dispatchChanges'];
      const persistence = createDashboardPersistenceManager(dispatchChanges);
      const update = { filterWidget: { filterType: 'condition' as const } };

      const result = await persistence.updateWidget('fw', update);

      expect(dispatchChanges).toHaveBeenCalledWith({
        type: UseDashboardModelActionType.UPDATE_WIDGET,
        payload: { widgetOid: 'fw', update },
      });
      expect(result).toEqual({ widgetDto: writtenDto });
    });

    it('resolves with nothing when no widget DTO was written', async () => {
      const dispatchChanges = vi.fn((action: { type: string; payload: unknown }) =>
        Promise.resolve(action),
      ) as unknown as UseDashboardModelResult['dispatchChanges'];
      const persistence = createDashboardPersistenceManager(dispatchChanges);

      await expect(persistence.updateWidget('w', { title: 'T' })).resolves.toBeUndefined();
    });
  });
});
