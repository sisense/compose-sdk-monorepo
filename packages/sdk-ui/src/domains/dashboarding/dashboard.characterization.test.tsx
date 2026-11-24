/**
 * Characterization suite for the `Dashboard` component (DashboardController Phase 0).
 *
 * Pins how `Dashboard` turns container interaction into `onChange` events today: the non-batch
 * and batch (Apply / Cancel / reset-on-prop-change) layout paths, controlled edit mode, the filter
 * toggle, filters panel changes, and what reaches `useComposedDashboardInternal`. The composition
 * hook is real; only `DashboardContainer` is mocked, capturing its props and rendering the header
 * items so the edit toggle and the edit-mode toolbar can be clicked.
 */
import { filterFactory } from '@sisense/sdk-data';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Mock } from 'vitest';

import { MockedSisenseContextProvider } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { DashboardContainer } from '@/domains/dashboarding/components/dashboard-container';
import { Dashboard } from '@/domains/dashboarding/dashboard';
import type { WidgetsPanelLayout } from '@/domains/dashboarding/dashboard-model';
import type {
  DashboardConfig,
  DashboardContainerProps,
  DashboardProps,
  EditModeConfig,
} from '@/domains/dashboarding/types';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import { simpleDashboardProps } from './__test-helpers__/dashboard-fixtures.js';
import { createFakePersistenceManager } from './__test-helpers__/fake-persistence-manager.js';
import { findDuplicateWidgetAction } from './__test-helpers__/render-composed-dashboard.js';

vi.mock('@/domains/dashboarding/components/dashboard-container', () => ({
  DashboardContainer: vi.fn(),
}));

const DashboardContainerMock = DashboardContainer as Mock;

const containerProps = (): DashboardContainerProps => {
  const lastCall = DashboardContainerMock.mock.calls.at(-1);
  if (!lastCall) throw new Error('DashboardContainer has not rendered');
  return lastCall[0];
};

const containerLayout = () => containerProps().layoutOptions?.widgetsPanel;

const containerWidget = (id: string): WidgetProps => {
  const widget = containerProps().widgets.find((w) => w.id === id);
  if (!widget) throw new Error(`no container widget "${id}"`);
  return widget;
};

const singleColumnLayout = (ids: readonly string[]): WidgetsPanelLayout => ({
  columns: [
    {
      widthPercentage: 100,
      rows: ids.map((widgetId) => ({ cells: [{ widthPercentage: 100, widgetId }] })),
    },
  ],
});

const editModeConfig = (editMode: EditModeConfig): DashboardConfig => ({
  widgetsPanel: { editMode: { enabled: true, ...editMode } },
});

const renderDashboard = (props: DashboardProps) => {
  const onChange = vi.fn();
  const view = render(
    <MockedSisenseContextProvider>
      <Dashboard {...props} onChange={onChange} />
    </MockedSisenseContextProvider>,
  );
  const rerender = (next: DashboardProps) =>
    view.rerender(
      <MockedSisenseContextProvider>
        <Dashboard {...next} onChange={onChange} />
      </MockedSisenseContextProvider>,
    );
  return { onChange, rerender, unmount: view.unmount };
};

const moveLayout = (layout: WidgetsPanelLayout) =>
  act(() => containerProps().onLayoutChange(layout));

const toggleEditMode = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Toggle edit mode' }));

const layoutUpdated = (payload: WidgetsPanelLayout) => ({
  type: 'widgetsPanel/layout/updated',
  payload,
});
const isEditingChanged = (payload: boolean) => ({
  type: 'widgetsPanel/editMode/isEditing/changed',
  payload,
});

