import { filterFactory } from '@sisense/sdk-data';
import type { Filter } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { WidgetsPanelLayout } from '@/domains/dashboarding/dashboard-model';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import {
  createFilterWidgetState,
  createTestState,
  newPieWidget,
  singleColumnLayout,
} from './__test-helpers__/state-fixtures.js';
import type { DashboardAction } from './actions/index.js';
import { validateAction } from './validators.js';

const withoutPersistence = { hasPersistence: false };
const withPersistence = { hasPersistence: true };

const codeOf = (action: DashboardAction, hasPersistence = false) =>
  validateAction(action, createTestState(), { hasPersistence })?.code;

const allWidgetsLayout = (extra: string[] = []) =>
  singleColumnLayout(['w-indicator', 'w-pie', 'w-line', ...extra]);

const withCell = (cell: { widthPercentage: number; widgetId: string }): WidgetsPanelLayout => ({
  columns: [{ widthPercentage: 100, rows: [{ cells: [cell] }] }],
});

describe('validateAction', () => {
  it('VA-01 widgets/add rejects a widget without an id or with an unknown widgetType', () => {
    const add = (widget: WidgetProps): DashboardAction => ({
      type: 'widgets/add',
      payload: { widget },
    });

    expect(codeOf(add({ ...newPieWidget('w-new'), id: '' }))).toBe('invalidWidget');
    expect(codeOf(add({ id: 'w-new', widgetType: 'unknown' } as unknown as WidgetProps))).toBe(
      'invalidWidget',
    );
    expect(codeOf(add(newPieWidget('w-new')))).toBeUndefined();
    expect(
      codeOf(
        add({
          id: 'w-text',
          widgetType: 'text',
          styleOptions: { html: '', vAlign: 'valign-top', bgColor: '' },
        }),
      ),
    ).toBeUndefined();
  });

  it('VA-02 widgets/add rejects a different widget with an existing id and accepts a deep-equal one', () => {
    const state = createTestState();
    const existing = state.document.widgets[1];

    expect(
      validateAction(
        {
          type: 'widgets/add',
          // Same id, different data options.
          payload: { widget: newPieWidget(existing.id) },
        },
        state,
        withoutPersistence,
      )?.code,
    ).toBe('duplicateWidgetId');
    expect(
      validateAction(
        { type: 'widgets/add', payload: { widget: { ...existing } } },
        state,
        withoutPersistence,
      ),
    ).toBeUndefined();
  });

  it('VA-03 widgets/add validates a given layout and requires it to place the widget', () => {
    const add = (layout: WidgetsPanelLayout): DashboardAction => ({
      type: 'widgets/add',
      payload: { widget: newPieWidget('w-new'), layout },
    });

    expect(codeOf(add(allWidgetsLayout(['w-new'])))).toBeUndefined();
    expect(codeOf(add(allWidgetsLayout()))).toBe('invalidLayout');
    expect(codeOf(add(allWidgetsLayout(['w-new', 'missing'])))).toBe('invalidLayout');
  });

  it('VA-04 widget/update rejects an unknown widget id', () => {
    expect(
      codeOf({ type: 'widget/update', payload: { widgetId: 'missing', delta: { title: 'x' } } }),
    ).toBe('unknownWidget');
  });

  it('VA-05 widget/update rejects id/widgetType changes and, with persistence, unpersistable deltas', () => {
    const update = (delta: Partial<WidgetProps>): DashboardAction => ({
      type: 'widget/update',
      payload: { widgetId: 'w-pie', delta },
    });

    expect(codeOf(update({ id: 'w-other' }))).toBe('unsupportedUpdate');
    expect(codeOf(update({ widgetType: 'chart' }))).toBe('unsupportedUpdate');
    expect(codeOf(update({ highlights: [] }), true)).toBe('unsupportedUpdate');
    expect(codeOf(update({ highlights: [] }), false)).toBeUndefined();
    expect(codeOf(update({ title: 'Renamed' }), true)).toBeUndefined();
    // A partially persistable delta is accepted.
    expect(codeOf(update({ title: 'Renamed', highlights: [] }), true)).toBeUndefined();
  });

  it('VA-05b widget/update admission follows the widget family persistence rule', () => {
    const pivot: WidgetProps = {
      id: 'w-pivot',
      widgetType: 'pivot',
      dataOptions: { rows: [DM.Commerce.Gender], values: [], columns: [] },
    };
    const state = createTestState({
      widgets: [newPieWidget('w-chart'), pivot],
      widgetsOptions: {},
      layoutOptions: { widgetsPanel: singleColumnLayout(['w-chart', 'w-pivot']) },
    });
    const scrolled = (widgetId: string): DashboardAction => ({
      type: 'widget/update',
      payload: {
        widgetId,
        delta: { styleOptions: { navigator: { scrollerLocation: { min: 1, max: 5 } } } },
      },
    });
    const codeIn = (action: DashboardAction, hasPersistence: boolean) =>
      validateAction(action, state, { hasPersistence })?.code;

    // A chart persists the scroller location, so the update is admitted.
    expect(codeIn(scrolled('w-chart'), true)).toBeUndefined();
    // A pivot's family persists nothing but the title, so with persistence the same delta is
    // rejected rather than applied locally and lost on reload. Without persistence it is admitted.
    expect(codeIn(scrolled('w-pivot'), true)).toBe('unsupportedUpdate');
    expect(codeIn(scrolled('w-pivot'), false)).toBeUndefined();
  });

  it('VA-06 widgets/remove rejects any unknown id', () => {
    expect(codeOf({ type: 'widgets/remove', payload: { widgetIds: ['w-pie', 'missing'] } })).toBe(
      'unknownWidget',
    );
    expect(
      codeOf({ type: 'widgets/remove', payload: { widgetIds: ['w-pie', 'w-line'] } }),
    ).toBeUndefined();
  });

  it('VA-07 layout/set rejects malformed layouts', () => {
    const setLayout = (layout: WidgetsPanelLayout): DashboardAction => ({
      type: 'layout/set',
      payload: { layout },
    });

    expect(codeOf(setLayout(allWidgetsLayout()))).toBeUndefined();
    // A layout that drops widgets is valid (they are deleted from the layout).
    expect(codeOf(setLayout(singleColumnLayout(['w-pie'])))).toBeUndefined();
    expect(codeOf(setLayout(allWidgetsLayout(['missing'])))).toBe('invalidLayout');
    expect(codeOf(setLayout(singleColumnLayout(['w-pie', 'w-pie'])))).toBe('invalidLayout');
    expect(codeOf(setLayout(withCell({ widthPercentage: 0, widgetId: 'w-pie' })))).toBe(
      'invalidLayout',
    );
    expect(codeOf(setLayout(withCell({ widthPercentage: 101, widgetId: 'w-pie' })))).toBe(
      'invalidLayout',
    );
    expect(codeOf(setLayout({ columns: [{ widthPercentage: 0, rows: [] }] }))).toBe(
      'invalidLayout',
    );
    expect(codeOf(setLayout({ columns: [{ widthPercentage: 100, rows: [{ cells: [] }] }] }))).toBe(
      'invalidLayout',
    );
  });

  it('VA-07b layout/set accepts a layout with no columns, so getState().document.layout round-trips', () => {
    expect(codeOf({ type: 'layout/set', payload: { layout: { columns: [] } } })).toBeUndefined();
  });

  it('VA-08 filters/set accepts Filter arrays and filter relations and rejects anything else', () => {
    const { state, linkedFilter, otherFilter } = createFilterWidgetState();
    const setFilters = (filters: Filter[] | ReturnType<typeof filterFactory.logic.or>) =>
      validateAction({ type: 'filters/set', payload: { filters } }, state, withoutPersistence)
        ?.code;

    expect(setFilters([linkedFilter, otherFilter])).toBeUndefined();
    expect(setFilters([])).toBeUndefined();
    expect(setFilters(filterFactory.logic.or(linkedFilter, otherFilter))).toBeUndefined();
    expect(setFilters([linkedFilter, { name: 'not a filter' } as unknown as Filter])).toBe(
      'invalidFilters',
    );
    expect(
      setFilters({
        operator: 'XOR',
        left: linkedFilter,
        right: otherFilter,
      } as unknown as Filter[]),
    ).toBe('invalidFilters');
    expect(setFilters([filterFactory.members(DM.Commerce.Gender, ['Male'])])).toBeUndefined();
  });

  it('VA-09 rejects a payload without the parts the rules read, instead of throwing', () => {
    const malformed = (action: unknown) =>
      validateAction(action as DashboardAction, createTestState(), withoutPersistence);

    expect(malformed({ type: 'widget/update', payload: { widgetId: 'w-pie' } })?.code).toBe(
      'invalidPayload',
    );
    expect(malformed({ type: 'widgets/remove', payload: {} })?.code).toBe('invalidPayload');
    expect(malformed({ type: 'widgets/remove', payload: { widgetIds: 'w-pie' } })?.code).toBe(
      'invalidPayload',
    );
    expect(
      malformed({ type: 'widget/update', payload: { widgetId: 'w-pie', delta: [1] } })?.code,
    ).toBe('invalidPayload');
    expect(malformed({ type: 'widgets/remove', payload: { widgetIds: [{}] } })?.code).toBe(
      'invalidPayload',
    );
    // A hole is skipped by Array#every; it must still reject.
    // eslint-disable-next-line no-sparse-arrays
    expect(malformed({ type: 'widgets/remove', payload: { widgetIds: [, 'w-pie'] } })?.code).toBe(
      'invalidPayload',
    );
    expect(malformed({ type: 'layout/set' })?.code).toBe('invalidPayload');
    expect(malformed({ type: 'widgets/add', payload: null })?.code).toBe('invalidPayload');
  });

  it('returns an error carrying the rejected action', () => {
    const action: DashboardAction = { type: 'widgets/remove', payload: { widgetIds: ['missing'] } };
    expect(validateAction(action, createTestState(), withPersistence)?.action).toBe(action);
  });
});
