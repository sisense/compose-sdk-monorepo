import type { ReactNode } from 'react';

import { Assistant as AssistantImpl } from '@sisense/sdk-assistant-internal/assistant';
import { SisenseContextProvider } from '@sisense/sdk-ui';
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';

import { stubBrowserApis, stubSisenseServer, toUrl } from '../__test-helpers__/sisense-server-stub';
import { buildInfo } from '../build-info';
import { Assistant, useBindDashboardByIdWithAssistant } from '../index';
import { selectAssistantProps, TRACKING_PACKAGE_NAME } from './usage-tracking';

type TrackingEvent = Record<string, unknown>;

const COMPATIBLE = 'L2026.4.2.100';
const TOO_OLD = 'L2026.3.1.100';

const onTrackingEvent = vi.fn<(event: TrackingEvent) => void>();

const eventsOf = (action: string) =>
  onTrackingEvent.mock.calls.map(([event]) => event).filter((event) => event.action === action);

const Provider = ({ children }: { children?: ReactNode }) => (
  <SisenseContextProvider
    url="https://example.com"
    token="test-token"
    appConfig={{ trackingConfig: { onTrackingEvent } }}
  >
    {children}
  </SisenseContextProvider>
);

/** Lets the effects and requests that a settled render starts run to their end. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)));

/**
 * Waits until the implementation's Assistant is mounted past its loading state: its chat history
 * asks for the user's sessions. Its own init event, if it sends one, has been sent by then.
 */
const waitForImplementation = (fetchStub: ReturnType<typeof stubSisenseServer>) =>
  waitFor(() =>
    expect(
      fetchStub.mock.calls.some(([input]) => toUrl(input).includes('api/v2/ai/sessions')),
    ).toBe(true),
  );

// Mounts the real pinned implementation package against the workspace Compose SDK, as the smoke
// test does: its own `Assistant` is tracked as `sdk-assistant`, so these tests show which of the two
// init events a mount sends. Only the network, font loading and `matchMedia` are stubbed.
describe('usage tracking of the facade', () => {
  beforeEach(() => {
    onTrackingEvent.mockReset();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    stubBrowserApis();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('Assistant', () => {
    it('is tracked by the implementation itself as sdk-assistant (control)', async () => {
      const fetchStub = stubSisenseServer(COMPATIBLE);
      render(
        <Provider>
          <AssistantImpl />
        </Provider>,
      );

      await waitForImplementation(fetchStub);
      await settle();
      expect(eventsOf('sdkComponentInit')).toEqual([
        expect.objectContaining({ packageName: 'sdk-assistant', componentName: 'Assistant' }),
      ]);
    });

    it('sends one sdkComponentInit with the facade package and version, and none for the implementation inside', async () => {
      const fetchStub = stubSisenseServer(COMPATIBLE);
      const onClose = vi.fn();
      render(
        <Provider>
          <Assistant onClose={onClose} />
        </Provider>,
      );

      await waitForImplementation(fetchStub);
      await settle();
      expect(eventsOf('sdkComponentInit')).toEqual([
        expect.objectContaining({
          packageName: TRACKING_PACKAGE_NAME,
          packageVersion: buildInfo.version,
          componentName: 'Assistant',
          attributesUsed: 'onClose',
        }),
      ]);
    });

    it('sends one sdkComponentInit under StrictMode and across re-renders', async () => {
      const fetchStub = stubSisenseServer(COMPATIBLE);
      const { rerender } = render(
        <Provider>
          <Assistant />
        </Provider>,
        { reactStrictMode: true },
      );

      await waitForImplementation(fetchStub);
      rerender(
        <Provider>
          <Assistant onClose={vi.fn()} />
        </Provider>,
      );
      await settle();
      expect(eventsOf('sdkComponentInit')).toHaveLength(1);
      expect(eventsOf('sdkComponentInit')[0]).toMatchObject({ packageName: TRACKING_PACKAGE_NAME });
    });

    it('sends one sdkComponentInit when it shows that the Assistant is not available', async () => {
      stubSisenseServer(TOO_OLD);
      render(
        <Provider>
          <Assistant />
        </Provider>,
      );

      expect(
        await screen.findByRole('heading', { name: "AI Assistant isn't available" }),
      ).toBeInTheDocument();
      await settle();
      expect(eventsOf('sdkComponentInit')).toEqual([
        expect.objectContaining({
          packageName: TRACKING_PACKAGE_NAME,
          packageVersion: buildInfo.version,
          componentName: 'Assistant',
        }),
      ]);
    });
  });

  describe('useBindDashboardByIdWithAssistant', () => {
    const renderBinding = (reactStrictMode = false) =>
      renderHook(
        () =>
          useBindDashboardByIdWithAssistant(
            { dashboardOid: 'dashboard-1' },
            { onClose: () => {}, permissions: undefined },
          ),
        { wrapper: Provider, reactStrictMode },
      );

    it('sends one sdkHookInit with the facade package and version and the Assistant props in use', async () => {
      stubSisenseServer(COMPATIBLE);
      const { result } = renderBinding();

      await waitFor(() => expect(result.current.status).not.toBe('loading'));
      await settle();
      expect(eventsOf('sdkHookInit')).toEqual([
        expect.objectContaining({
          packageName: TRACKING_PACKAGE_NAME,
          packageVersion: buildInfo.version,
          hookName: 'useBindDashboardByIdWithAssistant',
          attributesUsed: 'onClose',
        }),
      ]);
    });

    it('sends one sdkHookInit under StrictMode and across re-renders', async () => {
      stubSisenseServer(COMPATIBLE);
      const { result, rerender } = renderBinding(true);

      await waitFor(() => expect(result.current.status).not.toBe('loading'));
      rerender();
      await settle();
      expect(
        eventsOf('sdkHookInit').filter(
          (event) => event.hookName === 'useBindDashboardByIdWithAssistant',
        ),
      ).toHaveLength(1);
    });

    it('sends one sdkHookInit when the Assistant is not available', async () => {
      stubSisenseServer(TOO_OLD);
      const { result } = renderBinding();

      await waitFor(() => expect(result.current.status).toBe('unavailable'));
      await settle();
      expect(eventsOf('sdkHookInit')).toEqual([
        expect.objectContaining({
          packageName: TRACKING_PACKAGE_NAME,
          packageVersion: buildInfo.version,
          hookName: 'useBindDashboardByIdWithAssistant',
        }),
      ]);
    });
  });
});

describe('selectAssistantProps', () => {
  it('picks the second argument when it is an object', () => {
    const assistantProps = { onClose: () => {} };
    expect(selectAssistantProps([{ dashboardOid: 'd' }, assistantProps])).toBe(assistantProps);
  });

  it.each([undefined, null, 'props', 1])('returns undefined for %s', (value) => {
    expect(selectAssistantProps([{ dashboardOid: 'd' }, value])).toBeUndefined();
  });
});
