import omit from 'lodash-es/omit';

import * as DM from '@/__test-helpers__/sample-ecommerce';

import {
  type CustomBodyHostState,
  neutralCustomBodyHostState,
  toCustomBodyProps,
} from './custom-body-props';
import type { CustomWidgetProps } from './types';

const widgetProps: CustomWidgetProps = {
  customWidgetType: 'my-widget',
  dataOptions: { category: [{ column: DM.Commerce.Gender }] },
  title: 'Custom',
  filters: [],
  highlights: [],
  styleOptions: { width: 800, height: 600, header: { hidden: false } },
  onDataPointClick: vi.fn(),
  onDataPointContextMenu: vi.fn(),
  onDataPointsSelected: vi.fn(),
};

const hostState: CustomBodyHostState = {
  dataSource: 'Resolved',
  onVisualizationStateChange: vi.fn(),
  size: { width: 300, height: 200 },
  onDataPointClick: widgetProps.onDataPointClick,
  onDataPointContextMenu: widgetProps.onDataPointContextMenu,
  onDataPointsSelected: widgetProps.onDataPointsSelected,
  onReady: undefined,
};

describe('toCustomBodyProps', () => {
  it('passes the widget props with the resolved data source and the measured size', () => {
    expect(toCustomBodyProps(widgetProps, hostState)).toEqual({
      ...widgetProps,
      dataSource: 'Resolved',
      styleOptions: { header: { hidden: false }, width: 300, height: 200 },
    });
  });

  it('takes the interaction handlers from the host state', () => {
    const handlers = {
      onDataPointClick: vi.fn(),
      onDataPointContextMenu: vi.fn(),
      onDataPointsSelected: vi.fn(),
    };

    expect(toCustomBodyProps(widgetProps, { ...hostState, ...handlers })).toMatchObject(handlers);
  });

  it('leaves out an interaction handler neither the widget nor the host has', () => {
    const withoutClick = omit(widgetProps, 'onDataPointClick');
    const bodyProps = toCustomBodyProps(withoutClick, {
      ...hostState,
      onDataPointClick: undefined,
    });

    expect(bodyProps).not.toHaveProperty('onDataPointClick');
  });

  it('gives the host adapter as onChange only when the widget listens', () => {
    const onChange = vi.fn();

    expect(toCustomBodyProps({ ...widgetProps, onChange }, hostState).onChange).toBe(
      hostState.onVisualizationStateChange,
    );
    expect(toCustomBodyProps(widgetProps, hostState)).not.toHaveProperty('onChange');
  });

  it('takes the readiness callback from the host state, not from the widget props', () => {
    const onReady = vi.fn();

    expect(toCustomBodyProps({ ...widgetProps, onReady }, hostState)).not.toHaveProperty('onReady');
    expect(toCustomBodyProps({ ...widgetProps, onReady }, { ...hostState, onReady }).onReady).toBe(
      onReady,
    );
  });

  it('passes the description only when it is set', () => {
    expect(toCustomBodyProps({ ...widgetProps, description: 'About' }, hostState)).toMatchObject({
      description: 'About',
    });
    expect(toCustomBodyProps({ ...widgetProps, description: '' }, hostState)).not.toHaveProperty(
      'description',
    );
  });
});

describe('neutralCustomBodyHostState', () => {
  it('has the widget data source, the given size and a change handler that does nothing', () => {
    const size = { width: 512, height: 32 };
    const neutral = neutralCustomBodyHostState(widgetProps, size);

    expect(neutral).toEqual({
      dataSource: undefined,
      onVisualizationStateChange: expect.any(Function),
      size,
      onDataPointClick: expect.any(Function),
      onDataPointContextMenu: expect.any(Function),
      onDataPointsSelected: expect.any(Function),
      onReady: undefined,
    });
    expect(neutral.onVisualizationStateChange({})).toBeUndefined();
  });

  it('gives body props that call no handler of the widget props', () => {
    const onChange = vi.fn();
    const props = { ...widgetProps, onChange };
    const bodyProps = toCustomBodyProps(
      props,
      neutralCustomBodyHostState(props, { width: 10, height: 20 }),
    );
    const call = (handler: unknown, ...args: unknown[]) =>
      (handler as (...a: unknown[]) => unknown)(...args);

    expect(call(bodyProps.onDataPointClick, {}, {})).toBeUndefined();
    expect(call(bodyProps.onDataPointContextMenu, {}, {})).toBeUndefined();
    expect(call(bodyProps.onDataPointsSelected, [], {})).toBeUndefined();
    expect(call(bodyProps.onChange, {})).toBeUndefined();
    expect(bodyProps).not.toHaveProperty('onReady');
    expect(widgetProps.onDataPointClick).not.toHaveBeenCalled();
    expect(widgetProps.onDataPointContextMenu).not.toHaveBeenCalled();
    expect(widgetProps.onDataPointsSelected).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('gives body props in the given size', () => {
    const bodyProps = toCustomBodyProps(
      { ...widgetProps, dataSource: DM.DataSource },
      neutralCustomBodyHostState({ dataSource: DM.DataSource }, { width: 10, height: 20 }),
    );

    expect(bodyProps).toMatchObject({
      dataSource: DM.DataSource,
      styleOptions: { width: 10, height: 20 },
    });
  });
});
