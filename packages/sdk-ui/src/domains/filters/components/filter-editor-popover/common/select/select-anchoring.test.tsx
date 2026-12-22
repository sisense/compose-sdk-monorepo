/** @vitest-environment jsdom */
import type { ReactElement } from 'react';

import { screen, waitFor } from '@testing-library/react';

import { setup, setupI18nMock } from '@/__test-helpers__';

import { CalendarRangeSelect } from './calendar-select/calendar-range-select';
import { CalendarSelect } from './calendar-select/calendar-select';
import { CalendarSelectTypes } from './calendar-select/types';
import { SearchableMultiSelect } from './searchable-multi-select';
import { SearchableSingleSelect } from './searchable-single-select';
import { SingleSelect } from './single-select';
import type { SelectItem } from './types';

setupI18nMock();

const items: SelectItem<string>[] = [{ value: 'Alpha' }, { value: 'Beta' }];
const FIELD_WIDTH = 150;

const singleSelect = <SingleSelect<string> items={items} value="Alpha" aria-label="Field" />;
const searchableSingleSelect = <SearchableSingleSelect<string> items={items} value="Alpha" />;
const searchableMultiSelect = <SearchableMultiSelect<string> items={items} values={['Alpha']} />;

/** Every list of the filter editor opens in a popper anchored to its field. */
describe.each<{ name: string; list: ReactElement; field: string }>([
  { name: 'SingleSelect', list: singleSelect, field: 'Field' },
  {
    name: 'SearchableSingleSelect',
    list: searchableSingleSelect,
    field: 'Searchable single-select',
  },
  { name: 'SearchableMultiSelect', list: searchableMultiSelect, field: 'Searchable multi-select' },
  {
    name: 'CalendarSelect',
    list: <CalendarSelect type={CalendarSelectTypes.SINGLE_SELECT} aria-label="Field" />,
    field: 'Field',
  },
  // Both fields share one calendar, anchored to the row that holds them.
  {
    name: 'CalendarRangeSelect',
    list: <CalendarRangeSelect fromLabel="From" toLabel="To" />,
    field: 'From',
  },
])('$name', ({ list, field }) => {
  it('opens its popper anchored to its field', async () => {
    const { user } = setup(list);

    await user.click(screen.getByLabelText(field));

    // Popper.js positions, and marks with a placement, only a popper that has an anchor element.
    await waitFor(() =>
      expect(screen.getByRole('tooltip')).toHaveAttribute('data-popper-placement'),
    );
  });
});

/** A list of items is as wide as its field at least, and twice as wide at most. */
describe.each<{ name: string; list: ReactElement; field: string; content: string }>([
  { name: 'SingleSelect', list: singleSelect, field: 'Field', content: 'Single-select content' },
  {
    name: 'SearchableSingleSelect',
    list: searchableSingleSelect,
    field: 'Searchable single-select',
    content: 'Searchable single-select content',
  },
  {
    name: 'SearchableMultiSelect',
    list: searchableMultiSelect,
    field: 'Searchable multi-select',
    content: 'Searchable multi-select content',
  },
])('$name', ({ list, field, content }) => {
  it('sizes its list by the width of its field', async () => {
    const { user } = setup(list);
    const fieldElement = screen.getByLabelText(field);
    vi.spyOn(fieldElement, 'clientWidth', 'get').mockReturnValue(FIELD_WIDTH);

    await user.click(fieldElement);

    expect(await screen.findByLabelText(content)).toHaveStyle({
      minWidth: `${FIELD_WIDTH}px`,
      maxWidth: `${FIELD_WIDTH * 2}px`,
    });
  });
});
