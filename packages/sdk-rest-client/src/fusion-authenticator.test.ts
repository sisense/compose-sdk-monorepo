import type { FusionWindow } from './fusion-authenticator.js';
import { FusionAuthenticator, isFusionAuthenticator } from './fusion-authenticator.js';

describe('FusionAuthenticator', () => {
  let auth: FusionAuthenticator;

  beforeEach(() => {
    auth = new FusionAuthenticator();
  });

  it('auth should be valid upon creation', () => {
    expect(auth.isValid()).toBe(true);
  });

  it('should invalidate auth', () => {
    auth.invalidate();
    expect(auth.isValid()).toBe(false);
  });

  it('should authenticate successfully and return true', async () => {
    global.window = {
      prism: {
        user: {
          _id: '123',
        },
      },
      document: {},
    } as FusionWindow;

    await auth.authenticate();
    const isAthenticated = await auth.authenticated();

    // flush promises
    await new Promise((resolve) => setImmediate(resolve));

    expect(isAthenticated).toBe(true);
  });

  it('should not authenticate if user is not authenticated', async () => {
    global.window = {} as FusionWindow;

    await auth.authenticate();
    const isAthenticated = await auth.authenticated();

    // flush promises
    await new Promise((resolve) => setImmediate(resolve));

    expect(isAthenticated).toBe(false);
  });

  it('should append csrf header', async () => {
    global.window = {
      prism: {
        user: {
          _id: '123',
        },
      },
      document: {},
    } as FusionWindow;

    const fakeCsrfToken = '33d57fe8-bce4-4019-96a4-a81a9e0dd625';

    Object.defineProperty(global.window.document, 'cookie', {
      writable: true,
      value: `28608c3c;XSRF-TOKEN=${fakeCsrfToken};b3864bb8cc4a`,
    });

    await auth.authenticate();

    const headers = {};

    auth.applyHeaders(headers);
    // flush promises
    await new Promise((resolve) => setImmediate(resolve));

    expect(headers).toStrictEqual({ 'X-Xsrf-Token': fakeCsrfToken });
  });

  it('should append the csrf token current at the time of the request', async () => {
    global.window = {
      prism: {
        user: {
          _id: '123',
        },
      },
      document: {},
    } as FusionWindow;
    Object.defineProperty(global.window.document, 'cookie', {
      writable: true,
      value: 'XSRF-TOKEN=token-of-the-first-sign-in',
    });

    await auth.authenticate();
    global.window.document.cookie = 'XSRF-TOKEN=token-of-the-next-sign-in';

    const headers = {};
    auth.applyHeaders(headers);

    expect(headers).toStrictEqual({ 'X-Xsrf-Token': 'token-of-the-next-sign-in' });
  });

  it('should keep the csrf token read at authentication when the cookie is gone', async () => {
    global.window = {
      prism: {
        user: {
          _id: '123',
        },
      },
      document: {},
    } as FusionWindow;
    Object.defineProperty(global.window.document, 'cookie', {
      writable: true,
      value: 'XSRF-TOKEN=token-at-authentication',
    });

    await auth.authenticate();
    global.window.document.cookie = '';

    const headers = {};
    auth.applyHeaders(headers);

    expect(headers).toStrictEqual({ 'X-Xsrf-Token': 'token-at-authentication' });
  });

  it('should append Authorization and Initialiser headers when it is WAT authorization flow', async () => {
    global.window = {
      prism: {
        user: {
          _id: '123',
        },
        $injector: {
          get: () => ({
            getParentEventTarget: () => ({
              getEnvironment: () => ({
                isTokenBasedAuth_: () => true,
                getWebSessionToken: () => 'test-wat-token',
                getHashedWebAccessToken: () => 'test-wat-initialiser',
              }),
            }),
          }),
        },
      },
      document: {},
    } as unknown as FusionWindow;

    await auth.authenticate();

    const headers = {};

    auth.applyHeaders(headers);
    // flush promises
    await new Promise((resolve) => setImmediate(resolve));

    expect(headers).toStrictEqual({
      Authorization: 'test-wat-token',
      Initialiser: 'test-wat-initialiser',
    });
  });

  it('should not append Authorization and Initialiser headers if wat or watInitialiser are missing', async () => {
    global.window = {
      prism: {
        user: {
          _id: '123',
        },
        $injector: {
          get: () => ({
            getParentEventTarget: () => ({
              getEnvironment: () => ({
                isTokenBasedAuth_: () => true,
                getWebSessionToken: () => undefined,
                getHashedWebAccessToken: () => undefined,
              }),
            }),
          }),
        },
      },
      document: {},
    } as unknown as FusionWindow;

    await auth.authenticate();

    const headers = {};

    auth.applyHeaders(headers);
    // flush promises
    await new Promise((resolve) => setImmediate(resolve));

    expect(headers).toStrictEqual({});
  });

  it('should run type guard correctly', () => {
    expect(isFusionAuthenticator(auth)).toBe(true);
  });
});
