import { useState } from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { MenuItemSection } from '../../../../types.js';
import { ContextMenu } from './context-menu.js';

const position = { left: 10, top: 10 };

const hover = async (user: ReturnType<typeof userEvent.setup>, text: string) => {
  const item = screen.getByText(text).closest('li');
  if (!item) throw new Error(`No menu item for "${text}"`);
  await user.hover(item);
};

describe('ContextMenu', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the sections and closes the menu before running an item click handler', async () => {
    const user = userEvent.setup();
    const calls: string[] = [];
    const closeContextMenu = vi.fn(() => calls.push('close'));
    const onClick = vi.fn(() => calls.push('click'));
    render(
      <ContextMenu
        position={position}
        closeContextMenu={closeContextMenu}
        itemSections={[{ sectionTitle: 'Section A', items: [{ caption: 'Item 1', onClick }] }]}
      />,
    );

    expect(screen.getByText('Section A')).toBeInTheDocument();
    await user.click(screen.getByText('Item 1'));

    expect(calls).toEqual(['close', 'click']);
  });

  it('keeps showing the last item sections when `itemSections` is removed', () => {
    const closeContextMenu = vi.fn();
    const { rerender } = render(
      <ContextMenu
        position={position}
        closeContextMenu={closeContextMenu}
        itemSections={[{ items: [{ caption: 'First' }] }]}
      />,
    );
    expect(screen.getByText('First')).toBeInTheDocument();

    rerender(
      <ContextMenu
        position={position}
        closeContextMenu={closeContextMenu}
        itemSections={[{ items: [{ caption: 'Second' }] }]}
      />,
    );
    expect(screen.getByText('Second')).toBeInTheDocument();
    expect(screen.queryByText('First')).not.toBeInTheDocument();

    rerender(<ContextMenu position={position} closeContextMenu={closeContextMenu} />);
    expect(screen.getByText('Second')).toBeInTheDocument();
  });

  it('opens nested sub-items, anchored to their parent item, on hover', async () => {
    const user = userEvent.setup();
    const parentRect = { top: 100, left: 200, right: 250, bottom: 120, width: 50, height: 20 };
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      const rect = this.classList.contains('csdk-menu-item')
        ? parentRect
        : { top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 };
      return { ...rect, x: rect.left, y: rect.top, toJSON: () => rect };
    });
    const closeContextMenu = vi.fn();
    const onSubClick = vi.fn();
    const itemSections: MenuItemSection[] = [
      {
        items: [
          {
            caption: 'Parent',
            subItems: [
              { sectionTitle: 'Sub section', items: [{ caption: 'Child', onClick: onSubClick }] },
              {
                items: [
                  {
                    caption: 'Nested parent',
                    subItems: [{ items: [{ caption: 'Grandchild' }] }],
                  },
                ],
              },
            ],
          },
        ],
      },
    ];
    render(
      <ContextMenu
        position={position}
        closeContextMenu={closeContextMenu}
        itemSections={itemSections}
      />,
    );
    expect(screen.queryByText('Child')).not.toBeInTheDocument();

    await hover(user, 'Parent');
    expect(screen.getByText('Sub section')).toBeInTheDocument();
    expect(screen.getByText('Child')).toBeInTheDocument();
    // The submenu opens to the right of its parent item.
    expect(screen.getByText('Child').closest('.MuiPopover-paper')).toHaveStyle({
      top: '100px',
      left: '250px',
    });

    await hover(user, 'Nested parent');
    expect(screen.getByText('Grandchild')).toBeInTheDocument();

    await user.click(screen.getByText('Child'));
    expect(closeContextMenu).toHaveBeenCalledOnce();
    expect(onSubClick).toHaveBeenCalledOnce();
  });

  it('settles when the item sections are a new array on every render', () => {
    const Parent = () => {
      const [count, setCount] = useState(0);
      return (
        <>
          <button onClick={() => setCount((c) => c + 1)}>rerender</button>
          <ContextMenu
            position={position}
            closeContextMenu={vi.fn()}
            itemSections={[{ items: [{ caption: `Item ${count}` }] }]}
          />
        </>
      );
    };
    render(<Parent />);
    expect(screen.getByText('Item 0')).toBeInTheDocument();

    fireEvent.click(screen.getByText('rerender'));
    fireEvent.click(screen.getByText('rerender'));
    expect(screen.getByText('Item 2')).toBeInTheDocument();
  });
});