describe('Dashboard characterization', () => {
  beforeEach(() => {
    DashboardContainerMock.mockReset();
    // Renders the header items (edit toggle, edit-mode toolbar, …) so tests can click them.
    DashboardContainerMock.mockImplementation(({ headerItems }: DashboardContainerProps) => (
      <div data-testid="dashboard-container">
        {headerItems
          ?.filter(({ hidden }) => !hidden)
          .map(({ id, component }) => (
            <div key={id}>{component({ size: { width: 24, height: 24 } })}</div>
          ))}
      </div>
    ));
  });

  it('CH-D1 non-batch edit mode emits layout/updated then widgets/deleted and renders the layout', () => {
    const props = simpleDashboardProps();
    const { onChange } = renderDashboard({
      ...props,
      config: editModeConfig({ applyChangesAsBatch: { enabled: false } }),
    });
    onChange.mockClear();
    const changed = singleColumnLayout(['w-pie', 'w-indicator']);

    moveLayout(changed);

    expect(onChange.mock.calls).toEqual([
      [layoutUpdated(changed)],
      [{ type: 'widgets/deleted', payload: ['w-line'] }],
    ]);
    expect(containerLayout()).toEqual(changed);
  });

  describe('batch edit mode (applyChangesAsBatch)', () => {
    const batchProps = (): DashboardProps => ({
      ...simpleDashboardProps(),
      config: editModeConfig({ applyChangesAsBatch: { enabled: true } }),
    });

    it('CH-D2 buffers moves and emits the last layout on Apply, then leaves edit mode', () => {
      const { onChange } = renderDashboard(batchProps());
      toggleEditMode();
      expect(containerProps().editMode).toBe(true);
      onChange.mockClear();
      const last = singleColumnLayout(['w-pie', 'w-indicator']);

      moveLayout(singleColumnLayout(['w-line', 'w-pie', 'w-indicator']));
      moveLayout(singleColumnLayout(['w-pie', 'w-line', 'w-indicator']));
      moveLayout(last);
      expect(onChange).not.toHaveBeenCalled();
      expect(containerLayout()).toEqual(last);

      fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

      expect(onChange.mock.calls).toEqual([
        [layoutUpdated(last)],
        [{ type: 'widgets/deleted', payload: ['w-line'] }],
        [isEditingChanged(false)],
      ]);
    });

    it('CH-D3 Cancel restores the pre-edit layout and only emits isEditing/changed', () => {
      const props = batchProps();
      const { onChange } = renderDashboard(props);
      toggleEditMode();
      onChange.mockClear();

      moveLayout(singleColumnLayout(['w-line', 'w-pie', 'w-indicator']));
      moveLayout(singleColumnLayout(['w-pie', 'w-indicator']));
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(onChange.mock.calls).toEqual([[isEditingChanged(false)]]);
      expect(containerLayout()).toEqual(props.layoutOptions?.widgetsPanel);
    });

    it('CH-D4 a new layoutOptions prop discards the pending moves', () => {
      const props = batchProps();
      const { onChange, rerender } = renderDashboard(props);
      toggleEditMode();
      onChange.mockClear();

      moveLayout(singleColumnLayout(['w-line', 'w-pie', 'w-indicator']));
      moveLayout(singleColumnLayout(['w-pie', 'w-line', 'w-indicator']));
      const fromProps = singleColumnLayout(['w-indicator', 'w-line', 'w-pie']);
      rerender({ ...props, layoutOptions: { widgetsPanel: fromProps } });

      expect(containerLayout()).toEqual(fromProps);
      expect(onChange).not.toHaveBeenCalled();
    });

    it('CH-D8 batch mode withholds duplicate and rename even while editing', () => {
      const affordances = { duplicateWidget: { enabled: true }, renameWidget: { enabled: true } };
      // Positive control: the same config without batch mode offers both.
      const control = renderDashboard({
        ...simpleDashboardProps(),
        config: editModeConfig({
          ...affordances,
          isEditing: true,
          applyChangesAsBatch: { enabled: false },
        }),
      });
      expect(findDuplicateWidgetAction(containerWidget('w-pie'))).toBeDefined();
      expect(containerWidget('w-pie').config?.header?.title?.editing).toEqual({ enabled: true });
      control.unmount();

      renderDashboard({
        ...simpleDashboardProps(),
        config: editModeConfig({
          ...affordances,
          isEditing: true,
          applyChangesAsBatch: { enabled: true },
        }),
      });
      expect(containerProps().editMode).toBe(true);
      expect(findDuplicateWidgetAction(containerWidget('w-pie'))).toBeUndefined();
      expect(containerWidget('w-pie').config?.header?.title?.editing).toBeUndefined();
    });
  });

  it('CH-D5 controlled edit mode: the toggle emits isEditing/changed and the mode stays', () => {
    const { onChange } = renderDashboard({
      ...simpleDashboardProps(),
      config: editModeConfig({ isEditing: true, applyChangesAsBatch: { enabled: false } }),
    });
    expect(containerProps().editMode).toBe(true);
    onChange.mockClear();

    toggleEditMode();

    expect(onChange.mock.calls).toEqual([[isEditingChanged(false)]]);
    expect(containerProps().editMode).toBe(true);
  });

  it('CH-D6 the filter toggle emits filtersPanel/collapse/changed with the new value', () => {
    const { onChange } = renderDashboard(simpleDashboardProps());
    expect(containerProps().filterPanelCollapsed).toBe(false);
    onChange.mockClear();

    act(() => containerProps().onFilterPanelCollapsedChange(true));

    expect(onChange.mock.calls).toEqual([
      [{ type: 'filtersPanel/collapse/changed', payload: true }],
    ]);
    expect(containerProps().filterPanelCollapsed).toBe(true);
  });

  it('CH-D7 a filters panel change emits filters/updated exactly once', () => {
    const { onChange } = renderDashboard(simpleDashboardProps());
    onChange.mockClear();
    const filters = [filterFactory.members(DM.Commerce.Gender, ['Male'])];

    act(() => containerProps().onFiltersChange(filters));

    expect(onChange.mock.calls).toEqual([[{ type: 'filters/updated', payload: filters }]]);
  });

  it('CH-D9 the persistence prop reaches the composition hook', () => {
    const persistence = createFakePersistenceManager();
    render(
      <MockedSisenseContextProvider>
        <Dashboard
          {...simpleDashboardProps()}
          config={editModeConfig({
            isEditing: true,
            applyChangesAsBatch: { enabled: false },
            duplicateWidget: { enabled: true },
          })}
          persistence={persistence}
        />
      </MockedSisenseContextProvider>,
    );

    act(() => findDuplicateWidgetAction(containerWidget('w-pie'))?.());

    expect(persistence.addWidget).toHaveBeenCalledTimes(1);
    expect(persistence.calls.addWidget[0].widget.id).toMatch(/^w-pie-copy-/);
  });
});
