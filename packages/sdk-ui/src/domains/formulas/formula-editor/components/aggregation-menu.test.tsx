import { useState } from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { type AggregationGroup, aggregationsForColumn } from '../core/column-aggregations';
import { PopupFrameContext } from '../hooks/use-popup-frame';
import { AggregationMenu, aggregationMenuHeight } from './aggregation-menu';

const halfHour = { name: 'Round to 30 min', fn: null };
const groups: AggregationGroup[] = [
  {
    options: [
      { name: 'Years', glyph: '▦', fn: null },
      { name: 'Time', glyph: '◷', fn: null, submenu: [halfHour] },
    ],
  },
];

/** A menu opened from a button outside it, and closed by what it reports. */
function MenuFromTrigger({ trigger }: { trigger: HTMLElement }) {
  const [open, setOpen] = useState(true);
  return open ? (
    <AggregationMenu
      groups={groups}
      position={{ top: 0, left: 0 }}
      current={groups[0].options[0]}
      trigger={trigger}
      onSelect={vi.fn()}
      onClose={() => setOpen(false)}
    />
  ) : null;
}

describe('AggregationMenu', () => {
  it('opens on the option in force, moves with the arrows, and gives the focus back on Escape', async () => {
    const trigger = document.body.appendChild(document.createElement('button'));
    render(<MenuFromTrigger trigger={trigger} />);
    const user = userEvent.setup();
    const years = screen.getByRole('menuitemradio', { name: /Years/ });
    const time = screen.getByRole('menuitem', { name: /Time/ });

    expect(years).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(time).toHaveFocus();
    // Around the ends.
    await user.keyboard('{ArrowDown}');
    expect(years).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(time).toHaveFocus();
    await user.keyboard('{Home}');
    expect(years).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    trigger.remove();
  });

  it('closes on Tab, back to its trigger, for the focus to move on from there', () => {
    const trigger = document.body.appendChild(document.createElement('button'));
    render(<MenuFromTrigger trigger={trigger} />);

    fireEvent.keyDown(screen.getByRole('menuitemradio', { name: /Years/ }), { key: 'Tab' });

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    trigger.remove();
  });

  it('reaches a Time level from the keyboard, and goes back with ArrowLeft', async () => {
    const onSelect = vi.fn();
    render(
      <AggregationMenu
        groups={groups}
        position={{ top: 0, left: 0 }}
        onSelect={onSelect}
        onClose={vi.fn()}
      />,
    );
    const user = userEvent.setup();
    const time = screen.getByRole('menuitem', { name: /Time/ });

    time.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('menuitemradio', { name: 'Round to 30 min' })).toHaveFocus();

    await user.keyboard('{ArrowLeft}');
    expect(time).toHaveFocus();

    await user.keyboard('{ArrowRight}');
    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledWith(halfHour);
  });

  it('opens Time on the left, its first entry level with Time, when the frame has no room on the right', async () => {
    // The small editor's frame, 8px in; the menu hangs at its right edge, as from a rail row's ⋮.
    const frame = {
      getBounds: () => ({ top: 220, left: 257, right: 961, bottom: 764 }),
      getLayer: () => null,
    };
    render(
      <PopupFrameContext.Provider value={frame}>
        <AggregationMenu
          groups={groups}
          position={{ top: 300, left: 738 }}
          onSelect={vi.fn()}
          onClose={vi.fn()}
        />
      </PopupFrameContext.Provider>,
    );
    const menu = screen.getByRole('menu');
    const time = screen.getByRole('menuitem', { name: /Time/ });
    // jsdom lays nothing out: the menu and Time's row as the browser would measure them.
    menu.getBoundingClientRect = () =>
      ({ top: 300, bottom: 361, left: 738, right: 960 } as DOMRect);
    time.getBoundingClientRect = () =>
      ({ top: 330, bottom: 359, left: 739, right: 959 } as DOMRect);

    await userEvent.setup().hover(time);

    const submenu = screen.getAllByRole('menu')[1];
    // Its border 1px above Time, inside the menu's own 1px border.
    expect(submenu).toHaveStyle({ right: '100%', top: `${330 - 1 - (300 + 1)}px` });
  });

  it('counts its group labels at their real 26px, so a menu hung above its row ends on it', () => {
    // Two labels, a divider, eleven entries and the border.
    expect(aggregationMenuHeight(aggregationsForColumn({ type: 'datetime' }))).toBe(
      2 * 26 + 9 + 11 * 29 + 2,
    );
  });

  it('reports the pointer gone when it closes under the pointer, and only then', () => {
    const onMouseLeave = vi.fn();
    const menu = (
      <AggregationMenu
        groups={groups}
        position={{ top: 0, left: 0 }}
        current={groups[0].options[0]}
        onSelect={vi.fn()}
        onClose={vi.fn()}
        onMouseEnter={vi.fn()}
        onMouseLeave={onMouseLeave}
      />
    );
    // Closed with the pointer on it, as a pick closes it: no mouseleave comes, so it says so itself.
    const picked = render(menu);
    fireEvent.mouseEnter(screen.getByRole('menu'));
    picked.unmount();
    expect(onMouseLeave).toHaveBeenCalledTimes(1);

    // Left first, then closed: the leave was told already.
    onMouseLeave.mockClear();
    const left = render(menu);
    fireEvent.mouseEnter(screen.getByRole('menu'));
    fireEvent.mouseLeave(screen.getByRole('menu'));
    left.unmount();
    expect(onMouseLeave).toHaveBeenCalledTimes(1);
  });
});
