import { renderHook } from '@testing-library/react';
import type { Mock } from 'vitest';
import { describe, expect, it } from 'vitest';

import { TranslatableError } from '@/infra/translation/translatable-error.js';

import { useMenuContext } from '../menu-context';
import { useMenu } from './use-menu';

vi.mock('../menu-context');

describe('useMenu', () => {
  it('should throw an error if used outside the menu context', () => {
    (useMenuContext as Mock).mockReturnValue(null);
    let thrownError: TranslatableError | null = null;
    try {
      renderHook(() => useMenu());
    } catch (error) {
      thrownError = error as TranslatableError;
    }

    expect(thrownError).toBeInstanceOf(TranslatableError);
    expect(thrownError && thrownError.key).toBe('errors.missingMenuRoot');
  });

  it('should return openMenu and closeMenu functions when used inside the menu context', () => {
    const mockOpenMenu = vi.fn();
    const mockCloseMenu = vi.fn();
    (useMenuContext as Mock).mockReturnValue({
      openMenu: mockOpenMenu,
      closeMenu: mockCloseMenu,
    });

    const { result } = renderHook(() => useMenu());

    expect(result.current.openMenu).toBe(mockOpenMenu);
    expect(result.current.closeMenu).toBe(mockCloseMenu);
  });
});
