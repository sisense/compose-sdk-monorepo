import { SisenseContextProvider } from '@sisense/sdk-ui';
import { render, screen, waitFor } from '@testing-library/react';

import { stubBrowserApis, stubSisenseServer, toUrl } from './__test-helpers__/sisense-server-stub';
import { Assistant } from './index';

// Mounts the real implementation package against the workspace Compose SDK. Only the network, font
// loading and `matchMedia` are stubbed (jsdom logs that it cannot parse the Assistant's stylesheet, which does
// not affect the test).
describe('Assistant', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    stubBrowserApis();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('mounts inside SisenseContextProvider and adds its global styles', async () => {
    stubSisenseServer('L2026.4.2.100');
    const { container } = render(
      <SisenseContextProvider url="https://example.com" token="test-token">
        <Assistant />
      </SisenseContextProvider>,
    );

    await waitFor(() => expect(container.querySelector('#ai-studio')).toBeInTheDocument());
    const styles = Array.from(
      document.head.querySelectorAll('style'),
      ({ textContent }) => textContent ?? '',
    );
    expect(styles.some((css) => css.includes('#ai-studio'))).toBe(true);
    expect(screen.queryByTestId('sdk-assistant-fusion-unavailable')).not.toBeInTheDocument();
  });

  it("shows the host's starter prompts on the welcome screen", async () => {
    stubSisenseServer('L2026.4.2.100');
    render(
      <SisenseContextProvider url="https://example.com" token="test-token">
        <Assistant
          config={{
            starterPrompts: {
              custom: [
                { label: 'Revenue', prompt: 'Show revenue by month', icon: 'chart' },
                { label: 'Summary', prompt: 'Summarize this dashboard' },
                { label: 'Hidden', prompt: 'Past maxVisible' },
              ],
              builtIns: 'none',
              maxVisible: 2,
            },
          }}
        />
      </SisenseContextProvider>,
    );

    expect(await screen.findByRole('button', { name: 'Revenue' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Summary' })).toBeInTheDocument();
    expect(screen.queryByText('Hidden')).not.toBeInTheDocument();
  });

  it('shows the unavailable state, and does not mount the Assistant, on a Fusion that is too old', async () => {
    const fetchStub = stubSisenseServer('L2026.3.1.100');
    const { container } = render(
      <SisenseContextProvider url="https://example.com" token="test-token">
        <Assistant />
      </SisenseContextProvider>,
    );

    expect(
      await screen.findByRole('heading', { name: "AI Assistant isn't available" }),
    ).toBeInTheDocument();
    expect(screen.getByText('Current Sisense version: L2026.3.1.100')).toBeInTheDocument();
    expect(container.querySelector('#ai-studio')).not.toBeInTheDocument();
    // Only the app settings were requested: no chat, history or AI request. The usage event
    // (`api/activities`) is covered by `usage-tracking.test.tsx`.
    const paths = fetchStub.mock.calls.map(([input]) => new URL(toUrl(input)).pathname);
    expect(paths.filter((path) => path !== '/api/activities/').sort()).toEqual([
      '/api/globals',
      '/api/palettes/Vivid',
      '/api/v1/settings/system',
      '/api/v2/settings/ai',
    ]);
  });
});
