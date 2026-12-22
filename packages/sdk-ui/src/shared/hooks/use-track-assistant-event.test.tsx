/** @vitest-environment jsdom */
import type { PropsWithChildren } from 'react';
import { useEffect } from 'react';

import { BearerAuthenticator, HttpClient } from '@sisense/sdk-rest-client';
import type { AssistantTrackingEventType } from '@sisense/sdk-tracking';
import { trackProductEvent } from '@sisense/sdk-tracking';
import { render, renderHook } from '@testing-library/react';

import type { ClientApplication } from '@/infra/app/types';
import { SisenseContext } from '@/infra/contexts/sisense-context/sisense-context';

import type { TrackAssistantEvent } from './use-track-assistant-event';
import { useTrackAssistantEvent } from './use-track-assistant-event';

vi.mock('@sisense/sdk-tracking', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@sisense/sdk-tracking')>()),
  trackProductEvent: vi.fn(),
}));

const httpClient = new HttpClient(
  'http://mock-url/sometenant',
  new BearerAuthenticator('http://mock-url', 'mock-token'),
  'mock-env',
);
const app = { httpClient, settings: {} } as ClientApplication;

const createWrapper = ({
  enabled = true,
  onTrackingEvent,
  withApp = true,
}: {
  enabled?: boolean;
  onTrackingEvent?: (payload: Record<string, unknown>) => void;
  withApp?: boolean;
} = {}) =>
  function Wrapper({ children }: PropsWithChildren) {
    return (
      <SisenseContext.Provider
        value={{
          app: withApp ? app : undefined,
          tracking: { enabled, packageName: 'sdk-ui', onTrackingEvent },
          isInitialized: true,
          errorBoundary: { showErrorBox: true },
        }}
      >
        {children}
      </SisenseContext.Provider>
    );
  };

