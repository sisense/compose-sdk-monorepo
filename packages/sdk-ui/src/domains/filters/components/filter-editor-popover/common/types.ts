/**
 * Utility props that let a component be restyled with `styled(Component)` from `@emotion/styled`:
 * the generated class name lands on the component's root element.
 *
 * Kept apart from a component's own props, so its business-logic props stay free of styling concerns.
 */
export type Styleable = {
  /** Class name applied to the component's root element. */
  className?: string;
};
