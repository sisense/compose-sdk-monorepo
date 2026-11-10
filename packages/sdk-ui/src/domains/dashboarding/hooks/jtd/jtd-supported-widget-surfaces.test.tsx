import { vi } from 'vitest';

import { BUILT_IN_WIDGETS } from '@/domains/widgets/built-in-widgets';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { WidgetHeaderTargets } from '@/domains/widgets/shared/widget-header/widget-header-targets';
import {
  type BuiltInWidgetKey,
  fusionTypesOfKey,
} from '@/domains/widgets/widget-identity/index.js';
import type { BeforeRenderHandler, HighchartsOptions } from '@/props';

import { applyJtdToWidget } from '../use-jtd.js';
import { canJumpToDashboard } from './can-jump-to-dashboard.js';
import { JTD_SUPPORTED_WIDGET_KEYS, widgetTypeSupportsJtd } from './jtd-supported-widget-keys.js';
import type { JtdConfig, TriggerMethod } from './jtd-types.js';

const ALL_BUILT_IN_KEYS = Object.keys(BUILT_IN_WIDGETS) as BuiltInWidgetKey[];

/** Minimal widget props for a built-in widget key. */
const widgetPropsOfKey = (key: BuiltInWidgetKey): WidgetProps => {
  const { widgetType, chartType } = BUILT_IN_WIDGETS[key] as {
    widgetType: WidgetProps['widgetType'];
    chartType?: string;
  };
  return (
    chartType === undefined
      ? { id: `widget-${key}`, widgetType, dataOptions: {}, styleOptions: {} }
      : { id: `widget-${key}`, widgetType, chartType, dataOptions: {} }
  ) as WidgetProps;
};

/**
 * Built-in widget types that JTD applies to at run time, per trigger mode, pinned on purpose. Click:
 * they emit a data-point click or a widget click. Right-click: they emit a data-point context menu.
 */
const JTD_RUN_TIME_KEYS: Readonly<Record<TriggerMethod, readonly BuiltInWidgetKey[]>> = {
  click: ALL_BUILT_IN_KEYS.filter((key) => !['table', 'filter', 'narrative'].includes(key)),
  rightclick: ALL_BUILT_IN_KEYS.filter(
    (key) =>
      !['table', 'filter', 'narrative', 'indicator', 'scattermap', 'areamap', 'text'].includes(key),
  ),
};

const TRIGGER_METHODS: readonly TriggerMethod[] = ['click', 'rightclick'];

const customWidgetProps = {
  id: 'widget-custom',
  widgetType: 'custom',
  customWidgetType: 'my-widget',
  dataOptions: {},
} as unknown as WidgetProps;

const tabberWidgetProps = {
  id: 'widget-tabber',
  widgetType: 'custom',
  customWidgetType: 'tabber-buttons',
  dataOptions: {},
  styleOptions: {},
} as unknown as WidgetProps;

const malformedWidgetProps = {
  'no widget type': { id: 'widget-no-type', dataOptions: {} },
  'unknown chart type': {
    id: 'widget-unknown-chart',
    widgetType: 'chart',
    chartType: 'not-a-chart',
    dataOptions: {},
  },
  'unknown widget type': { id: 'widget-unknown', widgetType: 'not-a-widget', dataOptions: {} },
} as unknown as Record<string, WidgetProps>;

const jtdConfigOf = (navigateType: TriggerMethod): JtdConfig => ({
  enabled: true,
  navigateType,
  jumpTargets: [{ id: 'target-dashboard', caption: 'Target' }],
  includeDashFilterDims: [],
  includeWidgetFilterDims: [],
  showJtdIcon: true,
});

const applyJtd = (widgetProps: WidgetProps, navigateType: TriggerMethod) =>
  applyJtdToWidget(widgetProps, {
    normalizedJtdConfig: jtdConfigOf(navigateType),
    dashboardFilters: [],
    originalWidgetFilters: [],
    actions: { openModal: vi.fn(), openMenu: vi.fn(), translate: vi.fn() },
  }) as WidgetProps & {
    onDataPointClick?: unknown;
    onDataPointContextMenu?: unknown;
    onBeforeRender?: BeforeRenderHandler;
  };

const hasJtdIcon = (widgetProps: WidgetProps) =>
  (widgetProps.config?.header?.items ?? []).some((item) => item.id === WidgetHeaderTargets.JtdIcon);

