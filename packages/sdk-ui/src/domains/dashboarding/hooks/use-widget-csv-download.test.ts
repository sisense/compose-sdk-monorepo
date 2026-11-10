import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { WidgetProps } from '@/domains/widgets/components/widget/types.js';
import {
  BUILT_IN_KEYS,
  builtInWidgetProps,
  BuiltInWidgetRegistryProvider,
  createTestWidgetRegistry,
  customWidgetProps,
  DEFAULT_PLUGIN,
  STATIC_PLUGIN,
  TABBER,
  withWidgetRegistry,
} from '@/infra/plugins/__test-helpers__/widget-abilities-registry';

import { useWidgetCsvDownload } from './use-widget-csv-download.js';

const chartWidget = (overrides?: Partial<WidgetProps>): WidgetProps =>
  ({
    id: 'w1',
    widgetType: 'chart',
    chartType: 'column',
    dataOptions: {},
    ...overrides,
  } as WidgetProps);

const textWidget = (): WidgetProps =>
  ({
    id: 'w2',
    widgetType: 'text',
    styleOptions: { html: '<p>hi</p>', bgColor: '#fff', vAlign: 'valign-middle' },
  } as WidgetProps);

/** Reads the resolved CSV download flag, which only export-capable widgets carry. */
const downloadCsvEnabled = (widget?: WidgetProps): boolean | undefined =>
  widget &&
  widget.widgetType !== 'text' &&
  widget.widgetType !== 'filter' &&
  widget.widgetType !== 'narrative'
    ? widget.config?.actions?.downloadCsv?.enabled
    : undefined;

describe('useWidgetCsvDownload', () => {
  it('merges dashboard-level enabled into widget config when widget has no override', () => {
    const widgets = [chartWidget()];
    const { result } = renderHook(() => useWidgetCsvDownload({ widgets, enabled: true }), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    expect(downloadCsvEnabled(result.current.widgets[0])).toBe(true);
  });

  it('widget-level downloadCsv.enabled takes precedence over the dashboard-level config', () => {
    const widgets = [
      chartWidget({
        config: { actions: { downloadCsv: { enabled: false } } },
      }),
    ];
    const { result } = renderHook(() => useWidgetCsvDownload({ widgets, enabled: true }), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    expect(downloadCsvEnabled(result.current.widgets[0])).toBe(false);
  });

  it('keeps a widget-level opt-in when the dashboard-level config is disabled', () => {
    // The dashboard-level value may now come from the user's export permission, so the per-widget
    // override has to survive a denying dashboard default just as it survives a permissive one.
    const widgets = [
      chartWidget({
        config: { actions: { downloadCsv: { enabled: true } } },
      }),
    ];
    const { result } = renderHook(() => useWidgetCsvDownload({ widgets, enabled: false }), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    expect(downloadCsvEnabled(result.current.widgets[0])).toBe(true);
  });

  it('leaves widgets that do not support data export untouched', () => {
    const widgets = [textWidget()];
    const { result } = renderHook(() => useWidgetCsvDownload({ widgets, enabled: true }), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    expect(result.current.widgets[0]).toBe(widgets[0]);
    expect(result.current.widgets[0]?.config).toBeUndefined();
  });

  describe('widget abilities', () => {
    const run = (widgets: WidgetProps[]) =>
      renderHook(() => useWidgetCsvDownload({ widgets, enabled: true }), {
        wrapper: withWidgetRegistry(createTestWidgetRegistry()),
      }).result.current.widgets;

    it('sets the flag on the same built-in widget types as before (chart and pivot)', () => {
      const widgets = BUILT_IN_KEYS.map((key) => builtInWidgetProps(key));
      const flagged = run(widgets)
        .filter((widget) => widget.config !== undefined)
        .map((widget) => widget.id);
      const before = widgets
        .filter((widget) => widget.widgetType === 'chart' || widget.widgetType === 'pivot')
        .map((widget) => widget.id);

      expect(flagged).toEqual(before);
    });

    it('leaves a plugin that declares data "none" untouched', () => {
      const widgets = [customWidgetProps(STATIC_PLUGIN)];

      expect(run(widgets)[0]).toBe(widgets[0]);
    });

    it('sets the flag on a plugin without a declaration, as before', () => {
      expect(downloadCsvEnabled(run([customWidgetProps(DEFAULT_PLUGIN)])[0])).toBe(true);
    });

    it('leaves the tabber untouched (data "none"; before, it got the flag but no menu item)', () => {
      const widgets = [customWidgetProps(TABBER)];

      expect(run(widgets)[0]).toBe(widgets[0]);
    });

    it('sets the flag on a custom widget no plugin registered (plugin defaults)', () => {
      const widgets = [customWidgetProps(STATIC_PLUGIN)];
      const { result } = renderHook(() => useWidgetCsvDownload({ widgets, enabled: true }), {
        wrapper: BuiltInWidgetRegistryProvider,
      });

      expect(downloadCsvEnabled(result.current.widgets[0])).toBe(true);
    });
  });
});