describe('useTrackAssistantEvent', () => {
  beforeEach(() => {
    vi.mocked(trackProductEvent).mockReset();
    vi.mocked(trackProductEvent).mockResolvedValue(undefined);
  });

  it('sends an unregistered assistant event with authType and the caller fields', async () => {
    const onTrackingEvent = vi.fn();
    const { result } = renderHook(() => useTrackAssistantEvent(), {
      wrapper: createWrapper({ onTrackingEvent }),
    });

    await result.current('assistantSuggestionTileClick', {
      cat: 'ai-assistant',
      eventType: 'userAction',
      position: 1,
    });

    const expectedDetails = {
      cat: 'ai-assistant',
      eventType: 'userAction',
      position: 1,
      authType: 'bearer',
    };
    expect(trackProductEvent).toHaveBeenCalledTimes(1);
    expect(trackProductEvent).toHaveBeenCalledWith(
      'assistantSuggestionTileClick',
      expectedDetails,
      httpClient,
      false,
    );
    expect(onTrackingEvent).toHaveBeenCalledWith({
      action: 'assistantSuggestionTileClick',
      ...expectedDetails,
    });
  });

  it('sends the shared callTool action with authType and to the host callback', async () => {
    const onTrackingEvent = vi.fn();
    const { result } = renderHook(() => useTrackAssistantEvent(), {
      wrapper: createWrapper({ onTrackingEvent }),
    });

    await result.current('callTool', { cat: 'ai-assistant', toolName: 'buildChart' });

    const expectedDetails = {
      cat: 'ai-assistant',
      toolName: 'buildChart',
      authType: 'bearer',
    };
    expect(trackProductEvent).toHaveBeenCalledTimes(1);
    expect(trackProductEvent).toHaveBeenCalledWith('callTool', expectedDetails, httpClient, false);
    expect(onTrackingEvent).toHaveBeenCalledWith({ action: 'callTool', ...expectedDetails });
  });

  it('ignores an action that only looks like a shared one', async () => {
    const onTrackingEvent = vi.fn();
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { result } = renderHook(() => useTrackAssistantEvent(), {
      wrapper: createWrapper({ onTrackingEvent }),
    });

    await result.current('callToolX' as AssistantTrackingEventType);
    await result.current('CallTool' as AssistantTrackingEventType);
    await result.current('mycallTool' as AssistantTrackingEventType);

    expect(trackProductEvent).not.toHaveBeenCalled();
    expect(onTrackingEvent).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledTimes(3);
    warnSpy.mockRestore();
  });

  it('does not let the caller fields replace the action or the authType', async () => {
    const onTrackingEvent = vi.fn();
    const { result } = renderHook(() => useTrackAssistantEvent(), {
      wrapper: createWrapper({ onTrackingEvent }),
    });

    await result.current('assistantReferencesChangedOnSend', {
      action: 'sdkError',
      authType: 'spoofed',
      cat: 'air',
    });

    expect(trackProductEvent).toHaveBeenCalledWith(
      'assistantReferencesChangedOnSend',
      { cat: 'air', authType: 'bearer' },
      httpClient,
      false,
    );
    expect(onTrackingEvent).toHaveBeenCalledWith({
      action: 'assistantReferencesChangedOnSend',
      cat: 'air',
      authType: 'bearer',
    });
  });

  it('ignores an action that does not start with "assistant"', async () => {
    const onTrackingEvent = vi.fn();
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { result } = renderHook(() => useTrackAssistantEvent(), {
      wrapper: createWrapper({ onTrackingEvent }),
    });

    await result.current('somethingElse' as AssistantTrackingEventType);

    expect(trackProductEvent).not.toHaveBeenCalled();
    expect(onTrackingEvent).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it('resolves without sending when untyped code passes a non-string action', async () => {
    const onTrackingEvent = vi.fn();
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { result } = renderHook(() => useTrackAssistantEvent(), {
      wrapper: createWrapper({ onTrackingEvent }),
    });

    await expect(
      result.current(undefined as unknown as AssistantTrackingEventType),
    ).resolves.toBeUndefined();
    await expect(
      result.current(Object.create(null) as AssistantTrackingEventType),
    ).resolves.toBeUndefined();

    expect(trackProductEvent).not.toHaveBeenCalled();
    expect(onTrackingEvent).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalledTimes(2);
    expect(errorSpy).toHaveBeenCalledWith('Unable to track Assistant event: TypeError');
    errorSpy.mockRestore();
  });

  it('sends in debug mode when tracking is disabled', async () => {
    const { result } = renderHook(() => useTrackAssistantEvent(), {
      wrapper: createWrapper({ enabled: false }),
    });

    await result.current('assistantSuggestionTileImpression');

    expect(trackProductEvent).toHaveBeenCalledWith(
      'assistantSuggestionTileImpression',
      { authType: 'bearer' },
      httpClient,
      true,
    );
  });

  it('sends nothing without an application', async () => {
    const { result } = renderHook(() => useTrackAssistantEvent(), {
      wrapper: createWrapper({ withApp: false }),
    });

    await result.current('assistantSuggestionTileImpression');

    expect(trackProductEvent).not.toHaveBeenCalled();
  });

  it('resolves when the host callback throws', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { result } = renderHook(() => useTrackAssistantEvent(), {
      wrapper: createWrapper({
        onTrackingEvent: () => {
          throw new TypeError('token=secret');
        },
      }),
    });

    await expect(result.current('assistantSuggestionTileClick')).resolves.toBeUndefined();
    // Only the kind of error is logged, never the thrown object or its message.
    expect(errorSpy).toHaveBeenCalledWith(
      'Unable to track Assistant event "assistantSuggestionTileClick": TypeError',
    );
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain('secret');
    errorSpy.mockRestore();
  });

  it('returns the same function across re-renders', () => {
    const { result, rerender } = renderHook(() => useTrackAssistantEvent(), {
      wrapper: createWrapper(),
    });
    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
  });

  it('uses the latest context after a re-render', async () => {
    const firstOnTrackingEvent = vi.fn();
    const latestOnTrackingEvent = vi.fn();
    const latestHttpClient = new HttpClient(
      'http://latest-url/sometenant',
      new BearerAuthenticator('http://latest-url', 'latest-token'),
      'mock-env',
    );
    const latestApp = { httpClient: latestHttpClient, settings: {} } as ClientApplication;
    let context = { app, enabled: true, onTrackingEvent: firstOnTrackingEvent };
    function Wrapper({ children }: PropsWithChildren) {
      return (
        <SisenseContext.Provider
          value={{
            app: context.app,
            tracking: {
              enabled: context.enabled,
              packageName: 'sdk-ui',
              onTrackingEvent: context.onTrackingEvent,
            },
            isInitialized: true,
            errorBoundary: { showErrorBox: true },
          }}
        >
          {children}
        </SisenseContext.Provider>
      );
    }
    const { result, rerender } = renderHook(() => useTrackAssistantEvent(), { wrapper: Wrapper });
    const trackAssistantEvent = result.current;

    context = { app: latestApp, enabled: false, onTrackingEvent: latestOnTrackingEvent };
    rerender();
    await trackAssistantEvent('assistantSuggestionTileClick');

    expect(result.current).toBe(trackAssistantEvent);
    expect(trackProductEvent).toHaveBeenCalledWith(
      'assistantSuggestionTileClick',
      { authType: 'bearer' },
      latestHttpClient,
      true,
    );
    expect(latestOnTrackingEvent).toHaveBeenCalledTimes(1);
    expect(firstOnTrackingEvent).not.toHaveBeenCalled();
  });

  it('sends an event a child fires in the commit that brings the application', () => {
    const onTrackingEvent = vi.fn();
    function Child({ track, ready }: { track: TrackAssistantEvent; ready: boolean }) {
      useEffect(() => {
        if (ready) void track('assistantSuggestionTileImpression');
      }, [ready, track]);
      return null;
    }
    function Parent({ ready }: { ready: boolean }) {
      const track = useTrackAssistantEvent();
      return <Child track={track} ready={ready} />;
    }
    const renderWith = (withApp: boolean) => (
      <SisenseContext.Provider
        value={{
          app: withApp ? app : undefined,
          tracking: { enabled: true, packageName: 'sdk-ui', onTrackingEvent },
          isInitialized: true,
          errorBoundary: { showErrorBox: true },
        }}
      >
        <Parent ready={withApp} />
      </SisenseContext.Provider>
    );
    const { rerender } = render(renderWith(false));

    rerender(renderWith(true));

    expect(trackProductEvent).toHaveBeenCalledTimes(1);
    expect(onTrackingEvent).toHaveBeenCalledTimes(1);
  });
});
