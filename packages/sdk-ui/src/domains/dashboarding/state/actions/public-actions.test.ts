import { isDashboardAction } from './public-actions.js';

describe('isDashboardAction', () => {
  it.each([
    { type: 'widgets/add', payload: { widget: { id: 'w' } } },
    { type: 'widget/update', payload: { widgetId: 'w', delta: {} } },
    { type: 'widgets/remove', payload: { widgetIds: [] } },
    { type: 'layout/set', payload: { layout: { columns: [] } } },
    { type: 'filters/set', payload: { filters: [] } },
  ])('accepts the public type $type', (action) => {
    expect(isDashboardAction(action)).toBe(true);
  });

  it.each([
    { type: 'widgetOptions/set', payload: { widgetId: 'w', patch: {} } },
    { type: 'widget/viewState/merge', payload: { widgetId: 'w', update: {} } },
    { type: 'editMode/set', payload: { isEditing: true } },
    { type: 'tabbers/set', payload: { tabbers: {} } },
    { type: 'document/sync', payload: { title: 'x' } },
    { type: 'batch', payload: { actions: [] } },
  ])('rejects the internal-only type $type', (action) => {
    expect(isDashboardAction(action)).toBe(false);
  });

  it.each([
    ['undefined', undefined],
    ['null', null],
    ['a string', 'filters/set'],
    ['an array', [{ type: 'filters/set', payload: { filters: [] } }]],
    ['an object without a type', { payload: {} }],
    ['a non-string type', { type: 1, payload: {} }],
    ['an unknown type', { type: 'widgets/replace', payload: {} }],
    ['a prototype key as type', { type: 'toString', payload: {} }],
    ['a missing payload', { type: 'filters/set' }],
    ['a null payload', { type: 'filters/set', payload: null }],
    ['a non-object payload', { type: 'filters/set', payload: 'all' }],
  ])('rejects %s', (_, value) => {
    expect(isDashboardAction(value)).toBe(false);
  });
});
