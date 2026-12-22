import { useState } from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { MockedSisenseContextProvider } from '@/__test-helpers__';
import { getDefaultThemeSettings } from '@/infra/contexts/theme-provider/default-theme-settings';

import { type BrowserFilterOption, BrowserFilterSelect } from './browser-filter-select';
import { resolveBrowserTheme } from './resolve-browser-theme';

const theme = resolveBrowserTheme(getDefaultThemeSettings());

const OPTIONS: readonly BrowserFilterOption<string>[] = [
  { value: 'ecommerce', label: 'Sample ECommerce' },
  { value: 'healthcare', label: 'Sample Healthcare' },
  { value: 'retail', label: 'Retail' },
];

type Setup = { initialValues?: string[]; isDisabled?: boolean };

const renderFilter = ({ initialValues = [], isDisabled }: Setup = {}) => {
  const onChange = vi.fn();
  const Harness = () => {
    const [values, setValues] = useState<string[]>(initialValues);
    return (
      <BrowserFilterSelect
        label="Data source"
        options={OPTIONS}
        values={values}
        isDisabled={isDisabled}
        theme={theme}
        onChange={(next) => {
          onChange(next);
          setValues(next);
        }}
      />
    );
  };
  render(
    <MockedSisenseContextProvider>
      <button type="button">Outside</button>
      <Harness />
    </MockedSisenseContextProvider>,
  );
  return { onChange };
};

const optionNames = () => screen.queryAllByRole('option').map((option) => option.textContent);

