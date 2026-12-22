import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { useMenuContext } from './menu-context.js';
import { MenuProvider } from './menu-provider.js';
import type { MenuOptions } from './types.js';

const OpenMenuButton = ({ menuOptions }: { menuOptions: MenuOptions }) => {
  const menuApi = useMenuContext();
  return <button data-testid="open-menu-button" onClick={() => menuApi?.openMenu(menuOptions)} />;
};

const renderWithMenu = (onClose: () => void) =>
  render(
    <MenuProvider>
      <OpenMenuButton
        menuOptions={{
          position: { left: 42, top: 69 },
          itemSections: [{ sectionTitle: 'Some Section', items: [{ caption: 'Menu item 1' }] }],
          onClose,
        }}
      />
    </MenuProvider>,
  );

describe('MenuProvider', () => {
  it('should call onClose and close the menu when an item is clicked', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    const result = renderWithMenu(onClose);

    await user.click(result.getByTestId('open-menu-button'));
    await waitFor(() => expect(result.getByRole('menu')).toBeInTheDocument());

    await user.click(result.getByText('Menu item 1'));

    await waitFor(() => expect(result.queryByRole('menu')).not.toBeInTheDocument());
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('should close the menu and still surface the error when onClose throws', async () => {
    const error = new Error('onClose failed');
    const onClose = vi.fn(() => {
      throw error;
    });
    const uncaught: unknown[] = [];
    const onWindowError = (event: ErrorEvent) => {
      uncaught.push(event.error);
      event.preventDefault();
    };
    window.addEventListener('error', onWindowError);

    try {
      const user = userEvent.setup();
      const result = renderWithMenu(onClose);
      await user.click(result.getByTestId('open-menu-button'));
      await waitFor(() => expect(result.getByRole('menu')).toBeInTheDocument());

      await user.click(result.getByText('Menu item 1'));

      await waitFor(() => expect(result.queryByRole('menu')).not.toBeInTheDocument());
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(uncaught).toContain(error);
    } finally {
      window.removeEventListener('error', onWindowError);
    }
  });
});
