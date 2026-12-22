import type { RelativeDateFilter } from '@sisense/sdk-data';
import {
  DateLevels,
  DimensionalCalculatedLevelAttribute,
  DimensionalLevelAttribute,
  filterFactory,
  MetadataTypes,
} from '@sisense/sdk-data';
import { render, screen, waitFor } from '@testing-library/react';
import dayjs from 'dayjs';

import { cloneFilterAndSetCollapsed } from '@/domains/filters/shared/filter-tile-collapsed';

import { MockedSisenseContextProvider, setup } from '../../../../../__test-helpers__/index.js';
import type { FilterVariant } from '../../common/index.js';
import { DEFAULT_FORMAT } from '../consts.js';
import { RelativeDateFilterTile } from './relative-date-filter-tile.js';

describe('RelativeDateFilterTile tests', () => {
  const mockAttributeDays = new DimensionalLevelAttribute(
    DateLevels.Days,
    '[Commerce.Date (Calendar)]',
    DateLevels.Days,
  );
  const mockAttributeYears = new DimensionalLevelAttribute(
    'Years',
    '[Commerce.Date (Calendar)]',
    DateLevels.Years,
  );
  it('should render collapsed display text by default when vertical', () => {
    const props = {
      title: 'Test Title',
      filter: filterFactory.dateRelativeTo(mockAttributeDays, 0, 2) as RelativeDateFilter,
      arrangement: 'vertical' as FilterVariant,
      onUpdate: vi.fn(),
    };
    render(
      <MockedSisenseContextProvider>
        <RelativeDateFilterTile {...props} />
      </MockedSisenseContextProvider>,
    );
    expect(screen.getByText('Test Title')).toBeInTheDocument();
    const displayText = `Last 2 Days From Today`;
    expect(screen.getByText(displayText)).toBeInTheDocument();
  });
  it('should render input fields when vertical and expanded', async () => {
    const props = {
      title: 'Test Title',
      filter: filterFactory.dateRelativeTo(mockAttributeDays, 0, 2) as RelativeDateFilter,
      arrangement: 'vertical' as FilterVariant,
      onUpdate: vi.fn(),
    };
    const { user } = setup(
      <MockedSisenseContextProvider>
        <RelativeDateFilterTile {...props} />
      </MockedSisenseContextProvider>,
    );
    expect(screen.getByText('Test Title')).toBeInTheDocument();
    const displayText = `Last 2 Days From Today`;
    const displayTextElt = screen.getByText(displayText);
    expect(displayTextElt).toBeInTheDocument();
    await user.click(screen.getByLabelText('arrow-down'));
    expect(displayTextElt).not.toBeInTheDocument();
    expect(screen.getByDisplayValue('2')).toBeInTheDocument();
    expect(screen.getByText(dayjs().format(DEFAULT_FORMAT))).toBeInTheDocument();
  });

  it('starts from the saved expand state and reports toggles through onUpdate', async () => {
    const onUpdate = vi.fn();
    const filter = filterFactory.dateRelativeTo(mockAttributeDays, 0, 2) as RelativeDateFilter;
    const { user } = setup(
      <MockedSisenseContextProvider>
        <RelativeDateFilterTile
          title="Test Title"
          filter={cloneFilterAndSetCollapsed(filter, false)}
          arrangement="vertical"
          onUpdate={onUpdate}
        />
      </MockedSisenseContextProvider>,
    );
    expect(screen.getByDisplayValue('2')).toBeInTheDocument();

    await user.click(screen.getByLabelText('arrow-down'));

    expect(onUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ config: expect.objectContaining({ collapsed: true }) }),
    );
  });
  it('should render input fields when horizontal', async () => {
    const props = {
      title: 'Test Title',
      filter: filterFactory.dateRelativeFrom(mockAttributeYears, 0, 1) as RelativeDateFilter,
      onUpdate: vi.fn(),
    };
    const { user } = setup(
      <MockedSisenseContextProvider>
        <RelativeDateFilterTile {...props} />
      </MockedSisenseContextProvider>,
    );
    const dropdown = screen.getByText('Next');
    expect(dropdown).toBeInTheDocument();
    expect(screen.getByDisplayValue('1')).toBeInTheDocument();
    expect(screen.getByText('Years')).toBeInTheDocument();
    expect(screen.getByText('From')).toBeInTheDocument();
    const dateField = screen.getByText(dayjs().format(DEFAULT_FORMAT));
    expect(dateField).toBeInTheDocument();

    await user.click(dropdown);
    const menu = screen.getByRole('menu');
    expect(menu).toBeInTheDocument();
    const last = screen.getByText('Last');
    expect(last).toBeInTheDocument();

    await user.click(last);
    expect(props.onUpdate).toHaveBeenCalled();
    expect(menu).not.toBeInTheDocument();

    await user.click(dateField);
    const calendarDay = screen.getByText('20');
    expect(calendarDay).toBeInTheDocument();

    await user.click(calendarDay);
    expect(props.onUpdate).toHaveBeenCalled();
    expect(calendarDay).not.toBeInTheDocument();
  });

  it('should open the anchor date calendar under the "From" row', async () => {
    const { user } = setup(
      <MockedSisenseContextProvider>
        <RelativeDateFilterTile
          title="Test Title"
          filter={filterFactory.dateRelativeFrom(mockAttributeYears, 0, 1)}
          onUpdate={vi.fn()}
        />
      </MockedSisenseContextProvider>,
    );
    const fromRow = screen.getByText('From').parentElement;
    if (!fromRow) {
      throw new Error('The "From" label must sit inside the row the calendar opens under');
    }
    vi.spyOn(fromRow, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ x: 200, y: 100, width: 100, height: 20 }),
    );

    await user.click(screen.getByText(dayjs().format(DEFAULT_FORMAT)));

    // Bottom-center of the row: an unanchored popover would sit at the viewport margin instead.
    await waitFor(() => {
      const paper = document.querySelector<HTMLElement>('.MuiPopover-paper');
      expect(paper?.style.top).toBe('120px');
      expect(paper?.style.left).toBe('250px');
    });
  });

  it('keeps a datetime calculated dimension, which has no column, when the filter changes', async () => {
    const cd = new DimensionalCalculatedLevelAttribute(
      'Plus month',
      'AddMonths([A1],[B2])',
      {},
      DateLevels.Years,
    );
    const onUpdate = vi.fn();
    const { user } = setup(
      <MockedSisenseContextProvider>
        <RelativeDateFilterTile
          title="Test Title"
          filter={filterFactory.dateRelativeFrom(cd, 0, 1)}
          onUpdate={onUpdate}
        />
      </MockedSisenseContextProvider>,
    );

    await user.click(screen.getByText('Next'));
    await user.click(screen.getByText('Last'));

    const updated = onUpdate.mock.calls[0][0] as RelativeDateFilter;
    expect(MetadataTypes.isCalculatedAttribute(updated.attribute)).toBe(true);
    expect(updated.attribute.expression).toBe('AddMonths([A1],[B2])');
    expect(updated.attribute.name).toBe('Plus month');
  });

  it('should give the count input a minimum width', () => {
    const props = {
      title: 'Test Title',
      filter: filterFactory.dateRelativeTo(mockAttributeDays, 0, 2) as RelativeDateFilter,
      arrangement: 'horizontal' as FilterVariant,
      onUpdate: vi.fn(),
    };
    render(
      <MockedSisenseContextProvider>
        <RelativeDateFilterTile {...props} />
      </MockedSisenseContextProvider>,
    );
    expect(screen.getByDisplayValue('2')).toHaveStyle({ minWidth: '60px' });
  });

  it('should not have delete button by default', () => {
    const props = {
      title: 'Test Title',
      filter: filterFactory.dateRelativeTo(mockAttributeDays, 0, 2) as RelativeDateFilter,
      arrangement: 'vertical' as FilterVariant,
      onUpdate: vi.fn(),
    };
    const { queryByTestId } = render(
      <MockedSisenseContextProvider>
        <RelativeDateFilterTile {...props} />
      </MockedSisenseContextProvider>,
    );
    const deleteButton = queryByTestId('filter-delete-button');
    expect(deleteButton).not.toBeInTheDocument();
  });

  it('should have delete button if onDelete is provided', async () => {
    const props = {
      title: 'Test Title',
      filter: filterFactory.dateRelativeTo(mockAttributeDays, 0, 2) as RelativeDateFilter,
      arrangement: 'vertical' as FilterVariant,
      onUpdate: vi.fn(),
    };
    const { findByTestId } = render(
      <MockedSisenseContextProvider>
        <RelativeDateFilterTile {...props} onDelete={() => {}} />
      </MockedSisenseContextProvider>,
    );
    const deleteButton = await findByTestId('filter-delete-button');
    expect(deleteButton).toBeInTheDocument();
  });

  it('should call onDelete when delete button is clicked', async () => {
    const props = {
      title: 'Test Title',
      filter: filterFactory.dateRelativeTo(mockAttributeDays, 0, 2) as RelativeDateFilter,
      arrangement: 'vertical' as FilterVariant,
      onUpdate: vi.fn(),
    };
    const onDelete = vi.fn();
    const { findByTestId } = render(
      <MockedSisenseContextProvider>
        <RelativeDateFilterTile {...props} onDelete={onDelete} />
      </MockedSisenseContextProvider>,
    );
    const deleteButton = await findByTestId('filter-delete-button');
    deleteButton.click();
    expect(onDelete).toHaveBeenCalled();
  });

  it('should call "onEdit" when edit button is clicked', async () => {
    const props = {
      title: 'Test Title',
      filter: filterFactory.dateRelativeTo(mockAttributeDays, 0, 2) as RelativeDateFilter,
      arrangement: 'vertical' as FilterVariant,
      onUpdate: vi.fn(),
    };
    const onEditMock = vi.fn();
    const { findByTestId } = render(
      <MockedSisenseContextProvider>
        <RelativeDateFilterTile {...props} onEdit={onEditMock} />
      </MockedSisenseContextProvider>,
    );
    const editButton = await findByTestId('filter-edit-button');
    editButton.click();
    expect(onEditMock).toHaveBeenCalled();
  });

  it('shows menu in tile when lock action is enabled in config', async () => {
    const props = {
      title: 'Test Title',
      filter: filterFactory.dateRelativeTo(mockAttributeDays, 0, 2) as RelativeDateFilter,
      arrangement: 'vertical' as FilterVariant,
      onUpdate: vi.fn(),
    };
    const config = { actions: { lockFilter: { enabled: true } } };
    render(
      <MockedSisenseContextProvider>
        <RelativeDateFilterTile {...props} config={config} />
      </MockedSisenseContextProvider>,
    );
    expect(await screen.findByLabelText('Filter tile menu')).toBeInTheDocument();
  });

  it('renders linked indicator and disables controls when linked to a FilterWidget', async () => {
    const props = {
      title: 'Test Title',
      filter: filterFactory.dateRelativeTo(mockAttributeDays, 0, 2) as RelativeDateFilter,
      arrangement: 'vertical' as FilterVariant,
      onUpdate: vi.fn(),
      onDelete: vi.fn(),
    };
    render(
      <MockedSisenseContextProvider>
        <RelativeDateFilterTile {...props} linked />
      </MockedSisenseContextProvider>,
    );

    expect(await screen.findByTestId('filter-tile-linked-indicator')).toBeInTheDocument();
    expect(screen.getByTestId('filter-delete-button')).toBeDisabled();
    expect(screen.getByRole('switch', { name: 'Enable/disable filter' })).toBeDisabled();
    // The expand toggle is disabled too — a linked VERTICAL tile can never reach its own
    // editable controls through the collapsed display (gated by `FilterTileContainer`'s own
    // `disabled={linked}` on the arrow). Horizontal arrangement has no such gate — the
    // editable controls render unconditionally — which is what the next test exercises.
    expect(screen.getByRole('button', { name: 'arrow-down' })).toBeDisabled();
  });

  it('disables the editable count/level/anchor-date controls when linked to a FilterWidget (horizontal — no collapse gate)', async () => {
    const props = {
      title: 'Test Title',
      filter: filterFactory.dateRelativeTo(mockAttributeDays, 0, 2) as RelativeDateFilter,
      arrangement: 'horizontal' as FilterVariant,
      onUpdate: vi.fn(),
      onDelete: vi.fn(),
    };
    render(
      <MockedSisenseContextProvider>
        <RelativeDateFilterTile {...props} linked />
      </MockedSisenseContextProvider>,
    );

    // CodeRabbit review finding: `renderContent` always shows the editable
    // `RelativeDateFilter` for horizontal arrangement (nothing to collapse), so this was the
    // one place a linked filter's count/level/anchor-date controls stayed genuinely
    // reachable and editable — they were wired to `filter.config.disabled` alone, ignoring
    // `linked`.
    expect(await screen.findByDisplayValue('2')).toBeDisabled();
    expect(screen.getByLabelText('DateRangeFieldButton')).toBeDisabled();
  });
});
