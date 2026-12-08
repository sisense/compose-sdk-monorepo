/** @vitest-environment jsdom */
import { type Measure, measureFactory } from '@sisense/sdk-data';
import { screen } from '@testing-library/react';

import { setup } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';

import { FilterEditorContextProvider } from '../../filter-editor-context.js';
import type { RankingMeasureHost } from '../../types.js';
import { RankingConditionControls } from './ranking-condition-controls.js';

const dataSources = ['Sample ECommerce'];

const renderControls = (props: { measure?: Measure | null; active?: boolean }) => {
  const host = { pick: vi.fn(), onWaitingChange: vi.fn() } satisfies RankingMeasureHost;
  const onMeasureChange = vi.fn();
  const controls = (next: typeof props) => (
    <FilterEditorContextProvider
      value={{
        defaultDataSource: null,
        dataSources,
        parentFilters: [],
        membersOnlyMode: false,
        rankingVisible: true,
        rankingMeasureHost: host,
      }}
    >
      <RankingConditionControls
        count={10}
        measure={next.measure ?? null}
        active={next.active}
        onCountChange={vi.fn()}
        onMeasureChange={onMeasureChange}
      />
    </FilterEditorContextProvider>
  );
  const view = setup(controls(props));
  return {
    ...view,
    host,
    onMeasureChange,
    rerenderWith: (next: typeof props) => view.rerender(controls(next)),
  };
};

describe('RankingConditionControls with a ranking host', () => {
  it('hands a press on Ranked by to the host instead of opening Add Measure', async () => {
    const { user, host, onMeasureChange } = renderControls({ active: true });

    await user.click(screen.getByLabelText('Select ranked by measure'));

    expect(host.pick).toHaveBeenCalledWith({
      current: null,
      dataSources,
      onPick: onMeasureChange,
    });
    expect(screen.queryByTestId('add-measure-popover')).toBeNull();
  });

  it('tells the host whether the selected ranking still waits for a measure', () => {
    const { host, rerenderWith } = renderControls({ active: true });
    expect(host.onWaitingChange).toHaveBeenLastCalledWith(true);

    rerenderWith({ active: true, measure: measureFactory.sum(DM.Commerce.Cost) });
    expect(host.onWaitingChange).toHaveBeenLastCalledWith(false);

    rerenderWith({ active: false });
    expect(host.onWaitingChange).toHaveBeenLastCalledWith(false);
  });

  it('shows a formula it ranks by as the formula mark and the formula', () => {
    const formula = measureFactory.customFormula('SUM([Cost]) / 2', 'SUM([Cost]) / 2', {
      Cost: DM.Commerce.Cost,
    });
    renderControls({ measure: formula });

    // The 16px variant, as in the editor's lists.
    expect(screen.getByTestId('formula-mark').querySelector('svg')).toHaveAttribute(
      'viewBox',
      '0 0 16 16',
    );
    expect(screen.getByText('SUM([Cost]) / 2')).toBeInTheDocument();
  });

  it('shows no formula mark for a field it ranks by', () => {
    renderControls({ measure: measureFactory.sum(DM.Commerce.Cost) });

    expect(screen.queryByTestId('formula-mark')).toBeNull();
  });
});
