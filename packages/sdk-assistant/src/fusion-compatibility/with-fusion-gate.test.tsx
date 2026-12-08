import type {
  AssistantProps,
  BindDashboardByIdWithAssistantResult,
} from '@sisense/sdk-assistant-internal/assistant';
import type { AppSettings } from '@sisense/sdk-ui/sisense-internal';
import { render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { buildInfo } from '../build-info';

/** App settings with only the fields the gate reads. */
type GateSettings = Pick<AppSettings, 'aiAssistantAccess' | 'serverVersion'>;

/** The gate's fields plus the language the unavailable state reads. */
type MockedSettings = GateSettings & {
  translationConfig: Pick<AppSettings['translationConfig'], 'language'>;
};

const { useAppSettingsMock } = vi.hoisted(() => ({
  useAppSettingsMock: vi.fn<() => MockedSettings | undefined>(),
}));

vi.mock('@sisense/sdk-ui/sisense-internal', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@sisense/sdk-ui/sisense-internal')>()),
  useAppSettings: () => useAppSettingsMock(),
}));

const bindingResult: BindDashboardByIdWithAssistantResult = {
  dashboardByIdProps: { dashboardOid: 'dashboard-1' },
  assistantProps: {},
  status: 'ready',
};

vi.mock('@sisense/sdk-assistant-internal/assistant', () => ({
  Assistant: (props: AssistantProps) => (
    <div data-testid="assistant-impl" data-has-close={String(Boolean(props.onClose))} />
  ),
  useBindDashboardByIdWithAssistant: vi.fn(() => bindingResult),
}));

const givenSettings = (settings: GateSettings | undefined) =>
  useAppSettingsMock.mockReturnValue(
    settings && { ...settings, translationConfig: { language: 'en-US' } },
  );

const older = '2026.4.1';
const minimum = buildInfo.minFusionVersion;

// The once-per-page-load warning is module state: each test loads the modules afresh.
const loadGate = () => import('./with-fusion-gate');

// Loading Compose SDK the first time takes seconds on a loaded runner; it stays loaded across
// `vi.resetModules()`.
beforeAll(async () => {
  await loadGate();
}, 30_000);

describe('AssistantWithFusionGate', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders nothing while the app settings load', async () => {
    const { AssistantWithFusionGate } = await loadGate();
    givenSettings(undefined);
    const { container } = render(<AssistantWithFusionGate />);

    expect(container).toBeEmptyDOMElement();
    expect(console.warn).not.toHaveBeenCalled();
  });

  it('renders the implementation without checking the version when the user has no AI access', async () => {
    const { AssistantWithFusionGate } = await loadGate();
    givenSettings({ aiAssistantAccess: false, serverVersion: older });
    render(<AssistantWithFusionGate />);

    expect(screen.getByTestId('assistant-impl')).toBeInTheDocument();
    expect(screen.queryByTestId('sdk-assistant-fusion-unavailable')).not.toBeInTheDocument();
    expect(console.warn).not.toHaveBeenCalled();
  });

  it('renders the unavailable state, and not the implementation, when Fusion is too old', async () => {
    const { AssistantWithFusionGate } = await loadGate();
    givenSettings({ aiAssistantAccess: true, serverVersion: older });
    const onClose = vi.fn();
    render(<AssistantWithFusionGate onClose={onClose} />);

    expect(screen.getByTestId('sdk-assistant-fusion-unavailable')).toBeInTheDocument();
    expect(screen.getByText(`Current Sisense version: ${older}`)).toBeInTheDocument();
    expect(screen.queryByTestId('assistant-impl')).not.toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it.each([
    [minimum],
    [`L${minimum}.1045`],
    ['2099.1.0'],
    ['0.0.23207-develop'],
    ['2026.3.1-develop'],
  ])('renders the implementation with the same props on Fusion %s', async (serverVersion) => {
    const { AssistantWithFusionGate } = await loadGate();
    givenSettings({ aiAssistantAccess: true, serverVersion });
    render(<AssistantWithFusionGate onClose={() => {}} />);

    expect(screen.getByTestId('assistant-impl')).toHaveAttribute('data-has-close', 'true');
    expect(console.warn).not.toHaveBeenCalled();
  });

  it.each([[''], ['unparsable']])(
    'renders the implementation and warns when the version is %j',
    async (serverVersion) => {
      const { AssistantWithFusionGate } = await loadGate();
      givenSettings({ aiAssistantAccess: true, serverVersion });
      render(<AssistantWithFusionGate />);

      expect(screen.getByTestId('assistant-impl')).toBeInTheDocument();
      expect(console.warn).toHaveBeenCalledTimes(1);
    },
  );

  it('warns once per page load, with both versions, however often it renders', async () => {
    const { AssistantWithFusionGate } = await loadGate();
    givenSettings({ aiAssistantAccess: true, serverVersion: older });
    const first = render(<AssistantWithFusionGate />);
    first.rerender(<AssistantWithFusionGate onClose={() => {}} />);
    first.unmount();
    render(<AssistantWithFusionGate />);

    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(vi.mocked(console.warn).mock.calls[0][0]).toEqual(
      expect.stringContaining(`needs Sisense ${minimum} or later, and this Sisense is ${older}`),
    );
  });
});

describe('useBindDashboardByIdWithFusionGate', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const renderBinding = async () => {
    const { useBindDashboardByIdWithFusionGate } = await loadGate();
    return renderHook(() => useBindDashboardByIdWithFusionGate({ dashboardOid: 'dashboard-1' }))
      .result.current;
  };

  it('reports unavailable when Fusion is too old, with the props of the implementation', async () => {
    givenSettings({ aiAssistantAccess: true, serverVersion: older });

    expect(await renderBinding()).toEqual({ ...bindingResult, status: 'unavailable' });
  });

  it.each([
    ['compatible', { aiAssistantAccess: true, serverVersion: minimum }],
    ['unknown', { aiAssistantAccess: true, serverVersion: '' }],
    ['no access', { aiAssistantAccess: false, serverVersion: older }],
    ['loading', undefined],
  ])('returns the result of the implementation when the gate is %s', async (_, settings) => {
    givenSettings(settings);

    expect(await renderBinding()).toBe(bindingResult);
  });
});
