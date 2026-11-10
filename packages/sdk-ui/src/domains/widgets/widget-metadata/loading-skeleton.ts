import type { VisualizationSkeletonVariant, WidgetMetadata } from './types';

/**
 * The loading skeleton shape of a widget type: the one its metadata declares, or `'generic'` for a
 * type that declares none or is not known. The only place that defaults the shape.
 *
 * @param metadata - The metadata of the widget type, from its manifest or from the widget
 *   definition registry; `undefined` when the type is not known.
 * @returns The skeleton shape.
 */
export const loadingSkeletonOf = (
  metadata: Pick<WidgetMetadata, 'loadingSkeleton'> | undefined,
): VisualizationSkeletonVariant => metadata?.loadingSkeleton ?? 'generic';
