/** @vitest-environment jsdom */
import { I18nextProvider } from 'react-i18next';

import { screen } from '@testing-library/react';

import { setup } from '@/__test-helpers__';
import { defined } from '@/__test-helpers__/defined';
import { getDefaultThemeSettings } from '@/infra/contexts/theme-provider/default-theme-settings.js';
import { ThemeContext } from '@/infra/contexts/theme-provider/theme-context.js';
import { i18nextInstance } from '@/infra/translation/initialize-i18n.js';
import type { MenuItem } from '@/shared/types/menu-item.js';

import { FilterTileContainer } from './filter-tile-container.js';

// The menu button reads the menu context, which these tests do not provide.
vi.mock('@/infra/contexts/menu-provider/hooks/use-menu', () => ({
  useMenu: () => ({ openMenu: vi.fn() }),
}));

const minTouchTargetStyle = { minWidth: '24px', minHeight: '24px' };

describe('FilterTileContainer', () => {
  it('should render delete button', async () => {
    setup(<FilterTileContainer renderContent={() => <></>} onDelete={() => {}} />);
    const deleteButton = await screen.findByTestId('filter-delete-button');
    expect(deleteButton).toBeInTheDocument();
  });

  it('should not render delete button if onDelete is not provided', () => {
    setup(<FilterTileContainer renderContent={() => <></>} />);
    const deleteButton = screen.queryByTestId('filter-delete-button');
    expect(deleteButton).toBeNull();
  });

  it('should execute onDelete callback when delete button is clicked', async () => {
    const onDeleteMock = vi.fn();
    const { user } = setup(
      <FilterTileContainer renderContent={() => <></>} onDelete={onDeleteMock} />,
    );
    const deleteButton = await screen.findByTestId('filter-delete-button');
    await user.click(deleteButton);
    expect(onDeleteMock).toHaveBeenCalled();
  });

  it('should not render delete button by defult (no "onDelete" is not provided)', () => {
    setup(<FilterTileContainer renderContent={() => <></>} />);
    const editButton = screen.queryByTestId('filter-edit-button');
    expect(editButton).toBeNull();
  });

  it('should render edit button if "onEdit" is provided', async () => {
    setup(<FilterTileContainer renderContent={() => <></>} onEdit={() => {}} />);
    const editButton = await screen.findByTestId('filter-edit-button');
    expect(editButton).toBeInTheDocument();
  });

  it('should execute "onEdit" callback when delete button is clicked', async () => {
    const onEditMock = vi.fn();
    const { user } = setup(<FilterTileContainer renderContent={() => <></>} onEdit={onEditMock} />);
    const editButton = await screen.findByTestId('filter-edit-button');
    await user.click(editButton);
    expect(onEditMock).toHaveBeenCalled();
  });

  it('shows the given expand state and reports when the user toggles it', async () => {
    const onCollapsedChange = vi.fn();
    const { user } = setup(
      <FilterTileContainer
        renderContent={(collapsed) => <span>{collapsed ? 'collapsed' : 'expanded'}</span>}
        collapsed={false}
        onCollapsedChange={onCollapsedChange}
      />,
    );
    expect(screen.getByText('expanded')).toBeInTheDocument();

    await user.click(screen.getByTestId('expand-collapse-button'));

    expect(onCollapsedChange).toHaveBeenCalledWith(true);
  });

  it('keeps the expand state itself when it is not given', async () => {
    const { user } = setup(
      <FilterTileContainer
        renderContent={(collapsed) => <span>{collapsed ? 'collapsed' : 'expanded'}</span>}
      />,
    );
    expect(screen.getByText('collapsed')).toBeInTheDocument();

    await user.click(screen.getByTestId('expand-collapse-button'));

    expect(screen.getByText('expanded')).toBeInTheDocument();
  });

  describe('A11Y-03 minimum touch target size', () => {
    it('applies 24×24 min dimensions to expand/collapse, edit, and delete IconButtons', async () => {
      setup(
        <FilterTileContainer renderContent={() => <></>} onDelete={() => {}} onEdit={() => {}} />,
      );

      const expandHost = screen.getByTestId('expand-collapse-button');
      const expandButton = expandHost.closest('button');
      expect(expandButton).not.toBeNull();
      // expand button achieves 24×24 via p:'4px' + 16px icon (padding-based, not min-size)
      const expandStyles = window.getComputedStyle(defined(expandButton, 'expand button'));
      expect(parseInt(expandStyles.paddingTop)).toBeGreaterThanOrEqual(4);
      expect(parseInt(expandStyles.paddingBottom)).toBeGreaterThanOrEqual(4);

      const editButton = await screen.findByTestId('filter-edit-button');
      expect(editButton).toHaveStyle(minTouchTargetStyle);

      const deleteButton = await screen.findByTestId('filter-delete-button');
      expect(deleteButton).toHaveStyle(minTouchTargetStyle);
    });
  });

  describe('enable/disable switch', () => {
    it('should expose an accessible name on the switch', async () => {
      setup(
        <I18nextProvider i18n={i18nextInstance}>
          <FilterTileContainer renderContent={() => <></>} onToggleDisabled={() => {}} />
        </I18nextProvider>,
      );
      const tileSwitch = await screen.findByRole('switch', { name: 'Enable/disable filter' });
      expect(tileSwitch).toHaveAttribute('aria-label', 'Enable/disable filter');
    });

    it('should expose an accessible name even without onToggleDisabled callback', async () => {
      setup(
        <I18nextProvider i18n={i18nextInstance}>
          <FilterTileContainer renderContent={() => <></>} />
        </I18nextProvider>,
      );
      const tileSwitch = await screen.findByRole('switch', { name: 'Enable/disable filter' });
      expect(tileSwitch).toHaveAttribute('aria-label', 'Enable/disable filter');
    });

    it('should call onToggleDisabled when the switch is activated', async () => {
      const onToggleDisabled = vi.fn();
      const { user } = setup(
        <I18nextProvider i18n={i18nextInstance}>
          <FilterTileContainer renderContent={() => <></>} onToggleDisabled={onToggleDisabled} />
        </I18nextProvider>,
      );
      const tileSwitch = await screen.findByRole('switch', { name: 'Enable/disable filter' });
      await user.click(tileSwitch);
      expect(onToggleDisabled).toHaveBeenCalled();
    });

    it('should be checked when filter is not disabled', async () => {
      setup(
        <I18nextProvider i18n={i18nextInstance}>
          <FilterTileContainer renderContent={() => <></>} disabled={false} />
        </I18nextProvider>,
      );
      const tileSwitch = await screen.findByRole('switch', { name: 'Enable/disable filter' });
      expect(tileSwitch).toBeChecked();
    });

    it('should be unchecked when filter is disabled', async () => {
      setup(
        <I18nextProvider i18n={i18nextInstance}>
          <FilterTileContainer renderContent={() => <></>} disabled={true} />
        </I18nextProvider>,
      );
      const tileSwitch = await screen.findByRole('switch', { name: 'Enable/disable filter' });
      expect(tileSwitch).not.toBeChecked();
    });

    it('should not render the switch when the tile is locked', () => {
      setup(
        <I18nextProvider i18n={i18nextInstance}>
          <FilterTileContainer renderContent={() => <></>} locked={true} />
        </I18nextProvider>,
      );
      const tileSwitch = screen.queryByRole('switch');
      expect(tileSwitch).toBeNull();
    });

    it('should render the switch by default', async () => {
      setup(
        <I18nextProvider i18n={i18nextInstance}>
          <FilterTileContainer renderContent={() => <></>} onToggleDisabled={() => {}} />
        </I18nextProvider>,
      );
      expect(
        await screen.findByRole('switch', { name: 'Enable/disable filter' }),
      ).toBeInTheDocument();
    });

    it('should not render the switch when it is configured as not visible', () => {
      setup(
        <I18nextProvider i18n={i18nextInstance}>
          <FilterTileContainer
            renderContent={() => <></>}
            onToggleDisabled={() => {}}
            toggleVisible={false}
          />
        </I18nextProvider>,
      );
      expect(screen.queryByRole('switch')).toBeNull();
    });

    it('should drop the footer when the switch is hidden and there is nothing else in it', () => {
      // The footer has a top border and a minimum height, so keeping it with no controls left
      // would render an empty bordered strip.
      setup(
        <I18nextProvider i18n={i18nextInstance}>
          <FilterTileContainer renderContent={() => <></>} toggleVisible={false} />
        </I18nextProvider>,
      );
      expect(screen.queryByRole('contentinfo')).toBeNull();
    });

    it('should keep the footer when the switch is hidden but deletion is offered', () => {
      setup(
        <I18nextProvider i18n={i18nextInstance}>
          <FilterTileContainer
            renderContent={() => <></>}
            onDelete={() => {}}
            toggleVisible={false}
          />
        </I18nextProvider>,
      );
      expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    });

    it('should keep a locked tile’s footer, which holds no controls either way', () => {
      // Nothing but `locked` can bring the footer back here: deletion is not offered and the switch
      // is withheld, so the assertion isolates the locked branch.
      setup(
        <I18nextProvider i18n={i18nextInstance}>
          <FilterTileContainer renderContent={() => <></>} locked={true} toggleVisible={false} />
        </I18nextProvider>,
      );
      expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    });
  });

  describe('expand/collapse control', () => {
    it('should render the expand/collapse control by default', async () => {
      setup(<FilterTileContainer renderContent={() => <></>} />);
      expect(await screen.findByTestId('expand-collapse-button')).toBeInTheDocument();
    });

    it('should not render the expand/collapse control when it is configured as not visible', () => {
      setup(<FilterTileContainer renderContent={() => <></>} expandVisible={false} />);
      expect(screen.queryByTestId('expand-collapse-button')).toBeNull();
    });

    it('should keep the tile collapsed when the expand/collapse control is hidden', () => {
      // Hiding the control must not change which state the tile starts in.
      const renderContent = vi.fn(() => <></>);
      setup(<FilterTileContainer renderContent={renderContent} expandVisible={false} />);

      expect(renderContent).toHaveBeenCalledWith(true, false);
    });
  });

  // Linked (FilterWidget-controlled) tile — read-only with an indicator.
  describe('linked (FilterWidget-controlled) tile', () => {
    it('renders the "Linked to filter widget" indicator', async () => {
      setup(
        <I18nextProvider i18n={i18nextInstance}>
          <FilterTileContainer renderContent={() => <></>} linked={true} />
        </I18nextProvider>,
      );
      const indicator = await screen.findByTestId('filter-tile-linked-indicator');
      expect(indicator).toBeInTheDocument();
      expect(indicator).toHaveTextContent('Linked to filter widget');
    });

    it('does not render the indicator for a regular (non-linked) tile', () => {
      setup(
        <I18nextProvider i18n={i18nextInstance}>
          <FilterTileContainer renderContent={() => <></>} />
        </I18nextProvider>,
      );
      expect(screen.queryByTestId('filter-tile-linked-indicator')).toBeNull();
    });

    it('renders delete/toggle for a linked tile but disabled (not keyboard-operable)', async () => {
      setup(
        <I18nextProvider i18n={i18nextInstance}>
          <FilterTileContainer
            renderContent={() => <></>}
            linked={true}
            onDelete={() => {}}
            onToggleDisabled={() => {}}
          />
        </I18nextProvider>,
      );
      const deleteButton = await screen.findByTestId('filter-delete-button');
      const tileSwitch = screen.getByRole('switch', { name: 'Enable/disable filter' });

      // Controls stay in the DOM but are `disabled`, so they are neither mouse- nor
      // keyboard-operable (disabled buttons are removed from the tab order).
      expect(deleteButton).toBeInTheDocument();
      expect(tileSwitch).toBeInTheDocument();
      expect(deleteButton).toBeDisabled();
      expect(tileSwitch).toBeDisabled();
    });

    it('disables the controls when a rendered tile transitions to linked', async () => {
      const { rerender } = setup(
        <I18nextProvider i18n={i18nextInstance}>
          <FilterTileContainer renderContent={() => <></>} onDelete={() => {}} />
        </I18nextProvider>,
      );
      // Initially editable.
      expect(await screen.findByTestId('filter-delete-button')).toBeEnabled();
      expect(screen.getByRole('switch', { name: 'Enable/disable filter' })).toBeEnabled();

      rerender(
        <I18nextProvider i18n={i18nextInstance}>
          <FilterTileContainer renderContent={() => <></>} onDelete={() => {}} linked={true} />
        </I18nextProvider>,
      );
      // After becoming linked, the same controls are disabled.
      expect(screen.getByTestId('filter-delete-button')).toBeDisabled();
      expect(screen.getByRole('switch', { name: 'Enable/disable filter' })).toBeDisabled();
    });

    it('exposes a keyboard-focusable info control with a static accessible name', async () => {
      setup(
        <I18nextProvider i18n={i18nextInstance}>
          <FilterTileContainer renderContent={() => <></>} linked={true} />
        </I18nextProvider>,
      );
      const info = await screen.findByTestId('filter-tile-linked-info');
      expect(info).toHaveAttribute('aria-label', 'Linked to filter widget info');
      // tabIndex=0 keeps the tooltip reachable via keyboard focus.
      expect(info).toHaveAttribute('tabindex', '0');
    });
  });

  describe('filter tile menu', () => {
    const menuItems: MenuItem[] = [
      { id: 'lock', type: 'action', caption: 'Lock', onClick: () => {} },
    ];

    it('should render the menu button for an enabled tile', async () => {
      setup(<FilterTileContainer renderContent={() => <></>} menuItems={menuItems} />);
      expect(await screen.findByLabelText('Filter tile menu')).toBeInTheDocument();
    });

    it('should not render the menu button for a disabled tile', async () => {
      setup(<FilterTileContainer renderContent={() => <></>} menuItems={menuItems} disabled />);
      expect(await screen.findByTestId('csdk-filter-tile-container')).toBeInTheDocument();
      expect(screen.queryByLabelText('Filter tile menu')).toBeNull();
    });

    it('should bring the menu button back when a disabled tile is switched on', async () => {
      const { rerender } = setup(
        <FilterTileContainer renderContent={() => <></>} menuItems={menuItems} disabled />,
      );
      expect(screen.queryByLabelText('Filter tile menu')).toBeNull();
      rerender(<FilterTileContainer renderContent={() => <></>} menuItems={menuItems} />);
      expect(await screen.findByLabelText('Filter tile menu')).toBeInTheDocument();
    });
  });

  describe('locked overlay', () => {
    it('should not render the overlay when the tile is not locked', () => {
      setup(<FilterTileContainer renderContent={() => <></>} />);
      expect(screen.queryByTestId('filter-tile-locked-overlay')).toBeNull();
    });

    it.each([
      ['light', false, '#ffffff'],
      ['dark', true, '#16161C'],
    ])(
      'should tint the overlay with the %s theme background rather than a hardcoded white',
      async (_name, isDarkMode, expectedColor) => {
        setup(
          <ThemeContext.Provider value={{ themeSettings: getDefaultThemeSettings(isDarkMode) }}>
            <FilterTileContainer renderContent={() => <></>} locked />
          </ThemeContext.Provider>,
        );
        const overlay = await screen.findByTestId('filter-tile-locked-overlay');
        expect(overlay).toHaveStyle({ backgroundColor: expectedColor });
      },
    );
  });
});
