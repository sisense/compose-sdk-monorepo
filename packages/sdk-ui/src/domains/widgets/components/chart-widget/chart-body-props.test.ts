import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { HighchartsOptions } from '@/props';

import {
  type ChartBodyHostState,
  neutralChartBodyHostState,
  toChartBodyProps,
  withoutChartContainerSize,
} from './chart-body-props';
import type { ChartWidgetProps } from './types';

const widgetProps: ChartWidgetProps = {
  chartType: 'column',
  dataSource: DM.DataSource,
  dataOptions: { category: [DM.Commerce.Gender], value: [DM.Commerce.Revenue], breakBy: [] },
  title: 'Revenue',
  description: 'Revenue by gender',
  styleOptions: { width: 400, height: 300, legend: { enabled: true } },
  onDataPointClick: vi.fn(),
  onDataPointContextMenu: vi.fn(),
  onDataPointsSelected: vi.fn(),
  onBeforeRender: vi.fn(),
};

const hostState: ChartBodyHostState = {
  dataSource: 'Resolved',
  styleOptions: { legend: { enabled: false } },
  refreshCounter: 3,
  onHeightChange: vi.fn(),
  onDataPointClick: vi.fn(),
  onDataPointContextMenu: vi.fn(),
  onDataPointsSelected: vi.fn(),
  onBeforeRender: vi.fn(),
};

describe('withoutChartContainerSize', () => {
  it('drops width and height and keeps the rest', () => {
    expect(withoutChartContainerSize({ width: 1, height: 2, legend: { enabled: true } })).toEqual({
      legend: { enabled: true },
    });
  });

  it('gives an empty object for no style options', () => {
    expect(withoutChartContainerSize(undefined)).toEqual({});
  });
});

describe('toChartBodyProps', () => {
  it('passes the widget props through, with the host state on top', () => {
    expect(toChartBodyProps(widgetProps, hostState)).toEqual({
      ...widgetProps,
      dataSet: 'Resolved',
      styleOptions: hostState.styleOptions,
      refreshCounter: 3,
      onHeightChange: hostState.onHeightChange,
      onDataPointClick: hostState.onDataPointClick,
      onDataPointContextMenu: hostState.onDataPointContextMenu,
      onDataPointsSelected: hostState.onDataPointsSelected,
      onBeforeRender: hostState.onBeforeRender,
    });
  });

  it('takes the handlers from the host state, not the widget props', () => {
    const bodyProps = toChartBodyProps(widgetProps, hostState);

    expect(bodyProps.onDataPointClick).toBe(hostState.onDataPointClick);
    expect(bodyProps.onDataPointsSelected).toBe(hostState.onDataPointsSelected);
    expect(bodyProps.onBeforeRender).toBe(hostState.onBeforeRender);
    expect(bodyProps.onDataPointContextMenu).toBe(hostState.onDataPointContextMenu);
  });

  it('keeps an undefined onHeightChange as a key', () => {
    const bodyProps = toChartBodyProps(widgetProps, { ...hostState, onHeightChange: undefined });

    expect(bodyProps).toHaveProperty('onHeightChange', undefined);
  });

  it('does not change its inputs', () => {
    const before = { ...widgetProps };
    toChartBodyProps(widgetProps, hostState);

    expect(widgetProps).toEqual(before);
  });
});

describe('neutralChartBodyHostState', () => {
  it('has no refresh, no auto height and the widget data source', () => {
    expect(neutralChartBodyHostState(widgetProps)).toMatchObject({
      dataSource: DM.DataSource,
      styleOptions: { legend: { enabled: true } },
      refreshCounter: 0,
      onHeightChange: undefined,
    });
  });

  it('gives body props that call no handler of the widget props', () => {
    const bodyProps = toChartBodyProps(widgetProps, neutralChartBodyHostState(widgetProps));
    const options = { title: { text: 'x' } } as HighchartsOptions;
    const call = (handler: unknown, ...args: unknown[]) =>
      (handler as (...a: unknown[]) => unknown)(...args);

    expect(call(bodyProps.onDataPointClick, {}, {})).toBeUndefined();
    expect(call(bodyProps.onDataPointContextMenu, {}, {})).toBeUndefined();
    expect(call(bodyProps.onDataPointsSelected, [], {})).toBeUndefined();
    expect(call(bodyProps.onBeforeRender, options)).toBe(options);
    expect(bodyProps.onHeightChange).toBeUndefined();

    expect(widgetProps.onDataPointClick).not.toHaveBeenCalled();
    expect(widgetProps.onDataPointContextMenu).not.toHaveBeenCalled();
    expect(widgetProps.onDataPointsSelected).not.toHaveBeenCalled();
    expect(widgetProps.onBeforeRender).not.toHaveBeenCalled();
  });

  it('gives body props without the container size', () => {
    const bodyProps = toChartBodyProps(widgetProps, neutralChartBodyHostState(widgetProps));

    expect(bodyProps).toMatchObject({ dataSet: DM.DataSource, refreshCounter: 0 });
    expect(bodyProps.styleOptions).toEqual({ legend: { enabled: true } });
  });
});
