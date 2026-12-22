import { useContext } from 'react';

import { render, waitFor } from '@testing-library/react';

import type { LoadingIndicatorConfig } from '@/types';

import { createClientApplication } from '../../app/client-application';
import { SisenseContextProvider } from './sisense-context-provider.js';
import { SisenseContext } from './sisense-context.js';

vi.mock('../../app/client-application', () => ({
  // Never resolves: the provider renders its children without a client application.
  createClientApplication: vi.fn(() => new Promise(() => {})),
}));

describe('SisenseContextProvider', () => {
  beforeEach(() => {
    vi.stubGlobal('__PACKAGE_VERSION__', '2.0.0');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('passes the loading indicator config of appConfig on before the app is created', async () => {
    const loadingIndicatorConfig: LoadingIndicatorConfig = {
      delay: 2000,
      initial: { type: 'dots' },
    };
    const received: (LoadingIndicatorConfig | undefined)[] = [];
    const Probe = () => {
      received.push(useContext(SisenseContext).loadingIndicatorConfig);
      return null;
    };

    render(
      <SisenseContextProvider
        url="http://localhost"
        token="token"
        appConfig={{ loadingIndicatorConfig }}
      >
        <Probe />
      </SisenseContextProvider>,
    );

    await waitFor(() => expect(received.length).toBeGreaterThan(0));
    expect(received.at(-1)).toBe(loadingIndicatorConfig);
  });

  it('creates the client application again when its pivot query transport changes', async () => {
    const { rerender } = render(
      <SisenseContextProvider url="http://localhost" token="token" pivotQueryTransport="websocket">
        <div />
      </SisenseContextProvider>,
    );
    await waitFor(() =>
      expect(createClientApplication).toHaveBeenLastCalledWith(
        expect.objectContaining({ pivotQueryTransport: 'websocket' }),
      ),
    );

    rerender(
      <SisenseContextProvider url="http://localhost" token="token" pivotQueryTransport="http">
        <div />
      </SisenseContextProvider>,
    );

    await waitFor(() =>
      expect(createClientApplication).toHaveBeenLastCalledWith(
        expect.objectContaining({ pivotQueryTransport: 'http' }),
      ),
    );
  });

  it('ignores the failure of a creation that newer props superseded', async () => {
    vi.mocked(createClientApplication).mockClear();
    let rejectFirst: (error: Error) => void = () => {};
    vi.mocked(createClientApplication).mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          rejectFirst = reject;
        }),
    );
    const onError = vi.fn();
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { rerender } = render(
      <SisenseContextProvider
        url="http://localhost"
        token="token"
        pivotQueryTransport="websocket"
        onError={onError}
      >
        <div />
      </SisenseContextProvider>,
    );
    await waitFor(() => expect(createClientApplication).toHaveBeenCalledTimes(1));

    rerender(
      <SisenseContextProvider
        url="http://localhost"
        token="token"
        pivotQueryTransport="http"
        onError={onError}
      >
        <div />
      </SisenseContextProvider>,
    );
    await waitFor(() => expect(createClientApplication).toHaveBeenCalledTimes(2));
    rejectFirst(new Error('superseded'));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(onError).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalledWith(
      expect.objectContaining({ message: 'superseded' }),
    );
    consoleError.mockRestore();
  });

  it('hands its pivot query transport to the client application', async () => {
    const pivotQueryTransport = 'http';

    render(
      <SisenseContextProvider
        url="http://localhost"
        token="token"
        pivotQueryTransport={pivotQueryTransport}
      >
        <div />
      </SisenseContextProvider>,
    );

    await waitFor(() =>
      expect(createClientApplication).toHaveBeenCalledWith(
        expect.objectContaining({ pivotQueryTransport }),
      ),
    );
  });
});
