import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import type { ChartType } from '@/types';

import { canJumpToDashboard, JTD_TRIGGER_INTERACTIONS } from './can-jump-to-dashboard.js';
import type { TriggerMethod } from './jtd-types.js';

const chartOf = (chartType: ChartType): WidgetProps => ({
  id: `widget-${chartType}`,
  widgetType: 'chart',
  chartType,
  dataOptions: {},
});

const textWidget: WidgetProps = {
  id: 'widget-text',
  widgetType: 'text',
  styleOptions: { html: '<p>Text</p>', vAlign: 'valign-middle', bgColor: '#ffffff' },
};

describe('canJumpToDashboard', () => {
  it('starts click mode from a data-point click or a widget click, right-click mode from a context menu', () => {
    expect(JTD_TRIGGER_INTERACTIONS).toEqual({
      click: ['dataPointClick', 'widgetClick'],
      rightclick: ['dataPointContextMenu'],
    });
  });

  it.each<[string, WidgetProps, boolean, boolean]>([
    ['column (click, context menu)', chartOf('column'), true, true],
    ['kpi (click, context menu)', chartOf('kpi'), true, true],
    ['indicator (click only)', chartOf('indicator'), true, false],
    ['scattermap (click only)', chartOf('scattermap'), true, false],
    ['table (no events)', chartOf('table'), false, false],
    ['text (widget click)', textWidget, true, false],
  ])('applies to %s by mode', (_, widgetProps, click, rightclick) => {
    expect(canJumpToDashboard(widgetProps, 'click')).toBe(click);
    expect(canJumpToDashboard(widgetProps, 'rightclick')).toBe(rightclick);
  });

  it('never applies to custom widgets, even though plugins emit data-point events by default', () => {
    const plugin = {
      id: 'widget-plugin',
      widgetType: 'custom',
      customWidgetType: 'my-plugin',
      dataOptions: {},
    } as unknown as WidgetProps;

    expect(canJumpToDashboard(plugin, 'click')).toBe(false);
    expect(canJumpToDashboard(plugin, 'rightclick')).toBe(false);
  });

  it('never applies to props without a widget type, and does not throw', () => {
    const untyped = { id: 'widget-untyped', dataOptions: {} } as unknown as WidgetProps;

    expect(canJumpToDashboard(untyped, 'click')).toBe(false);
    expect(canJumpToDashboard(untyped, 'rightclick')).toBe(false);
  });

  it('never applies for an unknown trigger method from an untyped caller', () => {
    expect(canJumpToDashboard(chartOf('column'), 'hover' as TriggerMethod)).toBe(false);
    expect(canJumpToDashboard(chartOf('column'), 'constructor' as TriggerMethod)).toBe(false);
  });
});