describe('BrowserFilterSelect', () => {
  const user = userEvent.setup();

  it('reads its name, and its name with the count once values are picked', () => {
    renderFilter({ initialValues: ['retail', 'ecommerce'] });

    const filter = screen.getByRole('combobox', { name: 'Data source (2)' });
    expect(filter).toHaveAttribute('aria-expanded', 'false');
    expect(filter).toHaveAttribute('title', 'Sample ECommerce, Retail');
  });

  it('opens a list of its values, and picks several of them', async () => {
    const { onChange } = renderFilter();

    await user.click(screen.getByRole('combobox', { name: 'Data source' }));
    expect(screen.getByRole('listbox', { name: 'Data source' })).toHaveAttribute(
      'aria-multiselectable',
      'true',
    );
    expect(optionNames()).toEqual(['Sample ECommerce', 'Sample Healthcare', 'Retail']);

    await user.click(screen.getByRole('option', { name: 'Retail' }));
    await user.click(screen.getByRole('option', { name: 'Sample ECommerce' }));

    expect(onChange).toHaveBeenLastCalledWith(['retail', 'ecommerce']);
    expect(screen.getByRole('option', { name: 'Retail' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('combobox', { name: 'Data source (2)' })).toBeInTheDocument();
  });

  it('takes a value off when it is picked again', async () => {
    const { onChange } = renderFilter({ initialValues: ['retail', 'ecommerce'] });

    await user.click(screen.getByRole('combobox', { name: 'Data source (2)' }));
    await user.click(screen.getByRole('option', { name: 'Retail' }));

    expect(onChange).toHaveBeenLastCalledWith(['ecommerce']);
  });

  it('narrows its list by the search inside it, whatever the case', async () => {
    renderFilter();
    await user.click(screen.getByRole('combobox', { name: 'Data source' }));

    await user.type(screen.getByRole('searchbox', { name: 'Search Data source' }), 'SAMPLE');

    expect(optionNames()).toEqual(['Sample ECommerce', 'Sample Healthcare']);
  });

  it('says when its search leaves no value, and opens again with every value', async () => {
    renderFilter();
    const filter = screen.getByRole('combobox', { name: 'Data source' });
    await user.click(filter);

    await user.type(screen.getByRole('searchbox', { name: 'Search Data source' }), 'zzz');
    expect(optionNames()).toEqual([]);
    expect(screen.getByText('No matches')).toBeInTheDocument();

    await user.click(filter);
    await user.click(filter);
    expect(screen.getByRole('searchbox', { name: 'Search Data source' })).toHaveValue('');
    expect(optionNames()).toHaveLength(3);
  });

  it('is worked by the keys: arrows to move, Enter to pick, Escape to close', async () => {
    const { onChange } = renderFilter();
    const filter = screen.getByRole('combobox', { name: 'Data source' });
    filter.focus();

    await user.keyboard('{ArrowDown}');
    expect(filter).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(['healthcare']);

    await user.keyboard('{Escape}');
    expect(filter).toHaveAttribute('aria-expanded', 'false');
    expect(filter).toHaveFocus();
  });

  it('keeps an Escape that closes its list from the dialog round it', async () => {
    const onDialogKeyDown = vi.fn();
    render(
      <MockedSisenseContextProvider>
        {/* A dialog that closes on Escape listens round its content. */}
        <div role="presentation" onKeyDown={(event) => onDialogKeyDown(event.key)}>
          <BrowserFilterSelect
            label="Data source"
            options={OPTIONS}
            values={[]}
            theme={theme}
            onChange={vi.fn()}
          />
        </div>
      </MockedSisenseContextProvider>,
    );

    await user.click(screen.getByRole('combobox', { name: 'Data source' }));
    await user.keyboard('{Escape}');

    expect(onDialogKeyDown).not.toHaveBeenCalledWith('Escape');
  });

  it('picks from the search field with the keys, where Space is typed', async () => {
    const { onChange } = renderFilter();
    await user.click(screen.getByRole('combobox', { name: 'Data source' }));
    const search = screen.getByRole('searchbox', { name: 'Search Data source' });

    await user.type(search, 'sample h');
    expect(search).toHaveValue('sample h');
    await user.keyboard('{ArrowDown}{Enter}');

    expect(onChange).toHaveBeenLastCalledWith(['healthcare']);
  });

  it('closes its list when a press lands outside it', async () => {
    renderFilter();
    const filter = screen.getByRole('combobox', { name: 'Data source' });
    await user.click(filter);

    await user.click(screen.getByRole('button', { name: 'Outside' }));

    expect(filter).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('clears its picks with the × at its end, and gives the focus back to it', async () => {
    const { onChange } = renderFilter({ initialValues: ['retail'] });

    await user.click(screen.getByRole('button', { name: 'Clear Data source' }));

    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(screen.getByRole('combobox', { name: 'Data source' })).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Clear Data source' })).not.toBeInTheDocument();
  });

  it('has no × while nothing is picked', () => {
    renderFilter();

    expect(screen.queryByRole('button', { name: 'Clear Data source' })).not.toBeInTheDocument();
  });

  it('shows its picks when locked, but neither opens nor clears', async () => {
    const { onChange } = renderFilter({ initialValues: ['retail'], isDisabled: true });
    const filter = screen.getByRole('combobox', { name: 'Data source (1)' });

    expect(filter).toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByRole('button', { name: 'Clear Data source' })).not.toBeInTheDocument();

    await user.click(filter);
    filter.focus();
    await user.keyboard('{Enter}{ArrowDown}');

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps its list and search when a press lands in the list off an entry', async () => {
    renderFilter();
    await user.click(screen.getByRole('combobox', { name: 'Data source' }));
    const search = screen.getByRole('searchbox', { name: 'Search Data source' });
    await user.type(search, 'zzz');

    await user.click(screen.getByRole('status'));

    expect(screen.getByRole('combobox', { name: 'Data source' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(search).toHaveValue('zzz');
    expect(search).toHaveFocus();
  });

  it('closes its list when the focus leaves it by Tab', async () => {
    renderFilter();
    const filter = screen.getByRole('combobox', { name: 'Data source' });
    await user.click(filter);

    await user.tab();
    expect(screen.getByRole('searchbox', { name: 'Search Data source' })).toHaveFocus();
    expect(filter).toHaveAttribute('aria-expanded', 'true');

    await user.tab();
    expect(filter).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes its list on Escape from its search or its ×, and gives the focus back', async () => {
    renderFilter({ initialValues: ['retail'] });
    const filter = screen.getByRole('combobox', { name: 'Data source (1)' });

    await user.click(filter);
    await user.click(screen.getByRole('searchbox', { name: 'Search Data source' }));
    await user.keyboard('{Escape}');
    expect(filter).toHaveAttribute('aria-expanded', 'false');
    expect(filter).toHaveFocus();

    await user.click(filter);
    screen.getByRole('button', { name: 'Clear Data source' }).focus();
    await user.keyboard('{Escape}');
    expect(filter).toHaveAttribute('aria-expanded', 'false');
    expect(filter).toHaveFocus();
  });

  it('makes an entry active only when the pointer moves over it', async () => {
    renderFilter();
    const filter = screen.getByRole('combobox', { name: 'Data source' });
    await user.click(filter);
    const ecommerce = screen.getByRole('option', { name: 'Sample ECommerce' });
    const retail = screen.getByRole('option', { name: 'Retail' });
    fireEvent.mouseMove(ecommerce, { screenX: 10, screenY: 10 });

    // A row slid under a resting pointer, as scrolling does: the pointer has not moved.
    fireEvent.mouseMove(retail, { screenX: 10, screenY: 10 });
    expect(filter).not.toHaveAttribute('aria-activedescendant', retail.id);

    fireEvent.mouseMove(retail, { screenX: 14, screenY: 10 });
    expect(filter).toHaveAttribute('aria-activedescendant', retail.id);
  });

  it('closes its open list once locked, and takes no pick after', async () => {
    const onChange = vi.fn();
    const renderLocked = (isDisabled: boolean) => (
      <MockedSisenseContextProvider>
        <BrowserFilterSelect
          label="Data source"
          options={OPTIONS}
          values={[]}
          isDisabled={isDisabled}
          theme={theme}
          onChange={onChange}
        />
      </MockedSisenseContextProvider>
    );
    const { rerender } = render(renderLocked(false));
    const filter = screen.getByRole('combobox', { name: 'Data source' });
    await user.click(filter);
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    rerender(renderLocked(true));
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(filter).toHaveAttribute('aria-expanded', 'false');
    filter.focus();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('scrolls its list to the entry the keys move to', async () => {
    const scrolled: Element[] = [];
    const scrollIntoView = vi.fn(function (this: Element) {
      scrolled.push(this);
    });
    Element.prototype.scrollIntoView = scrollIntoView;
    try {
      renderFilter();
      screen.getByRole('combobox', { name: 'Data source' }).focus();

      await user.keyboard('{ArrowDown}{ArrowUp}');

      expect(scrollIntoView).toHaveBeenLastCalledWith({ block: 'nearest' });
      expect(scrolled.at(-1)).toBe(screen.getByRole('option', { name: 'Retail' }));
    } finally {
      // jsdom has no scrolling of its own.
      Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
    }
  });
});
