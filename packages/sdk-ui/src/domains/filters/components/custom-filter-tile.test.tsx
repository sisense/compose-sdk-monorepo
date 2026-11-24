import { createAttribute, type Filter, filterFactory } from '@sisense/sdk-data';
import { fireEvent, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { mockToken, mockUrl } from '@/__mocks__/msw';
import { MockedSisenseContextProvider } from '@/__test-helpers__';
import type { SisenseContextProviderProps } from '@/props';

import { CustomFilterTile } from './custom-filter-tile.js';

const filter = {
  attribute: { name: 'mockAttribute', title: 'mockAttribute' },
  jaql: () => ({ jaql: { filter: 'mockJaql' } }),
  config: { disabled: false },
} as Filter;

const contextProviderProps: SisenseContextProviderProps = {
  url: mockUrl,
  token: mockToken,
  appConfig: {
    queryCacheConfig: { enabled: false },
    trackingConfig: { enabled: false },
  },
};

describe('CustomFilterTile', () => {
  it('should render a CustomFilterTile component', async () => {
    const { getByText } = render(
      <MockedSisenseContextProvider {...contextProviderProps}>
        <CustomFilterTile filter={filter} onUpdate={() => {}} />
      </MockedSisenseContextProvider>,
    );
    expect(getByText('mockAttribute')).toBeInTheDocument();
  });

  it('should show filter jaql in expanded state', async () => {
    const { getByText, getByTestId } = render(
      <MockedSisenseContextProvider {...contextProviderProps}>
        <CustomFilterTile
          filter={filter}
          onUpdate={() => {}}
          tileDesignOptions={{ header: { isCollapsible: true } }}
        />
      </MockedSisenseContextProvider>,
    );
    const button = getByTestId('expand-collapse-button');
    fireEvent.click(button);
    expect(getByText('"mockJaql"')).toBeInTheDocument();
  });

  it('should not have a delete button by default', async () => {
    const { queryByTestId } = render(
      <MockedSisenseContextProvider {...contextProviderProps}>
        <CustomFilterTile filter={filter} onUpdate={() => {}} />
      </MockedSisenseContextProvider>,
    );
    const deleteButton = queryByTestId('filter-delete-button');
    expect(deleteButton).not.toBeInTheDocument();
  });

  it('should render a CustomFilterTile with delete button', async () => {
    const { findByTestId } = render(
      <MockedSisenseContextProvider {...contextProviderProps}>
        <CustomFilterTile filter={filter} onUpdate={() => {}} onDelete={() => {}} />
      </MockedSisenseContextProvider>,
    );
    const deleteButton = await findByTestId('filter-delete-button');
    expect(deleteButton).toBeInTheDocument();
  });

  it('should call onDelete when delete button is clicked', async () => {
    const onDelete = vi.fn();
    const { findByTestId } = render(
      <MockedSisenseContextProvider {...contextProviderProps}>
        <CustomFilterTile filter={filter} onUpdate={() => {}} onDelete={onDelete} />
      </MockedSisenseContextProvider>,
    );
    const deleteButton = await findByTestId('filter-delete-button');
    fireEvent.click(deleteButton);
    expect(onDelete).toHaveBeenCalled();
  });

  it('should call "onEdit" when edit button is clicked', async () => {
    const onEditMock = vi.fn();
    const { findByTestId } = render(
      <MockedSisenseContextProvider {...contextProviderProps}>
        <CustomFilterTile filter={filter} onUpdate={() => {}} onEdit={onEditMock} />
      </MockedSisenseContextProvider>,
    );
    const editButton = await findByTestId('filter-edit-button');
    fireEvent.click(editButton);
    expect(onEditMock).toHaveBeenCalled();
  });

  it('shows menu in tile when lock action is enabled in config', async () => {
    const config = { actions: { lockFilter: { enabled: true } } };
    const { findByLabelText } = render(
      <MockedSisenseContextProvider {...contextProviderProps}>
        <CustomFilterTile filter={filter} onUpdate={() => {}} config={config} />
      </MockedSisenseContextProvider>,
    );
    expect(await findByLabelText('Filter tile menu')).toBeInTheDocument();
  });
  it('should show the filter jaql without its internal properties and leave the filter as it was', async () => {
    const customFilter = filterFactory.customFilter(
      createAttribute({
        name: 'Condition',
        type: 'text-attribute',
        expression: '[Commerce.Condition]',
      }),
      { custom: true, isAdvanced: true, members: ['New', 'Used'] },
    );
    const { getByText, getByTestId } = render(
      <MockedSisenseContextProvider {...contextProviderProps}>
        <CustomFilterTile
          filter={customFilter}
          onUpdate={() => {}}
          tileDesignOptions={{ header: { isCollapsible: true } }}
        />
      </MockedSisenseContextProvider>,
    );
    await userEvent.click(getByTestId('expand-collapse-button'));

    expect(JSON.parse(getByText(/"members"/).textContent ?? '')).toEqual({
      members: ['New', 'Used'],
    });
    expect(customFilter.jaql().jaql.filter).toMatchObject({ custom: true, isAdvanced: true });
  });

  it('should leave all three internal properties out of the display and keep them in the stored jaql', async () => {
    const stored = {
      custom: true,
      isAdvanced: true,
      filterType: 'advanced',
      members: ['New', 'Used'],
    };
    const storedFilter = filterFactory.customFilter(
      createAttribute({
        name: 'Condition',
        type: 'text-attribute',
        expression: '[Commerce.Condition]',
      }),
      { members: ['New', 'Used'] },
    );
    const storedJaql = storedFilter.jaql();
    vi.spyOn(storedFilter, 'jaql').mockReturnValue({
      ...storedJaql,
      jaql: { ...storedJaql.jaql, filter: stored },
    });
    const { getByText, getByTestId } = render(
      <MockedSisenseContextProvider {...contextProviderProps}>
        <CustomFilterTile
          filter={storedFilter}
          onUpdate={() => {}}
          tileDesignOptions={{ header: { isCollapsible: true } }}
        />
      </MockedSisenseContextProvider>,
    );
    await userEvent.click(getByTestId('expand-collapse-button'));

    expect(JSON.parse(getByText(/"members"/).textContent ?? '')).toEqual({
      members: ['New', 'Used'],
    });
    expect(stored).toEqual({
      custom: true,
      isAdvanced: true,
      filterType: 'advanced',
      members: ['New', 'Used'],
    });
  });
});
