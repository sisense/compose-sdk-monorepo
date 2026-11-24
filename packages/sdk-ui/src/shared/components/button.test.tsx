import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MockedSisenseContextProvider } from '@/__test-helpers__';

import { Button } from './button';

const renderButton = (caption: string) =>
  render(
    <MockedSisenseContextProvider>
      <Button>{caption}</Button>
    </MockedSisenseContextProvider>,
  );

describe('Button', () => {
  it('keeps a minimum width so short captions look the same everywhere', () => {
    renderButton('Add');

    expect(getComputedStyle(screen.getByRole('button', { name: 'Add' })).minWidth).toBe('74px');
  });

  it('grows with a long caption instead of holding a fixed width', () => {
    renderButton('Ajouter au tableau de bord');

    const style = getComputedStyle(
      screen.getByRole('button', { name: 'Ajouter au tableau de bord' }),
    );
    expect(['', 'auto']).toContain(style.width);
    expect(style.whiteSpace).toBe('nowrap');
  });
});
