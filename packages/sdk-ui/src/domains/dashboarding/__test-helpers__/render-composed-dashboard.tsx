import type { ReactNode } from 'react';

import { act, renderHook } from '@testing-library/react';

import { DashboardModule } from '@/domains/dashboarding/dashboard-module';
import type { DashboardProps } from '@/domains/dashboarding/types';
import {
  type ComposableDashboardProps,
  useComposedDashboardInternal,
  type UseComposedDashboardOptions,
} from '@/domains/dashboarding/use-composed-dashboard';
import type { WidgetChangeEvent } from '@/domains/widgets/change-events';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { WidgetHeaderMenuTargets } from '@/domains/widgets/shared/widget-header/widget-header-menu-targets';
import { WidgetDefinitionRegistryProvider } from '@/domains/widgets/widget-definitions';
import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';
import type { ErasedWidgetDefinition } from '@/domains/widgets/widget-definitions/types';
import type { AppSettings } from '@/infra/app/settings/settings';
import type { ClientApplication } from '@/infra/app/types';
import { MenuProvider } from '@/infra/contexts/menu-provider/menu-provider';
import { ModalProvider } from '@/infra/contexts/modal-provider/modal-provider.js';
import { SisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { type Module, ModuleProvider } from '@/infra/modules';

/**
 * Options of {@link renderComposedDashboard}: the hook options plus extra modules and plugin widget
 * definitions to register.
 */
export type RenderComposedDashboardOptions = UseComposedDashboardOptions & {
  /** Modules registered next to `DashboardModule`, e.g. a customization contributor. */
  modules?: Module[];
  /** Plugin widget definitions registered next to the built-in ones. */
  definitions?: readonly ErasedWidgetDefinition[];
  /** Settings of a Sisense application the hook runs in; without them there is no application. */
  appSettings?: Partial<AppSettings>;
};

type HookProps<D> = { dashboard: D; hookOptions: UseComposedDashboardOptions };

/**
 * Providers the composition hook needs outside a `Dashboard`: the dashboard module registry, the
 * widget definition registry, the combined widget menu, and a modal root for jump-to-dashboard.
 *
 * @param modules - Modules registered next to `DashboardModule`.
 * @param definitions - Plugin widget definitions registered next to the built-in ones.
 * @returns The wrapper component.
 */
export function createComposedDashboardWrapper(
  modules: Module[] = [],
  definitions?: readonly ErasedWidgetDefinition[],
  appSettings?: Partial<AppSettings>,
) {
  return function ComposedDashboardWrapper({ children }: { children: ReactNode }) {
    const dashboard = (
      <ModuleProvider modules={[DashboardModule, ...modules]}>
        <WidgetDefinitionRegistryProvider
          internalDefinitions={BUILT_IN_WIDGET_DEFINITIONS}
          definitions={definitions}
        >
          <MenuProvider>
            <ModalProvider>{children}</ModalProvider>
          </MenuProvider>
        </WidgetDefinitionRegistryProvider>
      </ModuleProvider>
    );
    if (!appSettings) return dashboard;
    const app = { settings: appSettings };
    return (
      <SisenseContext.Provider
        value={{
          isInitialized: true,
          app: app as ClientApplication,
          tracking: { enabled: false, packageName: 'sdk-ui' },
          errorBoundary: { showErrorBox: true },
        }}
      >
        {dashboard}
      </SisenseContext.Provider>
    );
  };
}

/**
 * Renders `useComposedDashboardInternal` with the providers it needs.
 *
 * @param props - Initial dashboard props.
 * @param options - Hook options, extra modules and plugin widget definitions.
 * @returns The `renderHook` result, a `rerender` that keeps the omitted argument as it was, and
 * `emitWidgetChange`, which calls the composed widget's `onChange` inside `act`.
 */
export function renderComposedDashboard<D extends ComposableDashboardProps | DashboardProps>(
  props: D,
  options: RenderComposedDashboardOptions = {},
) {
  const { modules, definitions, appSettings, ...initialHookOptions } = options;
  let current: HookProps<D> = { dashboard: props, hookOptions: initialHookOptions };

  const rendered = renderHook(
    ({ dashboard, hookOptions }: HookProps<D>) =>
      useComposedDashboardInternal(dashboard, hookOptions),
    {
      wrapper: createComposedDashboardWrapper(modules, definitions, appSettings),
      initialProps: current,
    },
  );

  const rerender = (
    dashboard: D = current.dashboard,
    hookOptions: UseComposedDashboardOptions = current.hookOptions,
  ) => {
    current = { dashboard, hookOptions };
    rendered.rerender(current);
  };

  const emitWidgetChange = (widgetId: string, event: WidgetChangeEvent) => {
    const widget = rendered.result.current.dashboard.widgets.find(({ id }) => id === widgetId);
    if (!widget) throw new Error(`emitWidgetChange: no composed widget "${widgetId}"`);
    // Each widget variant narrows `onChange` to its own events; the caller picks a matching one.
    const { onChange } = widget as { onChange?: (event: WidgetChangeEvent) => void };
    if (!onChange) throw new Error(`emitWidgetChange: widget "${widgetId}" has no onChange`);
    act(() => onChange(event));
  };

  return { result: rendered.result, unmount: rendered.unmount, rerender, emitWidgetChange };
}

/**
 * Returns the click handler of a composed widget's "Duplicate widget" header menu item.
 *
 * @param widget - A composed widget.
 * @returns The handler, or `undefined` when the widget offers no duplicate item.
 */
export function findDuplicateWidgetAction(widget: WidgetProps): (() => void) | undefined {
  const item = widget.config?.header?.menu?.items?.find(
    ({ id }) => id === WidgetHeaderMenuTargets.DuplicateWidget,
  );
  return item?.type === 'action' ? item.onClick : undefined;
}
