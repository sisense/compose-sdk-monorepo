import { render, screen } from '@testing-library/react';

import type { HighchartsOptionsInternal } from '@/domains/visualizations/core/chart-options-processor/chart-options-service.js';
import type { TextStyle } from '@/types';

import { CalendarHeatmapChartsGrid } from './calendar-heatmap-charts-grid.js';
import type { MonthInfo } from './helpers/view-helpers.js';

vi.mock('@/domains/visualizations/core/highcharts-renderer', () => ({
  HighchartsRenderer: () => null,
}));

const monthChart: HighchartsOptionsInternal = {
  chart: { type: 'heatmap', polar: false, width: 400 },
  series: [],
};
const january: MonthInfo = { year: 2025, month: 1, monthName: 'January', shortMonthName: 'Jan' };

const renderMonthTitle = (style: TextStyle): HTMLElement => {
  render(
    <CalendarHeatmapChartsGrid
      monthCharts={[monthChart]}
      availableMonths={[january]}
      currentMonth={january}
      subtype="calendar-heatmap/split"
      viewType="quarter"
      size={{ width: 1200, height: 800 }}
      monthLabels={{ enabled: true, style }}
    />,
  );
  return screen.getByText(/^Jan/);
};

describe('CalendarHeatmapChartsGrid month title', () => {
  it('keeps a CSS pointer-events value of the month label style', () => {
    const title = renderMonthTitle({ pointerEvents: 'none', fontSize: '14px' });

    expect(title.style.pointerEvents).toBe('none');
    expect(title.style.fontSize).toBe('14px');
  });

  it.each(['var(--title-pointer-events)', 'env(unavailable-name, none)'])(
    'keeps a pointer-events value that is a %s reference',
    (pointerEvents) => {
      const title = renderMonthTitle({ pointerEvents, fontSize: '14px' });

      expect(title.style.pointerEvents).toBe(pointerEvents);
    },
  );

  it('leaves out a pointer-events value that is not a CSS value, and keeps the rest of the style', () => {
    const title = renderMonthTitle({ pointerEvents: 'not-a-css-value', fontSize: '14px' });

    expect(title.style.pointerEvents).toBe('');
    expect(title.style.fontSize).toBe('14px');
  });
});
