import { getAuthenticator } from './authenticator.js';
import { HttpClient } from './http-client.js';
import * as interceptors from './interceptors.js';

const mockSuccessResponse = {
  ok: true,
  status: 200,
  json: () => Promise.resolve({ data: 'response data' }),
};

describe('HttpClient', () => {
  let httpClient: HttpClient;

  beforeEach(() => {
    // You can use a mock Authenticator for testing purposes
    const auth = getAuthenticator({
      url: 'https://example.com/',
      token: 'test-token',
    });
    if (auth) {
      httpClient = new HttpClient('https://example.com/', auth, 'test');
    }
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should be created successfully', () => {
    expect(httpClient).toBeInstanceOf(HttpClient);
  });

  it('should have the correct properties', () => {
    expect(httpClient.url).toBe('https://example.com/');
    expect(httpClient.env).toBe('test');
  });

  it('should call the authenticate method when logging in', async () => {
    const authenticateSpy = vi.spyOn(httpClient.auth, 'authenticate');
    await httpClient.login();
    expect(authenticateSpy).toHaveBeenCalled();
  });

  describe('call', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });
    it('should execute response interceptor with request context', async () => {
      const getResponseInterceptorSpy = vi.spyOn(interceptors, 'getResponseInterceptor');

      global.fetch = vi.fn().mockResolvedValue(mockSuccessResponse);

      await httpClient.call(httpClient.url + '/endpoint', {});
      expect(getResponseInterceptorSpy).toHaveBeenCalledWith(
        httpClient.auth,
        expect.objectContaining({
          url: expect.stringContaining(httpClient.url + '/endpoint'),
          method: 'GET',
        }),
      );
    });

    it('should execute error interceptor with request context', async () => {
      const getErrorInterceptorSpy = vi.spyOn(interceptors, 'getErrorInterceptor');

      const error = 'Test error';
      global.fetch = vi.fn().mockRejectedValue(error);

      await expect(httpClient.call(httpClient.url + '/endpoint', {})).rejects.toThrow(error);
      expect(getErrorInterceptorSpy).toHaveBeenCalledWith(
        httpClient.auth,
        expect.objectContaining({ method: 'GET' }),
      );
    });

    it('should handle successful API call', async () => {
      global.fetch = vi.fn().mockResolvedValue(mockSuccessResponse);

      const response = await httpClient.call(httpClient.url + '/endpoint', {});
      expect(response).toEqual({ data: 'response data' });
    });

    it('should handle empty response with status 204', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 204,
      });

      const response = await httpClient.call(httpClient.url + '/endpoint', {});
      expect(response).toBeUndefined();
    });

    it('should handle empty response with status 304', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 304,
      });

      const response = await httpClient.call(httpClient.url + '/endpoint', {});
      expect(response).toBeUndefined();
    });

    it('should handle empty response with status 200', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ...mockSuccessResponse,
        json: vi.fn().mockRejectedValue(new SyntaxError('Unexpected end of JSON input')),
      });

      const response = await httpClient.call(httpClient.url + '/endpoint', {});
      expect(response).toBeUndefined();
    });

    it('should include credetials to request for sso authentication', async () => {
      const ssoAuth = getAuthenticator({
        url: 'https://example.com/',
        ssoEnabled: true,
      });
      expect(ssoAuth).not.toBeNull();
      if (!ssoAuth) {
        return;
      }

      const ssoHttpClient = new HttpClient('https://example.com/', ssoAuth, 'test');

      global.fetch = vi.fn().mockResolvedValue(mockSuccessResponse);

      await ssoHttpClient.call(ssoHttpClient.url + '/endpoint', {});
      expect(global.fetch).toHaveBeenCalledWith(expect.any(String), {
        headers: {},
        credentials: 'include',
      });
    });

    it('should add tracking param by default', async () => {
      global.fetch = vi.fn().mockResolvedValue(mockSuccessResponse);

      await httpClient.call(httpClient.url + '/endpoint', {});
      expect(global.fetch).toHaveBeenCalledWith(
        httpClient.url + '/endpoint' + '?trc=test',
        expect.any(Object),
      );
    });

    it('should skip tracking if configured', async () => {
      global.fetch = vi.fn().mockResolvedValue(mockSuccessResponse);

      await httpClient.call(httpClient.url + '/endpoint', {}, { skipTrackingParam: true });
      expect(global.fetch).toHaveBeenCalledWith(httpClient.url + '/endpoint', expect.any(Object));
    });

    it('should handle blob response if configured', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        blob: () => new Blob(),
      });

      const response = await httpClient.call(
        httpClient.url + '/endpoint',
        {},
        { returnBlob: true },
      );
      expect(response).toBeInstanceOf(Blob);
    });

    it('should throw an error if response to json transformation fails', async () => {
      const error = new Error('Failed to parse JSON');
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: vi.fn().mockRejectedValue(error),
      });

      await expect(httpClient.call(httpClient.url + '/endpoint', {})).rejects.toThrow(error);
    });

    it('should throw an error if response to blob transformation fails', async () => {
      const error = new Error('Failed to create blob');
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        blob: vi.fn().mockRejectedValue(error),
      });

      await expect(
        httpClient.call(httpClient.url + '/endpoint', {}, { returnBlob: true }),
      ).rejects.toThrow(error);
    });
  });

  describe('post', () => {
    it('should call the call method with the correct parameters', async () => {
      const mockBody = { data: 'request data' };
      const callSpy = vi.spyOn(httpClient, 'call').mockResolvedValue({});
      await httpClient.post('/endpoint', mockBody, undefined);
      expect(callSpy).toHaveBeenCalledWith(
        httpClient.url + '/endpoint',
        {
          method: 'POST',
          headers: {
            Accept: 'application/json, text/plain, */*',
            'Content-Type': 'application/json;charset=UTF-8',
          },
          body: JSON.stringify(mockBody),
          signal: undefined,
        },
        undefined,
      );
    });

    it('should not stringify data when nonJSONBody is true', async () => {
      const mockBody = { data: 'request data' };
      const requestConfig = { nonJSONBody: true };
      const callSpy = vi.spyOn(httpClient, 'call').mockResolvedValue({});
      await httpClient.post('/endpoint', mockBody, undefined, undefined, requestConfig);
      expect(callSpy).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          body: mockBody,
        }),
        requestConfig,
      );
    });

    it('should pass the abort signal to the call method', async () => {
      const abortController = new AbortController();
      const callSpy = vi.spyOn(httpClient, 'call').mockResolvedValue({});
      await httpClient.post('/endpoint', {}, undefined, abortController.signal);
      expect(callSpy).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          signal: abortController.signal,
        }),
        undefined,
      );
    });

    it('should pass the request options to the call method', async () => {
      const requestOptions = { referrerPolicy: 'no-referrer' as const };
      const callSpy = vi.spyOn(httpClient, 'call').mockResolvedValue({});
      await httpClient.post('/endpoint', {}, requestOptions);
      expect(callSpy).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining(requestOptions),
        undefined,
      );
    });
  });

  describe('put', () => {
    it('should call the call method with the correct parameters', async () => {
      const mockBody = { data: 'request data' };
      const callSpy = vi.spyOn(httpClient, 'call').mockResolvedValue({});
      await httpClient.put('/endpoint', mockBody, undefined);
      // Sent as a JSON body, as `post` and `patch` send theirs.
      expect(callSpy).toHaveBeenCalledWith(
        httpClient.url + '/endpoint',
        expect.objectContaining({
          method: 'PUT',
          headers: expect.objectContaining({ 'Content-Type': expect.stringMatching(/json/) }),
          body: JSON.stringify(mockBody),
        }),
        undefined,
      );
    });
  });

  describe('get', () => {
    it('should call the call method with the correct parameters', async () => {
      const callSpy = vi.spyOn(httpClient, 'call').mockResolvedValue({});
      await httpClient.get('/endpoint', undefined);
      expect(callSpy).toHaveBeenCalledWith(
        httpClient.url + '/endpoint',
        {
          method: 'GET',
        },
        undefined,
      );
    });

    it('should pass the request options to the call method', async () => {
      const requestOptions = { referrerPolicy: 'no-referrer' as const };
      const callSpy = vi.spyOn(httpClient, 'call').mockResolvedValue({});
      await httpClient.get('/endpoint', requestOptions);
      expect(callSpy).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining(requestOptions),
        undefined,
      );
    });
  });

  describe('delete', () => {
    it('should call the call method with the correct parameters', async () => {
      const callSpy = vi.spyOn(httpClient, 'call').mockResolvedValue({});
      await httpClient.delete('/endpoint', undefined);
      expect(callSpy).toHaveBeenCalledWith(
        httpClient.url + '/endpoint',
        {
          method: 'DELETE',
        },
        undefined,
      );
    });

    it('should pass the request options to the call method', async () => {
      const requestOptions = { referrerPolicy: 'no-referrer' as const };
      const callSpy = vi.spyOn(httpClient, 'call').mockResolvedValue({});
      await httpClient.delete('/endpoint', requestOptions);
      expect(callSpy).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining(requestOptions),
        undefined,
      );
    });
  });

  describe('postStream', () => {
    const streamOf = (text: string) =>
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(text));
          controller.close();
        },
      });

    it('posts JSON with the authentication and the tracking param and returns the body', async () => {
      const body = streamOf('{"type":"a"}\n');
      global.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200, body });
      const signal = new AbortController().signal;

      const result = await httpClient.postStream(
        'api/v1/stream',
        { a: 1 },
        { headers: { Accept: 'application/x-ndjson', 'Content-Type': 'application/json' } },
        signal,
      );

      expect(result).toBe(body);
      const [url, init] = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(url).toBe('https://example.com/api/v1/stream?trc=test');
      expect(init).toMatchObject({
        method: 'POST',
        body: '{"a":1}',
        signal,
        headers: expect.objectContaining({
          Accept: 'application/x-ndjson',
          Authorization: 'Bearer test-token',
        }),
      });
    });

    it('throws with the status for a response the interceptors let through without success', async () => {
      // what SSO and Fusion authentication do with a 401
      vi.spyOn(interceptors, 'getResponseInterceptor').mockReturnValue((response) =>
        Promise.resolve(response),
      );
      global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 401, body: streamOf('{}') });

      await expect(httpClient.postStream('api/v1/stream', {})).rejects.toMatchObject({
        httpStatus: 401,
        message: expect.stringMatching(/Request failed with status 401/),
      });
    });

    it('throws for a success without a body', async () => {
      global.fetch = vi.fn().mockResolvedValue({ ok: true, status: 204, body: null });

      await expect(httpClient.postStream('api/v1/stream', {})).rejects.toMatchObject({
        httpStatus: 204,
      });
    });

    it('throws the error of a failed response with its status and reason', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        statusText: '',
        headers: {
          get: (name: string) =>
            ({ 'Content-Type': 'application/json', 'Retry-After': '2' }[name] ?? null),
        },
        json: () => Promise.resolve({ error: { message: 'draining' } }),
      });

      await expect(httpClient.postStream('api/v1/stream', {})).rejects.toMatchObject({
        httpStatus: 503,
        serverMessage: 'draining',
        retryAfterMs: 2000,
      });
    });
  });

  describe('options.onError', () => {
    const createBearerAuthenticator = () => {
      const auth = getAuthenticator({ url: 'https://example.com/', token: 'test-token' });
      if (!auth) throw new Error('bearer authenticator is missing');
      return auth;
    };

    it('is invoked with a classified event when a request fails', async () => {
      const auth = createBearerAuthenticator();
      const onError = vi.fn();
      const client = new HttpClient('https://example.com/', auth, 'test', {}, { onError });

      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        statusText: 'Forbidden',
        headers: { get: () => null },
      });

      await expect(client.post('api/v1/things', { a: 1 })).rejects.toThrow(/Access denied/);
      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError.mock.calls[0][0]).toMatchObject({
        kind: 'forbidden',
        status: 403,
        method: 'POST',
        authType: 'bearer',
        url: expect.stringContaining('https://example.com/api/v1/things'),
      });
    });

    it('is not invoked when the request opts out via skipErrorNotification', async () => {
      const auth = createBearerAuthenticator();
      const onError = vi.fn();
      const client = new HttpClient('https://example.com/', auth, 'test', {}, { onError });

      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        statusText: 'Forbidden',
        headers: { get: () => null },
      });

      await expect(
        client.get('api/v1/things', {}, { skipErrorNotification: true }),
      ).rejects.toThrow(/Access denied/);
      expect(onError).not.toHaveBeenCalled();
    });

    it('is invoked only for the failures a skipErrorNotification function does not skip', async () => {
      const auth = createBearerAuthenticator();
      const onError = vi.fn();
      const client = new HttpClient('https://example.com/', auth, 'test', {}, { onError });
      const skipErrorNotification = vi.fn((event: { status?: number }) => event.status === 503);
      const failWith = (status: number) => {
        global.fetch = vi.fn().mockResolvedValue({
          ok: false,
          status,
          statusText: '',
          headers: { get: () => null },
        });
        return client.get('api/v1/things', {}, { skipErrorNotification }).catch(() => undefined);
      };

      await failWith(503);
      expect(onError).not.toHaveBeenCalled();
      await failWith(500);
      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError.mock.calls[0][0]).toMatchObject({ kind: 'server', status: 500 });
      expect(skipErrorNotification).toHaveBeenCalledTimes(2);
    });

    it('defaults to an empty options object', () => {
      expect(httpClient.options).toEqual({});
    });
  });
});
