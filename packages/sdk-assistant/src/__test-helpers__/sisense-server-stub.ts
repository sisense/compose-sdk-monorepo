import { designSettings } from './design-settings';

const jsonResponse = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

/**
 * The URL of a `fetch` call.
 *
 * @param input - The first argument of `fetch`.
 * @returns The URL as a string.
 */
export const toUrl = (input: RequestInfo | URL) =>
  input instanceof Request ? input.url : String(input);

/**
 * Answers the requests that load the app settings: `api/globals` reports the given Fusion version
 * and AI access. Every other request stays pending, so the Assistant mounts in its loading state
 * without a server.
 *
 * @param version - The Fusion version `api/globals` reports.
 * @returns The `fetch` stub, to read the requests back.
 */
export const stubSisenseServer = (version: string) => {
  const fetchStub = vi.fn((input: RequestInfo | URL): Promise<Response> => {
    const url = toUrl(input);
    if (url.includes('api/globals')) {
      return Promise.resolve(
        jsonResponse({
          version,
          language: 'en-US',
          props: { aiAssistantAccess: true },
          user: { tenant: { name: 'system' } },
          features: [],
          designSettings,
        }),
      );
    }
    if (url.includes('api/v1/settings/system') || url.includes('api/v2/settings/ai')) {
      return Promise.resolve(jsonResponse({}));
    }
    if (url.includes('api/palettes/')) {
      return Promise.resolve(jsonResponse({ colors: ['#00cee6'] }));
    }
    return new Promise<Response>(() => {});
  });
  vi.stubGlobal('fetch', fetchStub);
  return fetchStub;
};

// jsdom has no font loading API, which the Compose SDK theme uses for the theme's font.
class FontFaceStub {
  load() {
    return Promise.resolve(this);
  }
}

/** A media query list that never matches: jsdom has no `matchMedia`, which the Assistant reads. */
const matchMediaStub = (query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
  dispatchEvent: () => false,
});

/**
 * Stubs the browser APIs that jsdom lacks and the Assistant uses: font loading and `matchMedia`.
 * Undo it with `vi.unstubAllGlobals()`.
 */
export const stubBrowserApis = () => {
  vi.stubGlobal('FontFace', FontFaceStub);
  vi.stubGlobal('matchMedia', matchMediaStub);
  Object.defineProperty(document, 'fonts', { value: { add: vi.fn() }, configurable: true });
};
