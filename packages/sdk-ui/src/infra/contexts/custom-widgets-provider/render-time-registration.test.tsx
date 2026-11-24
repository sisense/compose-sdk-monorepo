import { type ReactNode, StrictMode } from 'react';

import { act, render, waitFor } from '@testing-library/react';

import { useComposedDashboard } from '@/domains/dashboarding/use-composed-dashboard';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { WidgetHeaderMenuTargets } from '@/domains/widgets/shared/widget-header/widget-header-menu-targets';
import {
  type ErasedWidgetDefinition,
  type ReadonlyWidgetDefinitionRegistry,
  useWidgetDefinitionRegistry,
  useWidgetDefinitionRegistryRoot,
  type WidgetDefinitionRegistry,
  WidgetDefinitionRegistryProvider,
} from '@/domains/widgets/widget-definitions';
import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';
import { PLUGIN_ABILITY_DEFAULTS } from '@/domains/widgets/widget-identity/ability-defaults';
import { customWidgetKey } from '@/domains/widgets/widget-identity/widget-key';

import { SisenseContextProvider } from '../sisense-context/sisense-context-provider';
import type { CustomWidgetComponent } from './types';
import { useCustomWidgets } from './use-custom-widgets';

vi.mock('@/infra/app/client-application', () => ({
  // Never resolves: the provider renders its children without a client application.
  createClientApplication: vi.fn(() => new Promise(() => {})),
}));

const LEGACY_TYPE = 'render-time-widget';
const LegacyWidget: CustomWidgetComponent = () => null;

const legacyWidgetProps: WidgetProps = {
  id: 'render-time-1',
  widgetType: 'custom',
  customWidgetType: LEGACY_TYPE,
  dataOptions: {},
  title: 'Registered during render',
};

const editModeConfig = {
  widgetsPanel: {
    editMode: {
      enabled: true,
      isEditing: true,
      applyChangesAsBatch: { enabled: false },
      duplicateWidget: { enabled: true },
      renameWidget: { enabled: true },
    },
  },
};

type Seen = { duplicate: boolean; rename: boolean; body: unknown };

/** Reads the widget as a dashboard does: its Duplicate item, its renaming and its body. */
const WidgetProbe = ({ seen }: { seen: Seen[] }) => {
  const widget = useComposedDashboard({
    widgets: [legacyWidgetProps],
    config: editModeConfig,
  }).dashboard.widgets[0];
  const body = useWidgetDefinitionRegistry().get(customWidgetKey(LEGACY_TYPE))?.visualization
    .Component;
  seen.push({
    duplicate: (widget?.config?.header?.menu?.items ?? []).some(
      ({ id }) => id === WidgetHeaderMenuTargets.DuplicateWidget,
    ),
    rename: widget?.config?.header?.title?.editing?.enabled === true,
    body,
  });
  return null;
};

/** Registers the widget while rendering, as earlier versions of the `useCustomWidgets` guide showed. */
const RegisterDuringRender = () => {
  const { registerCustomWidget } = useCustomWidgets();
  registerCustomWidget(LEGACY_TYPE, LegacyWidget);
  return null;
};

/** Runs the deferred registry view update, scheduled in a microtask after a change. */
const flushRegistryUpdate = () => act(async () => {});

