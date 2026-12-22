import type { HttpClient } from '@sisense/sdk-rest-client';

import { isAssistantTrackingEventType } from './registry.js';
import { trackCliError, trackProductEvent, trackUiError } from './tracking.js';

const fakeAction = 'sdkComponentInit';
const fakeVersion = '0.0.0';

const expectedOptions = {
  cache: 'no-store',
  redirect: 'error',
  referrerPolicy: 'same-origin',
  priority: 'low',
};

describe('tracking', () => {
  const postMock = vi.fn();
  const httpClient = { post: postMock } as unknown as HttpClient;

  beforeEach(() => {
    postMock.mockImplementation(() => Promise.resolve());
  });

  afterEach(() => {
    postMock.mockClear();
  });

  it('trackProductEvent should send valid tracking object', async () => {
    const expectedPayload = {
      action: fakeAction,
      cat: 'composesdk',
      direct: true,
      eventType: 'product',
    };

    await trackProductEvent(fakeAction, {}, httpClient);
    expect(postMock).toHaveBeenCalledWith('api/activities/', [expectedPayload], expectedOptions);
  });

  it('trackProductEvent should let caller details override the default fields', async () => {
    await trackProductEvent(
      'assistantSuggestionTileClick',
      { cat: 'ai-assistant', eventType: 'userAction' },
      httpClient,
    );
    expect(postMock).toHaveBeenCalledWith(
      'api/activities/',
      [
        {
          action: 'assistantSuggestionTileClick',
          cat: 'ai-assistant',
          direct: true,
          eventType: 'userAction',
        },
      ],
      expectedOptions,
    );
  });

  it('isAssistantTrackingEventType should accept only actions starting with "assistant"', () => {
    expect(isAssistantTrackingEventType('assistantSuggestionTileClick')).toBe(true);
    expect(isAssistantTrackingEventType('sdkComponentInit')).toBe(false);
    expect(isAssistantTrackingEventType('myAssistantEvent')).toBe(false);
    expect(isAssistantTrackingEventType('myassistantEvent')).toBe(false);
    expect(isAssistantTrackingEventType('AssistantX')).toBe(false);
  });

  it('isAssistantTrackingEventType should accept a shared action by exact name only', () => {
    expect(isAssistantTrackingEventType('callTool')).toBe(true);
    expect(isAssistantTrackingEventType('callToolX')).toBe(false);
    expect(isAssistantTrackingEventType('CallTool')).toBe(false);
    expect(isAssistantTrackingEventType('mycallTool')).toBe(false);
    expect(isAssistantTrackingEventType('calltool')).toBe(false);
  });

  it('trackProductEvent should NOT send tracking in debug mode and test environment', async () => {
    await trackProductEvent(fakeAction, {}, httpClient, true);
    expect(postMock).not.toHaveBeenCalled();
  });

  it('trackProductEvent should resolve and log when the client throws synchronously', async () => {
    const fakeError = new TypeError('Bearer secret-token');
    postMock.mockImplementationOnce(() => {
      throw fakeError;
    });
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(
      trackProductEvent(fakeAction, { cat: 'ai-assistant' }, httpClient),
    ).resolves.toBeUndefined();
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      `unable to log action=${fakeAction}, category=ai-assistant: TypeError`,
    );
    expect(JSON.stringify(consoleErrorSpy.mock.calls)).not.toContain('secret');
    consoleErrorSpy.mockRestore();
  });

  it('trackProductEvent should handle failure', async () => {
    const fakeError = new SyntaxError('Unexpected token in {"password":"secret"}');
    postMock.mockRejectedValueOnce(fakeError);

    const consoleErrorSpy = vi.spyOn(console, 'error');

    await expect(trackProductEvent(fakeAction, {}, httpClient)).resolves.toBeUndefined();
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      `unable to log action=${fakeAction}, category=composesdk: SyntaxError`,
    );
    expect(JSON.stringify(consoleErrorSpy.mock.calls)).not.toContain('secret');
  });

  describe('trackError', () => {
    const component = 'fakeComponent';
    const error = new Error('fakeError');

    const expectedPayload = {
      action: 'sdkError',
      cat: 'composesdk',
      direct: true,
      eventType: 'product',
      packageVersion: fakeVersion,
      component,
      error: error.message,
    };

    it('trackUiError should send valid tracking object', async () => {
      await trackUiError({ packageVersion: fakeVersion, component, error }, httpClient);
      expect(postMock).toHaveBeenCalledWith(
        'api/activities/',
        [{ ...expectedPayload, packageName: 'sdk-ui' }],
        expectedOptions,
      );
    });

    it('trackCliError should send valid tracking object', async () => {
      await trackCliError({ packageVersion: fakeVersion, component, error }, httpClient);
      expect(postMock).toHaveBeenCalledWith(
        'api/activities/',
        [{ ...expectedPayload, packageName: 'sdk-cli' }],
        expectedOptions,
      );
    });
  });
});
