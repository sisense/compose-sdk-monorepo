import { type ReactNode } from 'react';

import { type VNode } from 'preact';

/**
 * Any node a component of this layer renders.
 *
 * Preact runs through `preact/compat`, so the component interfaces shared with `sdk-ui` describe
 * their render output with React's node type. Named here once, so the framework wrappers built on
 * this layer can refer to a Preact node without depending on React themselves.
 *
 * @internal
 */
export type PreactNode = ReactNode;

/**
 * Props a context connector supplies to its context provider component. Untyped, because each
 * connector feeds a different provider.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
export type ContextData = any;

/**
 * Function that creates a Preact element on demand.
 */
export type ComponentBuilder = () => VNode;

/**
 * State the component adapter keeps for one context connector: whether its provider props have
 * arrived yet, and their latest value. The component renders only once every context is ready.
 */
export type Context = {
  isReady: boolean;
  data?: ContextData;
  error?: Error;
};

/**
 * Any hook function, whatever its parameters and result.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
export type AnyHookFunction = (...args: any[]) => any;

/** @internal */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
export type AnyComponentFunction<P = any> = (props: P) => any;
