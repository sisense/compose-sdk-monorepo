import { useContext } from 'react';

import { render, waitFor } from '@testing-library/react';

import type { LoadingIndicatorConfig } from '@/types';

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
});
