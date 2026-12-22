/** @internal */
import { useEffect, useRef } from 'preact/hooks';

import type { AnyHookFunction } from './types';

interface HookWrapperComponentProps<Hook extends AnyHookFunction> {
  /**
   * The hook to call.
   */
  hook: Hook;
  /**
   * The parameters to pass to the hook.
   */
  params: Parameters<Hook>;
  /**
   * The hook result callback function.
   */
  onResult: (result: ReturnType<Hook>) => void;
}

/**
 * Preact component that runs a hook outside of a component tree of its own, so a framework
 * wrapper can call an `sdk-ui` hook. It renders nothing.
 *
 * The hook is called with the given parameters on every render. Its result is reported after each
 * render in which it differs (by reference) from the previous one.
 *
 * @typeParam Hook - The hook to run.
 * @param props - The hook to call (`hook`), the parameters passed to it (`params`) and the
 *   callback that receives each new result (`onResult`).
 * @returns Nothing (`null`).
 */
export function HookWrapperComponent<Hook extends AnyHookFunction>(
  props: HookWrapperComponentProps<Hook>,
) {
  const { hook, params, onResult } = props;
  const prevResultRef = useRef<ReturnType<Hook> | null>(null);
  const result = hook(...params);

  useEffect(() => {
    if (prevResultRef.current !== result) {
      onResult(result);
    }
    prevResultRef.current = result;
  }, [result, onResult]);

  return null;
}
