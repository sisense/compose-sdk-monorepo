/** @vitest-environment jsdom */
import type { ComponentType } from 'react';

import type { Filter } from '@sisense/sdk-data';
import { filterFactory } from '@sisense/sdk-data';
import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import * as jaqlCategoryId from '@/__mocks__/data/mock-jaql-category-id.json';
import { mockToken, mockUrl, server } from '@/__mocks__/msw';
import { setup } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { SisenseContextProvider } from '@/infra/contexts/sisense-context/sisense-context-provider';
import type { SisenseContextProviderProps } from '@/props';

import { MembersSection } from './members-section.js';
import { NumericConditionSection } from './numeric-condition-section/numeric-condition-section.js';
import { TextConditionSection } from './text-condition-section.js';

const contextProviderProps: SisenseContextProviderProps = {
  url: mockUrl,
  token: mockToken,
  defaultDataSource: 'Sample ECommerce',
  appConfig: {
    queryCacheConfig: { enabled: false },
    trackingConfig: { enabled: false },
  },
};

type SectionProps = {
  filter: Filter;
  selected: boolean;
  multiSelectEnabled: boolean;
  onChange: (filter: Filter | null) => void;
};

/** Reads the members shown in the select of the given mode. */
const getSelectedValue = async (select: string) =>
  within(await screen.findByLabelText(select)).getByLabelText('Value').textContent;

/**
 * Each section that lists members keeps them when the multiselect toggle is turned off, except
 * the one being edited, which keeps the first member in sort order and reports the new filter.
 */
describe.each<{ name: string; Section: ComponentType<SectionProps>; filter: Filter }>([
  {
    name: 'MembersSection',
    Section: MembersSection,
    filter: filterFactory.members(DM.Commerce.CategoryID, ['2', '1']),
  },
  {
    name: 'NumericConditionSection',
    Section: NumericConditionSection,
    filter: filterFactory.members(DM.Commerce.CategoryID, ['2', '1'], { excludeMembers: true }),
  },
  {
    name: 'TextConditionSection',
    Section: TextConditionSection,
    filter: filterFactory.members(DM.Commerce.AgeRange, ['2', '1'], { excludeMembers: true }),
  },
])('$name when the multiselect toggle is turned off', ({ Section, filter }) => {
  const onChange = vi.fn();

  const sectionTree = (multiSelectEnabled: boolean, selected: boolean) => (
    <SisenseContextProvider {...contextProviderProps}>
      <Section
        filter={filter}
        selected={selected}
        multiSelectEnabled={multiSelectEnabled}
        onChange={onChange}
      />
    </SisenseContextProvider>
  );

  beforeEach(() => {
    onChange.mockClear();
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlCategoryId)),
    );
  });

  it('should keep only the first member, and report it once, while the section is selected', async () => {
    const { rerender } = setup(sectionTree(true, true));
    expect(await getSelectedValue('Searchable multi-select')).toBe('2, 1');

    rerender(sectionTree(false, true));

    expect(await getSelectedValue('Searchable single-select')).toBe('1');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        members: ['1'],
        config: expect.objectContaining({ enableMultiSelection: false }),
      }),
    );
  });

  it('should leave the members as they are while the section is not selected', async () => {
    const { rerender } = setup(sectionTree(true, false));
    expect(await getSelectedValue('Searchable multi-select')).toBe('2, 1');

    rerender(sectionTree(false, false));
    await screen.findByLabelText('Searchable single-select');
    // A single-select shows one member whatever it holds: turning multiselect back on shows all.
    rerender(sectionTree(true, false));

    expect(await getSelectedValue('Searchable multi-select')).toBe('2, 1');
    expect(onChange).not.toHaveBeenCalled();
  });
});
