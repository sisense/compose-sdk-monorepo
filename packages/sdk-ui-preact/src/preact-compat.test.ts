import compat from 'preact/compat';
import { describe, expect, it } from 'vitest';

import PreactCompat, * as named from './preact-compat.js';

describe('preact-compat re-exports', () => {
  it('re-exports the preact/compat default export', () => {
    expect(PreactCompat).toBe(compat);
  });

  it.each(['render', 'hydrate', 'unmountComponentAtNode', 'findDOMNode'] as const)(
    're-exports %s from preact/compat',
    (name) => {
      expect(named[name]).toBeDefined();
      expect(named[name]).toBe(compat[name]);
    },
  );

  it('exposes exactly the expected named exports, each identical to preact/compat', () => {
    const expectedNames = [
      'useCallback',
      'useState',
      'useEffect',
      'useRef',
      'useMemo',
      'useContext',
      'useLayoutEffect',
      'useReducer',
      'useImperativeHandle',
      'useDebugValue',
      'useId',
      'useInsertionEffect',
      'useTransition',
      'useDeferredValue',
      'useSyncExternalStore',
      'createElement',
      'Component',
      'PureComponent',
      'Fragment',
      'createContext',
      'cloneElement',
      'createRef',
      'createFactory',
      'version',
      'render',
      'hydrate',
      'unmountComponentAtNode',
      'createPortal',
      'isValidElement',
      'isFragment',
      'isMemo',
      'findDOMNode',
      'memo',
      'forwardRef',
      'StrictMode',
      'lazy',
      'Suspense',
      'SuspenseList',
      'startTransition',
      'flushSync',
      'unstable_batchedUpdates',
      'Children',
    ] as const satisfies readonly (keyof typeof named & keyof typeof compat)[];

    const actualNames = Object.keys(named).filter((name) => name !== 'default');
    expect([...actualNames].sort()).toEqual([...expectedNames].sort());
    expectedNames.forEach((name) => {
      expect(named[name]).toBe(compat[name]);
    });
  });
});
