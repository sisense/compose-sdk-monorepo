import { StrictMode } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SharedFormulaMenu } from './shared-formula-menu';

/** A row of the small editor's rail, beside a metadata panel: there is room on its right. */
const smallRow = { top: 212, bottom: 242, left: 724, right: 970 };
const smallButton = { top: 215, bottom: 239, left: 938, right: 962 };
/** The same row in the large editor, whose rail sits 40px off the screen's right edge. */
const largeRow = { top: 180, bottom: 210, left: 1100, right: 1399 };
const largeButton = { top: 183, bottom: 207, left: 1367, right: 1391 };

beforeEach(() => {
  window.innerWidth = 1440;
  window.innerHeight = 900;
});

describe('SharedFormulaMenu', () => {
  it('opens 2px right of its button, the first item level with the row, when there is room', () => {
    render(
      <SharedFormulaMenu
        anchor={smallButton}
        row={smallRow}
        actions={['usage', 'edit', 'delete']}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const menu = screen.getByRole('menu');
    expect(menu.style.left).toBe(`${smallButton.right + 2}px`);
    expect(menu.style.top).toBe(`${smallRow.top - 1}px`);
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Where used',
      'Edit',
      'Delete',
    ]);
  });

  it('hangs below the button when the right side has no room', () => {
    render(
      <SharedFormulaMenu
        anchor={largeButton}
        row={largeRow}
        actions={['usage']}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole('menu').style.top).toBe(`${largeButton.bottom + 2}px`);
  });

  it('takes the focus to its first item and gives it back to its button on Escape', async () => {
    const onClose = vi.fn();
    render(<button type="button">More</button>);
    const button = screen.getByRole('button', { name: 'More' });
    button.focus();
    // StrictMode runs the effect twice: the second run must not take the item for the opener.
    render(
      <StrictMode>
        <SharedFormulaMenu
          anchor={smallButton}
          row={smallRow}
          actions={['usage', 'edit', 'delete']}
          onSelect={vi.fn()}
          onClose={onClose}
        />
      </StrictMode>,
    );

    expect(screen.getByRole('menuitem', { name: 'Where used' })).toHaveFocus();
    await userEvent.setup().keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
    expect(button).toHaveFocus();
  });
});
