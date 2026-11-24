import { type Measure, measureFactory } from '@sisense/sdk-data';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Mock } from 'vitest';
import { describe, expect, it, vi } from 'vitest';

import { sampleEcommerceFields } from '@/__mocks__/sample-ecommerce-fields';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { useGetDataSourceFields } from '@/domains/data-browser/data-source-dimensional-model/hooks/use-get-data-source-fields';

import { RankedByStep } from './ranked-by-step';

vi.mock(
  '@/domains/data-browser/data-source-dimensional-model/hooks/use-get-data-source-fields',
  () => ({ useGetDataSourceFields: vi.fn() }),
);
// Resolve data source labels to their titles without fetching display names.
vi.mock('@/shared/hooks/use-data-source-label-resolver', async () => {
  const { getDataSourceLabel } = await import('@/shared/utils/data-sources-utils');
  return { useDataSourceLabelResolver: () => getDataSourceLabel };
});

(useGetDataSourceFields as Mock).mockReturnValue({
  dataSourceFields: sampleEcommerceFields,
  isLoading: false,
  isError: false,
  isSuccess: true,
  error: undefined,
  status: 'success',
});

const setup = (current: Measure | null = null) => {
  const onPick = vi.fn();
  const onCreateFormula = vi.fn();
  const onEditFormula = vi.fn();
  const onBack = vi.fn();
  render(
    <RankedByStep
      name="Brand"
      dataSources={['Sample ECommerce']}
      current={current}
      onPick={onPick}
      onCreateFormula={onCreateFormula}
      onEditFormula={onEditFormula}
      onBack={onBack}
    />,
  );
  return { onPick, onCreateFormula, onEditFormula, onBack, user: userEvent.setup() };
};

describe('RankedByStep', () => {
  it('picks a field under its default aggregation', async () => {
    const { onPick, user } = setup();

    await user.click(screen.getByText(DM.Commerce.Quantity.name));

    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ aggregation: 'sum' }));
  });

  it('lists the other aggregations in a menu of its own, and picks from it', async () => {
    const { onPick, user } = setup();

    // As in the data browser's own test: after `user.hover`, `user.click` moves the pointer off the
    // field on its way to More, and the menu does not open in jsdom.
    fireEvent.mouseEnter(screen.getByText(DM.Commerce.Quantity.name));
    await user.click(screen.getByText('dataBrowser.more'));

    const menu = screen.getByRole('menu');
    // The editor's own menu, marked as its other menus are.
    expect(menu.querySelector('[data-glyph="Σ"]')).not.toBeNull();
    await user.click(within(menu).getByText('measures.average'));

    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ aggregation: 'avg' }));
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('picks the row chosen in More…, not the first row with its caption', async () => {
    const { onPick, user } = setup();

    // Captions repeat: a date level's Count all and Count unique both read `# of Years`. Here every
    // date row reads its untranslated key, so the second row shares the first one's caption.
    fireEvent.mouseEnter(screen.getByText(DM.Commerce.Date.name));
    await user.click(screen.getByText('dataBrowser.more'));
    const [, second] = within(screen.getByRole('menu')).getAllByText('measures.countShort');
    await user.click(second);

    expect(onPick).toHaveBeenCalledWith(
      expect.objectContaining({ attribute: expect.objectContaining({ granularity: 'Quarters' }) }),
    );
  });

  it('shows a formula ranked by now in a band over the fields: the pencil opens it, a field replaces it', async () => {
    const formula = measureFactory.customFormula('SUM([Cost]) / 2', 'SUM([Cost]) / 2', {
      '[Cost]': DM.Commerce.Cost,
    });
    const { onPick, onEditFormula, user } = setup(formula);

    const band = screen.getByRole('group', { name: 'Ranked by' });
    expect(band).toHaveTextContent('SUM([Cost]) / 2');
    // A formula on one line: nothing more to fade.
    expect(band.querySelector('[data-cut]')).toBeNull();
    expect(screen.getByText(/a field you pick replaces it/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit ranking formula' }));
    expect(onEditFormula).toHaveBeenCalledWith(formula);

    await user.click(screen.getByText(DM.Commerce.Quantity.name));
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ aggregation: 'sum' }));
  });

  it('shows nothing over the fields for a field ranked by: the list marks it', () => {
    setup(measureFactory.sum(DM.Commerce.Quantity));

    expect(screen.queryByRole('group', { name: 'Ranked by' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Edit ranking formula' })).toBeNull();
  });

  it('does not fade a formula that ends on its second line, chips and all', () => {
    // Two lines with chips: 44 px, all of it in the box.
    const scroll = vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(44);
    const client = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(44);
    try {
      setup(
        measureFactory.customFormula('two', 'SUM([Cost]) / COUNT([Cost])', {
          '[Cost]': DM.Commerce.Cost,
        }),
      );

      expect(
        screen.getByRole('group', { name: 'Ranked by' }).querySelector('[data-cut]'),
      ).toBeNull();
    } finally {
      scroll.mockRestore();
      client.mockRestore();
    }
  });

  it('cuts a formula longer than two lines after two, the second fading out', () => {
    // jsdom lays nothing out: the formula runs to three lines in a box of two.
    const scroll = vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(60);
    const client = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(40);
    try {
      setup(
        measureFactory.customFormula('long', '(SUM([Cost]) - AVG([Cost])) / SUM([Cost]) * 100', {
          '[Cost]': DM.Commerce.Cost,
        }),
      );

      const band = screen.getByRole('group', { name: 'Ranked by' });
      expect(band.querySelector('[data-cut]')).not.toBeNull();
    } finally {
      scroll.mockRestore();
      client.mockRestore();
    }
  });

  it('opens the formula editor from fx, and goes back on Back', async () => {
    const { onCreateFormula, onBack, onPick, user } = setup();

    await user.click(screen.getByRole('button', { name: 'dataBrowser.formula' }));
    expect(onCreateFormula).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onPick).not.toHaveBeenCalled();
  });
});
