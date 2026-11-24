import { type ReactNode, useContext, useEffect } from 'react';

import { filterFactory } from '@sisense/sdk-data';
import { act, renderHook } from '@testing-library/react';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { DashboardModule } from '@/domains/dashboarding/dashboard-module';
import { useComposedDashboard } from '@/domains/dashboarding/use-composed-dashboard';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { WidgetHeaderMenuTargets } from '@/domains/widgets/shared/widget-header/widget-header-menu-targets';
import {
  WidgetDefinitionRegistryContext,
  WidgetDefinitionRegistryProvider,
} from '@/domains/widgets/widget-definitions';
import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';
import { customWidgetKey } from '@/domains/widgets/widget-identity';
import { MenuProvider } from '@/infra/contexts/menu-provider/menu-provider';
import { ModalProvider } from '@/infra/contexts/modal-provider/modal-provider';
import { ModuleProvider } from '@/infra/modules';
import { toLegacyWidgetDefinition } from '@/infra/plugins/widget-plugins/to-legacy-widget-definition';

import { CustomWidgetsProviderAdapter } from './custom-widgets-provider-adapter';
import type { CustomWidgetComponent } from './types';
import { useCustomWidgets } from './use-custom-widgets';

const LEGACY_TYPE = 'legacy-widget';
const LegacyWidget: CustomWidgetComponent = () => null;

const selection = filterFactory.members(DM.Commerce.AgeRange, ['0-18'], { guid: 'sel' });

const legacyWidgetProps = {
  id: 'legacy-1',
  widgetType: 'custom',
  customWidgetType: LEGACY_TYPE,
  dataOptions: { category: [{ column: DM.Commerce.AgeRange }], value: [] },
  title: 'Legacy',
} as WidgetProps;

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

/** The type facts the dashboard derives from the widget's abilities. */
const affordancesOf = (widget: WidgetProps | undefined) => ({
  duplicate: (widget?.config?.header?.menu?.items ?? []).some(
    ({ id }) => id === WidgetHeaderMenuTargets.DuplicateWidget,
  ),
  rename: widget?.config?.header?.title?.editing?.enabled === true,
  highlights: (widget as { highlights?: unknown } | undefined)?.highlights,
});

const REGISTERED = { duplicate: true, rename: true, highlights: [selection] };

/**
 * Builds the providers around a composed dashboard.
 *
 * @param inner - Rendered inside the registry, around the children.
 * @returns The wrapper component.
 */
const providersWith = (inner: (children: ReactNode) => ReactNode) =>
  function Providers({ children }: { children: ReactNode }) {
    return (
      <ModuleProvider modules={[DashboardModule]}>
        <WidgetDefinitionRegistryProvider internalDefinitions={BUILT_IN_WIDGET_DEFINITIONS}>
          <MenuProvider>
            <ModalProvider>{inner(children)}</ModalProvider>
          </MenuProvider>
        </WidgetDefinitionRegistryProvider>
      </ModuleProvider>
    );
  };

/** Runs the deferred registry view update, scheduled in a microtask after a change. */
const flushRegistryUpdate = () => act(async () => {});

const useComposedLegacyWidget = () =>
  useComposedDashboard({
    widgets: [legacyWidgetProps],
    filters: [selection],
    config: editModeConfig,
  }).dashboard.widgets[0];

describe('late legacy widget registration', () => {
  it('gives a widget registered by the wrapper adapter its abilities with no other re-render', async () => {
    const customWidgetsMap = new Map([[LEGACY_TYPE, LegacyWidget]]);
    const { result } = renderHook(useComposedLegacyWidget, {
      wrapper: providersWith((children) => (
        <CustomWidgetsProviderAdapter context={{ customWidgetsMap }}>
          {children}
        </CustomWidgetsProviderAdapter>
      )),
    });
    await flushRegistryUpdate();

    expect(affordancesOf(result.current)).toEqual(REGISTERED);
  });

  it('gives a widget registered through useCustomWidgets in an effect its abilities', async () => {
    const RegisterInEffect = ({ children }: { children: ReactNode }) => {
      const { registerCustomWidget } = useCustomWidgets();
      useEffect(() => registerCustomWidget(LEGACY_TYPE, LegacyWidget), [registerCustomWidget]);
      return <>{children}</>;
    };
    const { result } = renderHook(useComposedLegacyWidget, {
      wrapper: providersWith((children) => <RegisterInEffect>{children}</RegisterInEffect>),
    });
    await flushRegistryUpdate();

    expect(affordancesOf(result.current)).toEqual(REGISTERED);
  });

  it('takes the abilities away when the widget is unregistered', async () => {
    let unregister: (() => void) | undefined;
    const RegisterInEffect = ({ children }: { children: ReactNode }) => {
      const { registerCustomWidget, unregisterCustomWidget } = useCustomWidgets();
      useEffect(() => {
        registerCustomWidget(LEGACY_TYPE, LegacyWidget);
        unregister = () => unregisterCustomWidget(LEGACY_TYPE);
      }, [registerCustomWidget, unregisterCustomWidget]);
      return <>{children}</>;
    };
    const { result } = renderHook(useComposedLegacyWidget, {
      wrapper: providersWith((children) => <RegisterInEffect>{children}</RegisterInEffect>),
    });
    await flushRegistryUpdate();
    expect(affordancesOf(result.current)).toEqual(REGISTERED);

    if (!unregister) throw new Error('The registering effect did not run');
    act(unregister);
    await flushRegistryUpdate();

    expect(affordancesOf(result.current)).toMatchObject({ duplicate: false, rename: false });
    expect(affordancesOf(result.current).highlights).not.toEqual([selection]);
  });

  it('keeps the context value when a registration changes nothing', async () => {
    const { result } = renderHook(() => useContext(WidgetDefinitionRegistryContext), {
      wrapper: providersWith((children) => children),
    });
    const initial = result.current;
    const registry = initial?.root;

    act(() => registry?.register(toLegacyWidgetDefinition(LEGACY_TYPE, LegacyWidget), 'legacy'));
    await flushRegistryUpdate();
    const afterFirst = result.current;
    expect(afterFirst).not.toBe(initial);
    expect(afterFirst?.root).toBe(registry);

    act(() => {
      registry?.register(toLegacyWidgetDefinition(LEGACY_TYPE, LegacyWidget), 'legacy');
      registry?.unregister(customWidgetKey('never-registered'), 'legacy');
    });
    await flushRegistryUpdate();

    expect(result.current).toBe(afterFirst);
  });
});
