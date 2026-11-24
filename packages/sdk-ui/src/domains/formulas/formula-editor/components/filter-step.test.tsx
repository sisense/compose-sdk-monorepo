import { createAttribute, type Filter, filterFactory } from '@sisense/sdk-data';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { RankingMeasureHost } from '@/domains/filters/components/filter-editor-popover/types';

import { FilterStep } from './filter-step';

// The filter editor is CSDK's own and tested with it; here it only has to hand back a filter and
// talk to the ranking host the step gives it.
vi.mock('@/domains/filters/components/filter-editor-popover/filter-editor', () => ({
  FilterEditor: ({
    onChange,
    rankingMeasureHost,
  }: {
    onChange: (filter: Filter | null) => void;
    rankingMeasureHost: RankingMeasureHost;
  }) => (
    <>
      <button type="button" onClick={() => onChange(null)}>
        Make the filter invalid
      </button>
      <button
        type="button"
        onClick={() => {
          onChange(null);
          rankingMeasureHost.onWaitingChange?.(true);
        }}
      >
        Pick Top
      </button>
      <button
        type="button"
        onClick={() => rankingMeasureHost.pick({ current: null, dataSources: [], onPick: vi.fn() })}
      >
        Ranked by
      </button>
    </>
  ),
}));

const brand = createAttribute({
  name: 'Brand',
  type: 'text-attribute',
  expression: '[Commerce.Brand]',
  dataSource: { title: 'Sample ECommerce', live: false },
});

const setup = () => {
  const onApply = vi.fn();
  const onBack = vi.fn();
  const onOpenRankedBy = vi.fn();
  const filter = filterFactory.members(brand, ['Apple']);
  render(
    <FilterStep
      name="Brand"
      source={{ dataSource: 'Sample ECommerce', table: 'Commerce', column: 'Brand', type: 'text' }}
      filter={filter}
      onOpenRankedBy={onOpenRankedBy}
      onApply={onApply}
      onBack={onBack}
    />,
  );
  return { filter, onApply, onBack, onOpenRankedBy, user: userEvent.setup() };
};

describe('FilterStep', () => {
  it('says where the values come from, and applies the filter', async () => {
    const { filter, onApply, user } = setup();

    expect(screen.getByText('Sample ECommerce')).toBeInTheDocument();
    expect(screen.getByText('Commerce')).toBeInTheDocument();
    expect(screen.getByText(/the rest of the formula is not filtered/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    expect(onApply).toHaveBeenCalledWith(filter);
  });

  it('holds Apply back while the filter is not valid, and steps back on Back', async () => {
    const { onApply, onBack, user } = setup();

    await user.click(screen.getByRole('button', { name: 'Make the filter invalid' }));
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
    expect(screen.queryByText(/Apply waits/)).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalled();
    expect(onApply).not.toHaveBeenCalled();
  });

  it('says what Apply waits for while a ranking has no measure, and hands Ranked by on', async () => {
    const { onOpenRankedBy, user } = setup();

    await user.click(screen.getByRole('button', { name: 'Pick Top' }));
    expect(screen.getByText('Apply waits for what to rank Brand by.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Ranked by' }));
    expect(onOpenRankedBy).toHaveBeenCalledWith(
      expect.objectContaining({ current: null, dataSources: [] }),
    );
  });
});
