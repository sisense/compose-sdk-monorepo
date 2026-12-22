/** @vitest-environment jsdom */
import type { ReactNode } from 'react';
import { Component } from 'react';

import type { HttpClient } from '@sisense/sdk-rest-client';
import { render } from '@testing-library/react';

import type { ClientApplication } from '../../../app/types';
import type { SisenseContextPayload } from '../../../contexts/sisense-context/sisense-context';
import { SisenseContext } from '../../../contexts/sisense-context/sisense-context';
import { ErrorTracker } from './error-tracker';

vi.stubGlobal('__PACKAGE_VERSION__', 'unit-test-version');

const app = { httpClient: {} as HttpClient, settings: {} } as ClientApplication;

const contextValue = (withApp: boolean): SisenseContextPayload => ({
  isInitialized: true,
  app: withApp ? app : undefined,
  tracking: { enabled: true, packageName: 'sdk-ui' },
  errorBoundary: { showErrorBox: true },
});

const Thrower = ({ shouldThrow }: { shouldThrow: boolean }) => {
  if (shouldThrow) throw new Error('boom');
  return null;
};

/** Catches what ErrorTracker rethrows, so the test render does not crash. */
class Sink extends Component<{ children: ReactNode }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

describe('ErrorTracker', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('sends an error thrown after the app became ready, though it mounted before', () => {
    // Mirrors a tracked component mounting while the context provider is still creating `app`.
    const handlerWithoutApp = vi.fn().mockResolvedValue(undefined);
    const handlerWithApp = vi.fn().mockResolvedValue(undefined);

    const Tree = ({ ready, shouldThrow }: { ready: boolean; shouldThrow: boolean }) => (
      <SisenseContext.Provider value={contextValue(ready)}>
        <Sink>
          <ErrorTracker componentName="Chart" handler={ready ? handlerWithApp : handlerWithoutApp}>
            <Thrower shouldThrow={shouldThrow} />
          </ErrorTracker>
        </Sink>
      </SisenseContext.Provider>
    );

    const { rerender } = render(<Tree ready={false} shouldThrow={false} />);
    rerender(<Tree ready shouldThrow={false} />);
    rerender(<Tree ready shouldThrow />);

    expect(handlerWithoutApp).not.toHaveBeenCalled();
    expect(handlerWithApp).toHaveBeenCalledWith(
      expect.objectContaining({ component: 'Chart', error: expect.any(Error) }),
    );
  });
});
