/** @vitest-environment jsdom */
// The action end to end on a real filter tile: tile menu → menu item → confirmation dialog.
// What the unit tests of the hook and of the dialog cannot show is where keyboard focus ends up
// once the dialog is gone: the menu item that opened it no longer exists by then.
import { useState } from 'react';

import { filterFactory } from '@sisense/sdk-data';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MockedSisenseContextProvider } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { FilterTile } from '@/domains/filters/components/filter-tile/filter-tile.js';
import { MenuProvider } from '@/infra/contexts/menu-provider/menu-provider.js';

import { ConvertToWidgetDialog } from './convert-to-widget-dialog';
import { useConvertFilterToWidget } from './use-convert-filter-to-widget';

const addWidget = vi.fn();
const setFilters = vi.fn();

beforeEach(() => {
  addWidget.mockClear();
  setFilters.mockClear();
});

const Harness = () => {
  // A custom filter (its tile runs no query): converting it needs the dialog.
  const [filter] = useState(() =>
    filterFactory.customFilter(
      DM.Commerce.Revenue,
      { custom: true, isAdvanced: true, members: ['a'] },
      { guid: 'revenue' },
    ),
  );
  const { filterTilePropsMap, dialogProps } = useConvertFilterToWidget({
    enabled: true,
    filters: [filter],
    linkedFilterIds: [],
    widgetsLayout: { columns: [] },
    defaultDataSource: DM.DataSource,
    setFilters,
    addWidget,
  });

  return (
    <>
      <FilterTile
        filter={filter}
        onChange={vi.fn()}
        config={{
          ...filterTilePropsMap?.revenue?.config,
          actions: { lockFilter: { enabled: false } },
        }}
      />
      <ConvertToWidgetDialog {...dialogProps} />
    </>
  );
};

const openDialog = async (user: ReturnType<typeof userEvent.setup>) => {
  render(
    <MockedSisenseContextProvider>
      <MenuProvider>
        <Harness />
      </MenuProvider>
    </MockedSisenseContextProvider>,
  );
  const menuButton = await screen.findByLabelText('Filter tile menu');
  await user.click(menuButton);
  await user.click(await screen.findByText('Add to dashboard'));
  await screen.findByRole('dialog');
  return menuButton;
};

describe('Converting a filter to a widget from a real filter tile', () => {
  it('returns focus to the tile menu button when the dialog is cancelled', async () => {
    const user = userEvent.setup();
    const menuButton = await openDialog(user);

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(menuButton).toHaveFocus();
  });

  it('returns focus to the tile menu button when the dialog is confirmed', async () => {
    const user = userEvent.setup();
    const menuButton = await openDialog(user);

    await user.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(addWidget).toHaveBeenCalledTimes(1);
    expect(menuButton).toHaveFocus();
  });

  it('returns focus to the tile menu button when the dialog is dismissed with Escape', async () => {
    const user = userEvent.setup();
    const menuButton = await openDialog(user);

    await user.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(menuButton).toHaveFocus();
  });
});
