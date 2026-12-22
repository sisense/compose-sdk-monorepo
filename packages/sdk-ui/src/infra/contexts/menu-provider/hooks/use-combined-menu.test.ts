import { renderHook } from '@testing-library/react';
import type { Mock } from 'vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CombineMenusFn } from './use-combined-menu';
import { useCombinedMenu } from './use-combined-menu';
import { useMenu } from './use-menu';

// Mock the useMenu hook so we can spy on its return value
vi.mock('./use-menu', () => ({
  useMenu: vi.fn(),
}));

describe('useCombinedMenu', () => {
  const openMenuMock = vi.fn();
  const closeLastOpenedMenu = () => {
    const [lastOptions] = openMenuMock.mock.lastCall ?? [];
    lastOptions?.onClose?.();
  };

  // Each test re-mocks and resets function calls
  beforeEach(() => {
    vi.clearAllMocks();
    (useMenu as unknown as Mock).mockReturnValue({
      openMenu: openMenuMock,
    });
  });

  it('should open the menu with currentMenuOptions when openMenu is called', () => {
    const combineMenus: CombineMenusFn = (menusOptions) => menusOptions[0];

    const { result } = renderHook(() => useCombinedMenu({ combineMenus }));

    result.current.openMenu({
      position: {
        left: 42,
        top: 69,
      },
      itemSections: [{ sectionTitle: 'Some Section', items: [] }],
    });

    // It should have been called with our menu options
    expect(openMenuMock).toHaveBeenCalledOnce();
    expect(openMenuMock.mock.calls[0]).toMatchSnapshot();
  });

  it('should run the onClose of the combined options after resetting the captured menus', () => {
    const callerOnClose = vi.fn();
    const combineMenus: CombineMenusFn = vi.fn((menusOptions) => ({
      ...menusOptions[0],
      onClose: callerOnClose,
    }));
    const options = { position: { left: 1, top: 2 }, itemSections: [] };

    const { result } = renderHook(() => useCombinedMenu({ combineMenus }));
    result.current.openMenu(options);
    result.current.openMenu(options);
    expect(combineMenus).toHaveBeenLastCalledWith([options, options]);

    closeLastOpenedMenu();

    expect(callerOnClose).toHaveBeenCalledOnce();

    // the buffer was reset, so a single new menu is passed through without combining
    result.current.openMenu(options);
    expect(combineMenus).toHaveBeenCalledTimes(1);
  });

  it('should still reset the captured menus when the caller onClose throws', () => {
    const combineMenus: CombineMenusFn = vi.fn((menusOptions) => ({
      ...menusOptions[0],
      onClose: () => {
        throw new Error('boom');
      },
    }));
    const options = { position: { left: 1, top: 2 }, itemSections: [] };

    const { result } = renderHook(() => useCombinedMenu({ combineMenus }));
    result.current.openMenu(options);
    result.current.openMenu(options);

    expect(() => closeLastOpenedMenu()).toThrow('boom');

    result.current.openMenu(options);
    // a single captured menu is passed through without combining
    expect(combineMenus).toHaveBeenCalledTimes(1);
  });
});
