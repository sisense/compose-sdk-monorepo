import {
  type ComponentChild,
  type ComponentChildren,
  type FunctionComponent,
  h,
  render,
  type VNode,
} from 'preact';

import { CustomElement } from './component-adapter';

/**
 * Renders a Preact component into a DOM element.
 *
 * Calling it again on the same element re-renders in place: Preact diffs the new output against
 * the tree already rendered there instead of remounting it.
 *
 * @typeParam P - Props of the component.
 * @param rootElement - Element to render into.
 * @param component - Component to render.
 * @param componentProps - Props passed to the component.
 * @internal
 */
export const preactRenderComponent = <P>(
  rootElement: HTMLDivElement,
  component: FunctionComponent<P>,
  componentProps: P,
) => {
  render(h(component, componentProps as P & h.JSX.HTMLAttributes), rootElement);
};

/**
 * Creates a Preact element (virtual node) for a component, without rendering it.
 *
 * @typeParam P - Props of the component.
 * @param component - Component the element renders.
 * @param props - Props passed to the component.
 * @param children - Children passed to the component: a single child or an array of them.
 *   Defaults to no children.
 * @returns The element, ready to render or to pass to another component as a child.
 * @internal
 */
export const createElement = <P>(
  component: FunctionComponent<P>,
  props: P,
  children: ComponentChildren = [],
): VNode => {
  const childrenArray = Array.isArray(children) ? (children as ComponentChild[]) : [children];
  return h(component, props as P & h.JSX.HTMLAttributes, ...childrenArray) as VNode;
};

/**
 * Wraps a native DOM element in a Preact element, so a framework wrapper can pass its own
 * rendered content (for example, an Angular or Vue template) to an `sdk-ui` component as a child.
 *
 * When rendered, the element is a container that fills its parent (100% width and height) and
 * moves `nativeElement` into it.
 *
 * @typeParam R - Type the element is returned as, when the receiving prop expects a node type
 *   other than a Preact `VNode`. Defaults to `VNode`.
 * @param nativeElement - DOM element to show inside the container.
 * @param onDestroy - Optional callback run when the container unmounts.
 * @returns The Preact element wrapping `nativeElement`.
 * @internal
 */
export const createWrapperElement = <R = VNode>(
  nativeElement: HTMLDivElement,
  onDestroy?: () => void,
): R => createElement(CustomElement, { nativeElement, onDestroy }) as R;

type AnyObject = Record<string, any>;

/**
 * Turns a function that builds a native DOM element from props into a render function that
 * returns a Preact element, for props of `sdk-ui` components that expect a component.
 *
 * Each call of the returned function calls `handler` again and wraps its result with
 * {@link createWrapperElement}.
 *
 * @typeParam P - Props the handler receives.
 * @param handler - Function that builds the native element for the given props.
 * @returns A function that takes the props and returns the wrapping Preact element.
 * @internal
 */
export const createWrapperElementHandler = <P extends AnyObject>(
  handler: (props: P) => HTMLDivElement,
) => {
  return (props: P) => {
    const nativeElement = handler(props);
    return createWrapperElement(nativeElement);
  };
};

/**
 * Function that renders a prepared component into a container element.
 *
 * @internal
 */
export type ComponentRenderer = (containerElement: HTMLDivElement) => void;

/**
 * Creates a {@link ComponentRenderer} that renders the given Preact element into whichever
 * container it is called with.
 *
 * @param component - Preact element to render.
 * @returns A function that renders `component` into its container argument.
 * @internal
 */
export const createComponentRenderer = (component: VNode): ComponentRenderer => {
  return (containerElement: HTMLDivElement) => {
    render(component, containerElement);
  };
};
