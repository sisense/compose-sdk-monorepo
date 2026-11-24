/** @vitest-environment jsdom */
import type { ReactElement } from 'react';

import { screen, waitFor } from '@testing-library/react';

import { setup, setupI18nMock } from '@/__test-helpers__';

import { CalendarRangeSelect } from './calendar-select/calendar-range-select';
import { SearchableMultiSelect } from './searchable-multi-select';
import { SearchableSingleSelect } from './searchable-single-select';
import { SingleSelect } from './single-select';
import type { SelectItem } from './types';

setupI18nMock();

const items: SelectItem<string>[] = [{ value: 'Alpha' }, { value: 'Beta' }];
const byLabel = (label: string) => () => screen.queryByLabelText(label);

/**
 * Each list of the filter editor opens from a field inside the dialog that holds the editor. A
 * press on the field focuses that dialog, which closes on Escape too: the list must take the key.
 */
describe.each<{ name: string; list: ReactElement; field: string; content: () => Element | null }>([
  {
    name: 'SingleSelect',
    list: <SingleSelect<string> items={items} value="Alpha" />,
    field: 'Value',
    content: byLabel('Single-select content'),
  },
  {
    name: 'SearchableSingleSelect',
    list: <SearchableSingleSelect<string> items={items} value="Alpha" />,
    field: 'Searchable single-select',
    content: byLabel('Searchable single-select content'),
  },
  {
    name: 'SearchableMultiSelect',
    list: <SearchableMultiSelect<string> items={items} values={['Alpha']} />,
    field: 'Searchable multi-select',
    content: byLabel('Searchable multi-select content'),
  },
  {
    name: 'CalendarRangeSelect',
    list: <CalendarRangeSelect fromLabel="From" toLabel="To" />,
    field: 'From',
    content: () => document.querySelector('.react-datepicker'),
  },
])('$name', ({ list, field, content }) => {
  it('closes on Escape without letting the key reach the dialog it opened in', async () => {
    const onDialogKey = vi.fn();
    const { user } = setup(
      <div role="dialog" aria-label="Editor" tabIndex={-1} onKeyDown={onDialogKey}>
        {list}
      </div>,
    );

    await user.click(screen.getByLabelText(field));
    await waitFor(() => expect(content()).not.toBeNull());
    await user.keyboard('{Escape}');

    await waitFor(() => expect(content()).toBeNull());
    expect(onDialogKey).not.toHaveBeenCalled();
  });
});
