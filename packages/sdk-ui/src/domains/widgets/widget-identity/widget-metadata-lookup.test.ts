import { BUILT_IN_WIDGETS, TABBER_WIDGET } from '../built-in-widgets';
import { BUILT_IN_CHART_TYPES } from '../built-in-widgets/__test-helpers__/chart-types';
import type { BuiltInWidget } from '../widget-metadata/built-in-widget';
import { loadingSkeletonOf } from '../widget-metadata/loading-skeleton';
import type { WidgetMetadata } from '../widget-metadata/types';
import { PLUGIN_ABILITY_DEFAULTS } from './ability-defaults';
import type { BuiltInWidgetKey } from './types';
import type { WidgetKey } from './widget-key';
import {
  type WidgetMetadataLookup,
  widgetMetadataOfAnyKey,
  widgetMetadataOfKey,
} from './widget-metadata-lookup';

const pluginMetadata: WidgetMetadata = {
  key: 'custom:my-plugin',
  displayName: 'My Plugin',
  abilities: PLUGIN_ABILITY_DEFAULTS,
};

const lookupOf = (entries: readonly WidgetMetadata[]): WidgetMetadataLookup => ({
  get: (key: WidgetKey) => entries.find((entry) => entry.key === key),
});

describe('widgetMetadataOfKey', () => {
  it('returns the manifest of every built-in key, ignoring the registry', () => {
    const registry = lookupOf([{ ...pluginMetadata, key: 'custom:line' }]);

    (Object.keys(BUILT_IN_WIDGETS) as BuiltInWidgetKey[]).forEach((key) => {
      expect(widgetMetadataOfKey(key)).toBe(BUILT_IN_WIDGETS[key]);
      expect(widgetMetadataOfKey(key, registry)).toBe(BUILT_IN_WIDGETS[key]);
    });
  });

  it('returns the tabber manifest without a registry, and ignores a registered tabber', () => {
    const registry = lookupOf([{ ...pluginMetadata, key: TABBER_WIDGET.key }]);

    expect(widgetMetadataOfKey('custom:tabber-buttons')).toBe(TABBER_WIDGET);
    expect(widgetMetadataOfKey('custom:tabber-buttons', registry)).toBe(TABBER_WIDGET);
    expect(TABBER_WIDGET.abilities.data).toBe('none');
    expect(TABBER_WIDGET.abilities.layout.defaultSize).toEqual({ width: 512, height: 32 });
  });

  it('returns the registered definition of any other custom key', () => {
    expect(widgetMetadataOfKey('custom:my-plugin', lookupOf([pluginMetadata]))).toBe(
      pluginMetadata,
    );
  });

  it('returns undefined for an unregistered custom key, or one with no registry', () => {
    expect(widgetMetadataOfKey('custom:my-plugin', lookupOf([]))).toBeUndefined();
    expect(widgetMetadataOfKey('custom:my-plugin')).toBeUndefined();
  });
});

describe('widgetMetadataOfAnyKey', () => {
  it('resolves widget keys as widgetMetadataOfKey does', () => {
    const registry = lookupOf([pluginMetadata]);

    expect(widgetMetadataOfAnyKey('pivot')).toBe(BUILT_IN_WIDGETS.pivot);
    expect(widgetMetadataOfAnyKey('custom:tabber-buttons')).toBe(TABBER_WIDGET);
    expect(widgetMetadataOfAnyKey('custom:my-plugin', registry)).toBe(pluginMetadata);
  });

  it('returns undefined for a missing type or one that is no widget key', () => {
    expect(widgetMetadataOfAnyKey(undefined)).toBeUndefined();
    expect(widgetMetadataOfAnyKey('image')).toBeUndefined();
    expect(widgetMetadataOfAnyKey('my-plugin', lookupOf([pluginMetadata]))).toBeUndefined();
  });
});

describe('loading skeleton through the lookup', () => {
  const skeletonOf = (key: WidgetKey, registry?: WidgetMetadataLookup) =>
    loadingSkeletonOf(widgetMetadataOfKey(key, registry));

  it('reads the manifest of a built-in key, with or without a definition', () => {
    expect(skeletonOf('column')).toBe('columns');
    expect(skeletonOf('narrative', lookupOf([]))).toBe('narrative');
  });

  it('reads the registered definition of a custom key', () => {
    const registry = lookupOf([{ ...pluginMetadata, loadingSkeleton: 'pie' }]);

    expect(skeletonOf('custom:my-plugin', registry)).toBe('pie');
    expect(skeletonOf('custom:my-plugin', lookupOf([pluginMetadata]))).toBe('generic');
  });

  it('gives the generic shape to the tabber and to an unknown custom key', () => {
    expect(skeletonOf('custom:tabber-buttons')).toBe('generic');
    expect(skeletonOf('custom:my-plugin', lookupOf([]))).toBe('generic');
    expect(skeletonOf('custom:my-plugin')).toBe('generic');
  });

  it.each(BUILT_IN_CHART_TYPES)('reads the manifest shape of the %s chart type', (chartType) => {
    const manifest: BuiltInWidget = BUILT_IN_WIDGETS[chartType];

    expect(loadingSkeletonOf(widgetMetadataOfAnyKey(chartType))).toBe(
      manifest.loadingSkeleton ?? 'generic',
    );
  });

  it('gives the generic shape to an untyped chart type with no manifest', () => {
    expect(loadingSkeletonOf(widgetMetadataOfAnyKey('unknown'))).toBe('generic');
    expect(loadingSkeletonOf(widgetMetadataOfAnyKey(undefined))).toBe('generic');
  });
});
