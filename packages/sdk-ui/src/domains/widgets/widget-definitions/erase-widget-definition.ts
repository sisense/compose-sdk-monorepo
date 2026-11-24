import type { FunctionComponent } from 'react';

import type { ErasedWidgetDefinition, VisualizationLikeProps, WidgetDefinition } from './types';

/**
 * Erases the prop types of a strict widget definition so it can be stored next to definitions of
 * other widget types.
 *
 * This is the only cast between strict and erased definitions. `visualization.Component` and
 * `designPanel.Component` take `Props` as a parameter, so they are contravariant in `Props`: a
 * `WidgetDefinition<LineChartProps>` is not assignable to any common type that keeps a callable
 * component. Erasure is safe because readers only forward props, through {@link widgetBodyAs}.
 *
 * @param definition - The strict widget definition.
 * @returns The same definition, typed as an {@link ErasedWidgetDefinition}.
 */
export function eraseWidgetDefinition<Props extends VisualizationLikeProps>(
  definition: WidgetDefinition<Props>,
): ErasedWidgetDefinition {
  // Widen to `unknown` first: the strict and erased component types do not overlap.
  const opaque: unknown = definition;
  return opaque as ErasedWidgetDefinition;
}

/**
 * Reads the body of an erased definition as a component of one family's body props: the
 * counterpart of {@link eraseWidgetDefinition} for a host that knows what its family's body takes.
 * This is how a family host renders its body. It checks the host's props against the declared
 * family type, not against the body the registry actually holds; the definition render tests check
 * each body against the output of its family's mapping.
 *
 * It takes the body component, not the definition, so a host can key a memo on the body alone: two
 * definition objects holding the same body give the same wrapper and no remount.
 *
 * @param body - The body of an erased widget definition (`visualization.Component`).
 * @typeParam Props - Props the family's body-props mapping returns.
 * @returns The body, typed as a component of those props.
 */
export function widgetBodyAs<Props extends VisualizationLikeProps>(
  body: ErasedWidgetDefinition['visualization']['Component'],
): FunctionComponent<Props> {
  // Widen to `unknown` first, as `eraseWidgetDefinition` does: the erased and strict component
  // types are contravariant in their props and do not overlap.
  const opaque: unknown = body;
  return opaque as FunctionComponent<Props>;
}
