import type { AbstractDataPointWithEntries } from '@/domains/dashboarding/common-filters/types';
import type {
  CustomVisualizationProps,
  VisualizationStateUpdate,
} from '@/infra/plugins/widget-plugins/types';
import type { CustomWidgetStyleOptions, GenericDataOptions } from '@/types';

import type { CustomWidgetProps } from './types';

/** Size of the custom body, in pixels. */
export interface CustomBodySize {
  readonly width: number;
  readonly height: number;
}

/**
 * What the custom host resolves before it renders the body: the values that depend on the app,
 * host state or the container rather than on the widget props alone, and every interaction
 * handler the body can call.
 */
export interface CustomBodyHostState {
  /** The widget's data source, or the app's default when the widget sets none. */
  readonly dataSource: CustomWidgetProps['dataSource'];
  /**
   * The plugin-facing change handler. The body gets it only when the widget has an `onChange`,
   * so it stays absent in standalone use.
   */
  readonly onVisualizationStateChange: (update: VisualizationStateUpdate) => void;
  /** The size the body's container measured; it overrides the style options' width and height. */
  readonly size: CustomBodySize;
  /** Set on the body only when defined, so it stays absent when the widget has none. */
  readonly onDataPointClick: CustomWidgetProps['onDataPointClick'];
  /** Set on the body only when defined, so it stays absent when the widget has none. */
  readonly onDataPointContextMenu: CustomWidgetProps['onDataPointContextMenu'];
  /** Set on the body only when defined, so it stays absent when the widget has none. */
  readonly onDataPointsSelected: CustomWidgetProps['onDataPointsSelected'];
  /**
   * The host's readiness callback, resolved by the host: set only when the widget has one and the
   * registered plugin declares `abilities.signalsReady`, so a plugin that does not report
   * readiness never receives it.
   */
  readonly onReady: CustomWidgetProps['onReady'];
}

/**
 * Props of the custom body: the plugin visualization contract. The mapping also passes the other
 * widget props through, and `description` for backward compatibility with legacy custom widgets.
 */
export type CustomBodyProps = CustomVisualizationProps<
  GenericDataOptions,
  CustomWidgetStyleOptions,
  AbstractDataPointWithEntries
>;

/**
 * Maps custom widget props and the host's resolved state to the props of the custom body.
 *
 * The widget `onChange` carries change events; the body gets the host's adapter instead. The
 * widget `onReady` reaches the body only through the host state, which sets it for a plugin that
 * declares `abilities.signalsReady`.
 *
 * @param widgetProps - The widget props.
 * @param hostState - The host's resolved state.
 * @returns The props of the custom body.
 */
export const toCustomBodyProps = (
  widgetProps: CustomWidgetProps,
  hostState: CustomBodyHostState,
): CustomBodyProps => {
  const { description, onChange, onReady, ...widgetPropsForVisualization } = widgetProps;
  return {
    ...widgetPropsForVisualization,
    // Keep the documented contract: absent when no one listens (standalone use).
    ...(onChange && { onChange: hostState.onVisualizationStateChange }),
    ...(hostState.onDataPointClick && { onDataPointClick: hostState.onDataPointClick }),
    ...(hostState.onDataPointContextMenu && {
      onDataPointContextMenu: hostState.onDataPointContextMenu,
    }),
    ...(hostState.onDataPointsSelected && {
      onDataPointsSelected: hostState.onDataPointsSelected,
    }),
    ...(hostState.onReady && { onReady: hostState.onReady }),
    dataSource: hostState.dataSource,
    styleOptions: {
      ...widgetProps.styleOptions,
      width: hostState.size.width,
      height: hostState.size.height,
    },
    filters: widgetProps.filters,
    highlights: widgetProps.highlights,
    // Add `description` for backward compatibility with legacy custom widgets that might be dependent on it.
    // This should be removed once we deprecate the legacy custom widgets registration.
    ...(description ? { description } : {}),
  };
};

const noop = () => {};

/**
 * Host state for rendering a custom body outside a host, for example in a preview: a change
 * handler and interaction handlers that do nothing, so no handler of the widget props is called,
 * and the given size. The data source is the widget's own; there is
 * no app default to fall back to.
 *
 * @param widgetProps - The widget props the body is rendered for.
 * @param size - The body size, for example the plugin's declared `abilities.layout.defaultSize`.
 * @returns The neutral host state for these props.
 */
export const neutralCustomBodyHostState = (
  widgetProps: Pick<CustomWidgetProps, 'dataSource'>,
  size: CustomBodySize,
): CustomBodyHostState => ({
  dataSource: widgetProps.dataSource,
  onVisualizationStateChange: noop,
  size,
  onDataPointClick: noop,
  onDataPointContextMenu: noop,
  onDataPointsSelected: noop,
  // Nothing waits for a body rendered outside a host, so it reports no readiness.
  onReady: undefined,
});