describe('JTD widget type list and abilities decide every JTD surface', () => {
  it.each(TRIGGER_METHODS)('applies at run time in %s mode exactly to the pinned keys', (mode) => {
    expect(
      ALL_BUILT_IN_KEYS.filter((key) => canJumpToDashboard(widgetPropsOfKey(key), mode)).sort(),
    ).toEqual([...JTD_RUN_TIME_KEYS[mode]].sort());
  });

  it('applies in click mode to every built-in chart type except table, plus pivot and text', () => {
    expect(JTD_RUN_TIME_KEYS.click).not.toContain('table');
    expect(JTD_RUN_TIME_KEYS.click).toEqual(
      expect.arrayContaining(['pivot', 'text', 'calendar-heatmap', 'indicator']),
    );
  });

  it('applies in right-click mode only to widgets that emit a context menu', () => {
    ['table', 'indicator', 'scattermap', 'areamap', 'text'].forEach((key) => {
      expect(JTD_RUN_TIME_KEYS.rightclick).not.toContain(key);
    });
    expect(JTD_RUN_TIME_KEYS.rightclick).toEqual(
      expect.arrayContaining(['pivot', 'kpi', 'column']),
    );
  });

  it('loads only types that also apply at run time in click mode', () => {
    JTD_SUPPORTED_WIDGET_KEYS.forEach((key) => {
      expect(JTD_RUN_TIME_KEYS.click).toContain(key);
    });
  });

  describe.each(ALL_BUILT_IN_KEYS)('built-in widget %s', (key) => {
    const loadable = JTD_SUPPORTED_WIDGET_KEYS.includes(key);
    const applicable = (mode: TriggerMethod) => JTD_RUN_TIME_KEYS[mode].includes(key);
    const widgetProps = widgetPropsOfKey(key);

    it('restores a saved JTD config exactly when it is in the loading list', () => {
      fusionTypesOfKey(key).forEach((fusionType) => {
        expect(widgetTypeSupportsJtd(fusionType)).toBe(loadable);
      });
    });

    it.each(TRIGGER_METHODS)(
      "is applicable in %s mode exactly when it emits that mode's trigger",
      (mode) => {
        expect(canJumpToDashboard(widgetProps, mode)).toBe(applicable(mode));
      },
    );

    it('gets click navigation exactly when JTD applies in click mode', () => {
      expect(applyJtd(widgetProps, 'click').onDataPointClick !== undefined).toBe(
        applicable('click'),
      );
    });

    it('gets right-click navigation exactly when JTD applies in right-click mode', () => {
      expect(applyJtd(widgetProps, 'rightclick').onDataPointContextMenu !== undefined).toBe(
        applicable('rightclick'),
      );
    });

    it('gets the pointer cursor exactly when it is a chart JTD applies to', () => {
      const isChart = BUILT_IN_WIDGETS[key].widgetType === 'chart';
      expect(
        applyJtd(widgetProps, 'click').onBeforeRender?.({} as HighchartsOptions)?.plotOptions
          ?.series?.cursor === 'pointer',
      ).toBe(applicable('click') && isChart);
    });

    it.each(TRIGGER_METHODS)(
      'gets the JTD icon with %s navigation exactly when JTD applies in that mode',
      (navigateType) => {
        expect(hasJtdIcon(applyJtd(widgetProps, navigateType))).toBe(applicable(navigateType));
      },
    );
  });

  it.each([
    ['custom widgets', customWidgetProps],
    ['the tabber', tabberWidgetProps],
  ])('never applies JTD to %s', (_, widgetProps) => {
    expect(canJumpToDashboard(widgetProps, 'click')).toBe(false);
    expect(canJumpToDashboard(widgetProps, 'rightclick')).toBe(false);
    expect(applyJtd(widgetProps, 'click')).toBe(widgetProps);
    expect(applyJtd(widgetProps, 'rightclick')).toBe(widgetProps);
  });

  it.each(Object.entries(malformedWidgetProps))(
    'never applies JTD to props with %s, and does not throw',
    (_, widgetProps) => {
      expect(canJumpToDashboard(widgetProps, 'click')).toBe(false);
      expect(canJumpToDashboard(widgetProps, 'rightclick')).toBe(false);
      expect(applyJtd(widgetProps, 'click')).toBe(widgetProps);
      expect(applyJtd(widgetProps, 'rightclick')).toBe(widgetProps);
    },
  );
});
