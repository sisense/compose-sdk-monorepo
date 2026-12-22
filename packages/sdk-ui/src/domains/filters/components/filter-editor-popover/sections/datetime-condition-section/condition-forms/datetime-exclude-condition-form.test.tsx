/** @vitest-environment jsdom */
import { DateLevels, filterFactory } from '@sisense/sdk-data';
import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import * as jaqlDateYears from '@/__mocks__/data/mock-jaql-date-years.json';
import { mockToken, mockUrl, server } from '@/__mocks__/msw';
import { setup } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { SisenseContextProvider } from '@/infra/contexts/sisense-context/sisense-context-provider';
import type { SisenseContextProviderProps } from '@/props';

import { FilterEditorContextProvider } from '../../../filter-editor-context.js';
import { DatetimeExcludeConditionForm } from './datetime-exclude-condition-form.js';

const contextProviderProps: SisenseContextProviderProps = {
  url: mockUrl,
  token: mockToken,
  defaultDataSource: 'Sample ECommerce',
};

describe('DatetimeExcludeConditionForm', () => {
  const filterChangeHandlerMock = vi.fn();
  const silentChangeHandlerMock = vi.fn();
  const excludeFilter = filterFactory.members(DM.Commerce.Date.Years, ['2023-01-01T00:00:00'], {
    excludeMembers: true,
  });

  beforeEach(() => {
    filterChangeHandlerMock.mockClear();
    silentChangeHandlerMock.mockClear();
    server.use(
      http.post('*/api/datasources/Sample%20ECommerce/jaql', () =>
        HttpResponse.json(jaqlDateYears),
      ),
    );
  });

  it('should render datetime exclude condition form', async () => {
    setup(
      <SisenseContextProvider {...contextProviderProps}>
        <FilterEditorContextProvider
          value={{
            defaultDataSource: null,
            dataSources: [],
            parentFilters: [],
            membersOnlyMode: false,
            rankingVisible: true,
          }}
        >
          <DatetimeExcludeConditionForm
            filter={excludeFilter}
            selected={true}
            multiSelectEnabled={true}
            onChange={filterChangeHandlerMock}
            onSilentChange={silentChangeHandlerMock}
          />
        </FilterEditorContextProvider>
      </SisenseContextProvider>,
    );

    const granularitySelect = await screen.findByLabelText('Condition select');
    expect(granularitySelect).toBeInTheDocument();
  });

  it('should display all granularities when no parent filters are present', async () => {
    const { user } = setup(
      <SisenseContextProvider {...contextProviderProps}>
        <FilterEditorContextProvider
          value={{
            defaultDataSource: null,
            dataSources: [],
            parentFilters: [],
            membersOnlyMode: false,
            rankingVisible: true,
          }}
        >
          <DatetimeExcludeConditionForm
            filter={excludeFilter}
            selected={true}
            multiSelectEnabled={true}
            onChange={filterChangeHandlerMock}
            onSilentChange={silentChangeHandlerMock}
          />
        </FilterEditorContextProvider>
      </SisenseContextProvider>,
    );

    const granularitySelect = await screen.findByLabelText('Condition select');
    await user.click(granularitySelect);

    // All granularities should be available
    const dropdownContent = await screen.findByLabelText('Single-select content');

    const availableGranularities = [
      'Year',
      'Quarter',
      'Month',
      'Week',
      'Day',
      'Hour (aggregated)',
      '15-min (aggregated)',
    ];
    availableGranularities.forEach((granularity) => {
      expect(within(dropdownContent).getByText(granularity)).toBeInTheDocument();
    });
  });

  it('should filter out restricted granularities when parent filters are present', async () => {
    // Parent filters with Years and Quarters granularities
    const yearsAttribute = DM.Commerce.Date.Years;
    const quartersAttribute = {
      ...DM.Commerce.Date.Years,
      granularity: DateLevels.Quarters,
    };

    const parentFilters = [
      filterFactory.members(yearsAttribute, ['2023-01-01T00:00:00']),
      filterFactory.members(quartersAttribute, ['2023-Q1']),
    ];

    const { user } = setup(
      <SisenseContextProvider {...contextProviderProps}>
        <FilterEditorContextProvider
          value={{
            defaultDataSource: null,
            dataSources: [],
            parentFilters,
            membersOnlyMode: false,
            rankingVisible: true,
          }}
        >
          <DatetimeExcludeConditionForm
            filter={excludeFilter}
            selected={true}
            multiSelectEnabled={true}
            onChange={filterChangeHandlerMock}
            onSilentChange={silentChangeHandlerMock}
          />
        </FilterEditorContextProvider>
      </SisenseContextProvider>,
    );

    const granularitySelect = await screen.findByLabelText('Condition select');
    await user.click(granularitySelect);

    // Years and Quarters should be filtered out, but other granularities should be available
    const dropdownContent = await screen.findByLabelText('Single-select content');

    const restrictedGranularities = ['Year', 'Quarter'];
    restrictedGranularities.forEach((granularity) => {
      expect(within(dropdownContent).queryByText(granularity)).not.toBeInTheDocument();
    });

    const availableGranularities = [
      'Month',
      'Week',
      'Day',
      'Hour (aggregated)',
      '15-min (aggregated)',
    ];
    availableGranularities.forEach((granularity) => {
      expect(within(dropdownContent).getByText(granularity)).toBeInTheDocument();
    });
  });

  it('should not filter granularities when parent filters have different attribute expressions', async () => {
    // Parent filters with different attribute expression
    const differentDateAttribute = {
      ...DM.Commerce.Date.Years,
      expression: '[OrderDate]',
      name: 'OrderDate',
    };

    const parentFilters = [filterFactory.members(differentDateAttribute, ['2023-01-01T00:00:00'])];

    const { user } = setup(
      <SisenseContextProvider {...contextProviderProps}>
        <FilterEditorContextProvider
          value={{
            defaultDataSource: null,
            dataSources: [],
            parentFilters,
            membersOnlyMode: false,
            rankingVisible: true,
          }}
        >
          <DatetimeExcludeConditionForm
            filter={excludeFilter}
            selected={true}
            multiSelectEnabled={true}
            onChange={filterChangeHandlerMock}
            onSilentChange={silentChangeHandlerMock}
          />
        </FilterEditorContextProvider>
      </SisenseContextProvider>,
    );

    const granularitySelect = await screen.findByLabelText('Condition select');
    await user.click(granularitySelect);

    // All granularities should be available since parent filter has different attribute
    const dropdownContent = await screen.findByLabelText('Single-select content');

    const availableGranularities = [
      'Year',
      'Quarter',
      'Month',
      'Week',
      'Day',
      'Hour (aggregated)',
      '15-min (aggregated)',
    ];
    availableGranularities.forEach((granularity) => {
      expect(within(dropdownContent).getByText(granularity)).toBeInTheDocument();
    });
  });

  it('should use filter granularity when parent filters are present (shouldMatchFilterGranularity)', async () => {
    // Test that when parent filters exist, the form uses the filter's existing granularity
    // Create proper months-level filter
    const monthsFilter = filterFactory.members(DM.Commerce.Date.Months, ['2023-01'], {
      excludeMembers: true,
    });

    const parentFilters = [filterFactory.members(DM.Commerce.Date.Years, ['2023-01-01T00:00:00'])];

    setup(
      <SisenseContextProvider {...contextProviderProps}>
        <FilterEditorContextProvider
          value={{
            defaultDataSource: null,
            dataSources: [],
            parentFilters,
            membersOnlyMode: false,
            rankingVisible: true,
          }}
        >
          <DatetimeExcludeConditionForm
            filter={monthsFilter}
            selected={true}
            multiSelectEnabled={true}
            onChange={filterChangeHandlerMock}
            onSilentChange={silentChangeHandlerMock}
          />
        </FilterEditorContextProvider>
      </SisenseContextProvider>,
    );

    const granularitySelect = await screen.findByLabelText('Condition select');
    const selectedValue = within(granularitySelect).getByLabelText('Value').textContent;

    // Should display the filter's current granularity (Month)
    expect(selectedValue).toBe('Month');
  });

  it('should default to Years granularity when no parent filters are present', async () => {
    // Test that when no parent filters exist, the form defaults to Years granularity
    const basicFilter = filterFactory.members(DM.Commerce.Date.Years, ['2023-01-01T00:00:00'], {
      excludeMembers: true,
    });

    setup(
      <SisenseContextProvider {...contextProviderProps}>
        <FilterEditorContextProvider
          value={{
            defaultDataSource: null,
            dataSources: [],
            parentFilters: [],
            membersOnlyMode: false,
            rankingVisible: true,
          }}
        >
          <DatetimeExcludeConditionForm
            filter={basicFilter}
            selected={true}
            multiSelectEnabled={true}
            onChange={filterChangeHandlerMock}
            onSilentChange={silentChangeHandlerMock}
          />
        </FilterEditorContextProvider>
      </SisenseContextProvider>,
    );

    const granularitySelect = await screen.findByLabelText('Condition select');
    const selectedValue = within(granularitySelect).getByLabelText('Value').textContent;

    // Should default to Year when no parent filters
    expect(selectedValue).toBe('Year');
  });

  it('should render with multi-select enabled', async () => {
    setup(
      <SisenseContextProvider {...contextProviderProps}>
        <FilterEditorContextProvider
          value={{
            defaultDataSource: null,
            dataSources: [],
            parentFilters: [],
            membersOnlyMode: false,
            rankingVisible: true,
          }}
        >
          <DatetimeExcludeConditionForm
            filter={excludeFilter}
            selected={true}
            multiSelectEnabled={true}
            onChange={filterChangeHandlerMock}
            onSilentChange={silentChangeHandlerMock}
          />
        </FilterEditorContextProvider>
      </SisenseContextProvider>,
    );

    const multiSelect = await screen.findByLabelText('Searchable multi-select');
    expect(multiSelect).toBeInTheDocument();
  });

  it('should list the excluded members formatted by their granularity', async () => {
    const { user } = setup(
      <SisenseContextProvider {...contextProviderProps}>
        <FilterEditorContextProvider
          value={{
            defaultDataSource: null,
            dataSources: [],
            parentFilters: [],
            membersOnlyMode: false,
            rankingVisible: true,
          }}
        >
          <DatetimeExcludeConditionForm
            filter={excludeFilter}
            selected={true}
            multiSelectEnabled={true}
            onChange={filterChangeHandlerMock}
            onSilentChange={silentChangeHandlerMock}
          />
        </FilterEditorContextProvider>
      </SisenseContextProvider>,
    );

    await user.click(await screen.findByLabelText('Searchable multi-select'));
    const content = await screen.findByLabelText('Searchable multi-select content');
    // An excluded member shows formatted by its granularity even before the query lists it
    expect(await within(content).findByText('2023')).toBeInTheDocument();
    expect(within(content).queryByText('2023-01-01T00:00:00')).not.toBeInTheDocument();
  });

  it('should render with single-select when multi-select is disabled', async () => {
    setup(
      <SisenseContextProvider {...contextProviderProps}>
        <FilterEditorContextProvider
          value={{
            defaultDataSource: null,
            dataSources: [],
            parentFilters: [],
            membersOnlyMode: false,
            rankingVisible: true,
          }}
        >
          <DatetimeExcludeConditionForm
            filter={excludeFilter}
            selected={true}
            multiSelectEnabled={false}
            onChange={filterChangeHandlerMock}
            onSilentChange={silentChangeHandlerMock}
          />
        </FilterEditorContextProvider>
      </SisenseContextProvider>,
    );

    const singleSelect = await screen.findByLabelText('Searchable single-select');
    expect(singleSelect).toBeInTheDocument();
  });

  it('should change granularity and update filter', async () => {
    const { user } = setup(
      <SisenseContextProvider {...contextProviderProps}>
        <FilterEditorContextProvider
          value={{
            defaultDataSource: null,
            dataSources: [],
            parentFilters: [],
            membersOnlyMode: false,
            rankingVisible: true,
          }}
        >
          <DatetimeExcludeConditionForm
            filter={excludeFilter}
            selected={true}
            multiSelectEnabled={true}
            onChange={filterChangeHandlerMock}
            onSilentChange={silentChangeHandlerMock}
          />
        </FilterEditorContextProvider>
      </SisenseContextProvider>,
    );

    const granularitySelect = await screen.findByLabelText('Condition select');
    await user.click(granularitySelect);

    const dropdownContent = await screen.findByLabelText('Single-select content');
    await user.click(within(dropdownContent).getByText('Month'));

    // Should call onChange with updated filter
    expect(filterChangeHandlerMock).toHaveBeenCalled();
  });
  it('should narrow the members query by the parent filters', async () => {
    const jaqlRequests: unknown[] = [];
    server.use(
      http.post('*/api/datasources/Sample%20ECommerce/jaql', async ({ request }) => {
        jaqlRequests.push(await request.json());
        return HttpResponse.json(jaqlDateYears);
      }),
    );
    const parentFilters = [filterFactory.members(DM.Commerce.Gender, ['Female'])];

    setup(
      <SisenseContextProvider {...contextProviderProps}>
        <FilterEditorContextProvider
          value={{
            defaultDataSource: null,
            dataSources: [],
            parentFilters,
            membersOnlyMode: false,
            rankingVisible: true,
          }}
        >
          <DatetimeExcludeConditionForm
            filter={excludeFilter}
            selected={true}
            multiSelectEnabled={true}
            onChange={filterChangeHandlerMock}
            onSilentChange={silentChangeHandlerMock}
          />
        </FilterEditorContextProvider>
      </SisenseContextProvider>,
    );

    await waitFor(() => expect(jaqlRequests).toHaveLength(1));
    expect(jaqlRequests[0]).toEqual(
      expect.objectContaining({
        metadata: [
          expect.objectContaining({
            jaql: expect.objectContaining({
              dim: DM.Commerce.Date.Years.expression,
              level: 'years',
            }),
          }),
          expect.objectContaining({
            jaql: expect.objectContaining({
              dim: DM.Commerce.Gender.expression,
              filter: { members: ['Female'] },
            }),
            panel: 'scope',
          }),
        ],
      }),
    );
  });

  describe('at Day granularity', () => {
    const daysExcludeFilter = filterFactory.members(
      DM.Commerce.Date.Days,
      ['2013-11-04T00:00:00'],
      { excludeMembers: true },
    );

    const renderDaysForm = (multiSelectEnabled: boolean) => {
      const { user } = setup(
        <SisenseContextProvider {...contextProviderProps}>
          <FilterEditorContextProvider
            value={{
              defaultDataSource: null,
              dataSources: [],
              parentFilters: [],
              membersOnlyMode: false,
              rankingVisible: true,
            }}
          >
            <DatetimeExcludeConditionForm
              filter={daysExcludeFilter}
              selected={true}
              multiSelectEnabled={multiSelectEnabled}
              onChange={filterChangeHandlerMock}
              onSilentChange={silentChangeHandlerMock}
            />
          </FilterEditorContextProvider>
        </SisenseContextProvider>,
      );

      /**
       * Opens the calendar popover, which starts on the selected member's month. Days 8-30 are
       * unique within a Nov 2013 grid, unlike the adjacent-month days it also renders.
       */
      const openCalendar = async (label: string) => {
        await user.click(await screen.findByLabelText(label));

        return screen.findByLabelText('date range filter calendar container');
      };

      return { openCalendar, user };
    };

    it('should keep a single member when multi-select is disabled', async () => {
      const { openCalendar, user } = renderDaysForm(false);

      const calendar = await openCalendar('Calendar single-select');
      await user.click(within(calendar).getByText('8'));
      await user.click(within(calendar).getByText('12'));

      expect(filterChangeHandlerMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ members: ['2013-11-12T00:00:00'] }),
      );
    });

    it('should accumulate members when multi-select is enabled', async () => {
      const { openCalendar, user } = renderDaysForm(true);

      const calendar = await openCalendar('Calendar multi-select');
      await user.click(within(calendar).getByText('8'));
      await user.click(within(calendar).getByText('12'));

      expect(filterChangeHandlerMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          members: ['2013-11-04T00:00:00', '2013-11-08T00:00:00', '2013-11-12T00:00:00'],
        }),
      );
    });
  });

  describe('when the multiselect toggle changes', () => {
    const multiMemberFilter = filterFactory.members(
      DM.Commerce.Date.Years,
      ['2013-01-01T00:00:00', '2012-01-01T00:00:00'],
      { excludeMembers: true },
    );

    const formTree = (multiSelectEnabled: boolean, selected: boolean) => (
      <SisenseContextProvider {...contextProviderProps}>
        <FilterEditorContextProvider
          value={{
            defaultDataSource: null,
            dataSources: [],
            parentFilters: [],
            membersOnlyMode: false,
            rankingVisible: true,
          }}
        >
          <DatetimeExcludeConditionForm
            filter={multiMemberFilter}
            selected={selected}
            multiSelectEnabled={multiSelectEnabled}
            onChange={filterChangeHandlerMock}
            onSilentChange={silentChangeHandlerMock}
          />
        </FilterEditorContextProvider>
      </SisenseContextProvider>
    );

    const trimmedFilter = expect.objectContaining({
      members: ['2012-01-01T00:00:00'],
      config: expect.objectContaining({ enableMultiSelection: false, excludeMembers: true }),
    });

    it('should report the rebuilt filter silently while its section is not selected', async () => {
      const { rerender } = setup(formTree(true, false));
      await screen.findByLabelText('Searchable multi-select');

      rerender(formTree(false, false));

      expect(silentChangeHandlerMock).toHaveBeenLastCalledWith(trimmedFilter);
      expect(filterChangeHandlerMock).not.toHaveBeenCalled();
    });

    it('should report the rebuilt filter normally while its section is selected', async () => {
      const { rerender } = setup(formTree(true, true));
      await screen.findByLabelText('Searchable multi-select');

      rerender(formTree(false, true));

      expect(filterChangeHandlerMock).toHaveBeenLastCalledWith(trimmedFilter);
      expect(silentChangeHandlerMock).not.toHaveBeenCalled();
    });

    it('should keep only the first member and report the rebuilt filter once', async () => {
      const { rerender } = setup(formTree(true, false));
      const selectedValue = async (select: string) =>
        within(await screen.findByLabelText(select)).getByLabelText('Value').textContent;
      expect(await selectedValue('Searchable multi-select')).toBe('2013, 2012');

      rerender(formTree(false, false));
      await screen.findByLabelText('Searchable single-select');
      // A single-select shows one member whatever it holds: turning multiselect back on shows all.
      rerender(formTree(true, false));

      expect(await selectedValue('Searchable multi-select')).toBe('2012');
      expect(silentChangeHandlerMock).toHaveBeenCalledTimes(2);
      expect(silentChangeHandlerMock).toHaveBeenNthCalledWith(1, trimmedFilter);
    });
  });
});
