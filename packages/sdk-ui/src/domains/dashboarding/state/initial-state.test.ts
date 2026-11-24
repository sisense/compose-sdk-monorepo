import { simpleDashboardProps } from '@/domains/dashboarding/__test-helpers__/dashboard-fixtures.js';
import { getDefaultWidgetsPanelLayout } from '@/domains/dashboarding/utils.js';

import { documentFromProps, initialStateFromProps } from './initial-state.js';

describe('initial state', () => {
  it('builds the document from props', () => {
    const props = simpleDashboardProps();
    const tabbers = { 'w-pie': { tabs: [{ displayWidgetIds: ['w-line'] }] } };

    expect(documentFromProps({ ...props, id: 'd-1', config: { tabbers } })).toEqual({
      id: 'd-1',
      title: props.title,
      defaultDataSource: props.defaultDataSource,
      widgets: props.widgets,
      layout: props.layoutOptions?.widgetsPanel,
      widgetsOptions: props.widgetsOptions,
      filters: props.filters,
      tabbers,
    });
  });

  it('fills the defaults of composable props', () => {
    const { widgets } = simpleDashboardProps();

    expect(documentFromProps({ widgets })).toEqual({
      title: '',
      widgets,
      layout: getDefaultWidgetsPanelLayout(widgets),
      widgetsOptions: {},
      filters: [],
      tabbers: {},
    });
  });

  it('starts a ready, non-editing session carrying userAuth', () => {
    const userAuth = { dashboards: { toggle_edit_mode: true } } as Parameters<
      typeof initialStateFromProps
    >[1];
    const { session } = initialStateFromProps(simpleDashboardProps(), userAuth);

    expect(session).toEqual({
      userAuth,
      editMode: { isEditing: false, batch: null },
      pendingWrites: new Set(),
      status: 'ready',
    });
  });
});
