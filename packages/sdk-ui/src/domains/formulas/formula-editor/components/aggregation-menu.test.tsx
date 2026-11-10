import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { AggregationGroup } from '../core/column-aggregations';
import { AggregationMenu } from './aggregation-menu';

const halfHour = { name: 'Round to 30 min', fn: null };
const groups: AggregationGroup[] = [
  {
    options: [
      { name: 'Years', glyph: '▦', fn: null },
      { name: 'Time', glyph: '◷', fn: null, submenu: [halfHour] },
    ],
  },
];

describe('AggregationMenu', () => {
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
});
