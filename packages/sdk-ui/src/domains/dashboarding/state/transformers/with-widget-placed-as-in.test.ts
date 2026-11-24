import type { WidgetsPanelLayout } from '@/domains/dashboarding/dashboard-model';

import { withWidgetPlacedAsIn } from './with-widget-placed-as-in.js';

const cell = (widgetId: string, widthPercentage = 100) => ({ widgetId, widthPercentage });
const row = (...cells: ReturnType<typeof cell>[]) => ({ cells });
const column = (...rows: ReturnType<typeof row>[]) => ({ widthPercentage: 100, rows });
const layoutOf = (...columns: ReturnType<typeof column>[]): WidgetsPanelLayout => ({ columns });

describe('withWidgetPlacedAsIn', () => {
  it('WP-1 returns the layout as is when it already has the widget', () => {
    const layout = layoutOf(column(row(cell('a')), row(cell('new'))));

    expect(withWidgetPlacedAsIn(layoutOf(column(row(cell('new')))), 'new')(layout)).toBe(layout);
  });

  it('WP-2 places the widget after its row neighbour, which moved, splitting its width', () => {
    // Duplicating `b` put the copy beside it; meanwhile `b` moved to the top.
    const intended = layoutOf(column(row(cell('a')), row(cell('b', 50), cell('new', 50))));
    const moved = layoutOf(column(row(cell('b')), row(cell('a'))));

    expect(withWidgetPlacedAsIn(intended, 'new')(moved)).toEqual(
      layoutOf(column(row(cell('b', 50), cell('new', 50)), row(cell('a')))),
    );
  });

  it('WP-3 places the widget before its row neighbour when it was first in the row', () => {
    const intended = layoutOf(column(row(cell('new', 50), cell('a', 50))));
    const moved = layoutOf(column(row(cell('b')), row(cell('a'))));

    expect(withWidgetPlacedAsIn(intended, 'new')(moved)).toEqual(
      layoutOf(column(row(cell('b')), row(cell('new', 50), cell('a', 50)))),
    );
  });

  it('WP-4 places a row of its own after the row above it, which moved', () => {
    const intended = layoutOf(column(row(cell('a')), row(cell('new')), row(cell('b'))));
    const moved = layoutOf(column(row(cell('b')), row(cell('a'))));

    expect(withWidgetPlacedAsIn(intended, 'new')(moved)).toEqual(
      layoutOf(column(row(cell('b')), row(cell('a')), row(cell('new')))),
    );
  });

  it('WP-5 places a row of its own before the row below it when it was first', () => {
    // Converting a filter into a widget prepends it; meanwhile the rows were reordered.
    const intended = layoutOf(column(row(cell('new')), row(cell('a')), row(cell('b'))));
    const moved = layoutOf(column(row(cell('b')), row(cell('a'))));

    expect(withWidgetPlacedAsIn(intended, 'new')(moved)).toEqual(
      layoutOf(column(row(cell('b')), row(cell('new')), row(cell('a')))),
    );
  });

  it('WP-6 falls back to the end of its column when its neighbours are gone', () => {
    const intended = layoutOf(column(row(cell('a'))), column(row(cell('x')), row(cell('new'))));
    const removed = layoutOf(column(row(cell('a'))), column(row(cell('y'))));

    expect(withWidgetPlacedAsIn(intended, 'new')(removed)).toEqual(
      layoutOf(column(row(cell('a'))), column(row(cell('y')), row(cell('new')))),
    );
  });

  it('WP-7 appends a full-width row to the first column with no intended place', () => {
    const layout = layoutOf(column(row(cell('a'))), column(row(cell('b'))));
    const expected = layoutOf(column(row(cell('a')), row(cell('new'))), column(row(cell('b'))));

    expect(withWidgetPlacedAsIn(undefined, 'new')(layout)).toEqual(expected);
    expect(withWidgetPlacedAsIn(layoutOf(column(row(cell('a')))), 'new')(layout)).toEqual(expected);
  });
});