describe('registration during render', () => {
  let consoleError: ReturnType<typeof vi.spyOn>;
  let consoleWarn: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.stubGlobal('__PACKAGE_VERSION__', '2.0.0');
    consoleError = vi.spyOn(console, 'error');
    consoleWarn = vi.spyOn(console, 'warn');
  });

  afterEach(() => {
    consoleError.mockRestore();
    consoleWarn.mockRestore();
    vi.unstubAllGlobals();
  });

  it('gives the widget its body, Duplicate and renaming without a React warning', async () => {
    const seen: Seen[] = [];
    const tree = (withRegistration: boolean) => (
      <SisenseContextProvider url="http://localhost" token="token">
        <WidgetProbe seen={seen} />
        {withRegistration && <RegisterDuringRender />}
      </SisenseContextProvider>
    );

    // The registry provider is mounted and subscribed before the registering component renders,
    // as on a page that mounts after the app. The probe renders before that component, so it needs
    // the re-render that follows.
    const view = render(tree(false));
    await waitFor(() => expect(seen.length).toBeGreaterThan(0));
    await flushRegistryUpdate();
    expect(seen.at(-1)).toEqual({ duplicate: false, rename: false, body: undefined });

    view.rerender(tree(true));
    await flushRegistryUpdate();

    expect(seen.at(-1)).toEqual({ duplicate: true, rename: true, body: LegacyWidget });
    expect(consoleError).not.toHaveBeenCalled();
    expect(consoleWarn).not.toHaveBeenCalled();
  });

  it('changes the registry once under StrictMode: the second registration is a no-op', async () => {
    const roots: WidgetDefinitionRegistry[] = [];
    const RootProbe = () => {
      roots.push(useWidgetDefinitionRegistryRoot());
      return null;
    };

    render(
      <StrictMode>
        <WidgetDefinitionRegistryProvider internalDefinitions={BUILT_IN_WIDGET_DEFINITIONS}>
          <RootProbe />
          <RegisterDuringRender />
        </WidgetDefinitionRegistryProvider>
      </StrictMode>,
    );
    await flushRegistryUpdate();

    const root = roots[0];
    expect(root?.get(customWidgetKey(LEGACY_TYPE), 'legacy')?.visualization.Component).toBe(
      LegacyWidget,
    );
    expect(root?.getVersion()).toBe(1);
    expect(consoleError).not.toHaveBeenCalled();
  });
});

describe('deferred registry view updates', () => {
  const definitionOf = (name: string): ErasedWidgetDefinition => ({
    key: customWidgetKey(name),
    displayName: name,
    abilities: PLUGIN_ABILITY_DEFAULTS,
    visualization: { Component: () => null },
  });

  /** Mounts a provider with a view reader that counts its renders. */
  const renderViewReader = () => {
    const views: ReadonlyWidgetDefinitionRegistry[] = [];
    const roots: WidgetDefinitionRegistry[] = [];
    const ViewReader = () => {
      views.push(useWidgetDefinitionRegistry());
      roots.push(useWidgetDefinitionRegistryRoot());
      return null;
    };
    const Providers = ({ children }: { children: ReactNode }) => (
      <WidgetDefinitionRegistryProvider internalDefinitions={BUILT_IN_WIDGET_DEFINITIONS}>
        {children}
      </WidgetDefinitionRegistryProvider>
    );
    const view = render(
      <Providers>
        <ViewReader />
      </Providers>,
    );
    const root = roots[0];
    if (!root) throw new Error('The view reader did not render');
    return { views, root, unmount: view.unmount };
  };

  it('gives several registrations in one tick one re-render', async () => {
    const { views, root } = renderViewReader();
    await flushRegistryUpdate();
    const rendersBefore = views.length;

    // A synchronous act flushes any update set during it: with no deferral, it would re-render here.
    act(() =>
      ['a', 'b', 'c', 'd', 'e'].forEach((name) => root.register(definitionOf(name), 'plugin')),
    );
    expect(views).toHaveLength(rendersBefore);

    await flushRegistryUpdate();

    expect(views).toHaveLength(rendersBefore + 1);
    expect(views.at(-1)?.has('custom:e')).toBe(true);
  });

  it('drops a pending update when the provider unmounts first', async () => {
    const { root, unmount } = renderViewReader();
    await flushRegistryUpdate();
    const getVersion = vi.spyOn(root, 'getVersion');
    const consoleError = vi.spyOn(console, 'error');

    root.register(definitionOf('late'), 'plugin');
    unmount();
    await flushRegistryUpdate();

    // The flush reads the version only for a provider that is still mounted.
    expect(getVersion).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
    getVersion.mockRestore();
    consoleError.mockRestore();
  });
});
