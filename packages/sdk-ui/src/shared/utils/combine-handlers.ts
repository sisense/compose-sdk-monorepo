import flow from 'lodash-es/flow';
import isFunction from 'lodash-es/isFunction';
import over from 'lodash-es/over';

type AnyFunction = (...args: never[]) => unknown;

/**
 * Combines handlers into one, skipping the ones that are not functions.
 *
 * @param handlers - Handlers to combine; `undefined` entries are skipped.
 * @param chainHandlers - When `true`, each handler receives the previous handler's return value;
 *   otherwise every handler receives the original arguments.
 * @returns A handler that calls the valid handlers in order.
 */
export function combineHandlers<Handler extends AnyFunction>(
  handlers: (Handler | undefined)[],
  chainHandlers = false,
): Handler {
  const validHandlers = handlers.filter((handler): handler is Handler => isFunction(handler));

  if (chainHandlers) {
    return flow(validHandlers) as Handler;
  }

  const callAllHandlers: AnyFunction = over(validHandlers);
  return callAllHandlers as Handler;
}
