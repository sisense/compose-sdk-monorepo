/** @vitest-environment jsdom */
import { useComposedDashboard, useCustomWidgets, type WidgetProps } from '@sisense/sdk-ui-preact';
import {
  ComponentAdapter,
  createElement,
  CustomSisenseContextProvider,
  type CustomSisenseContextProviderProps,
  DataObserver,
} from '@sisense/sdk-ui-preact/internal';
import { of } from 'rxjs';

import { ComponentTranslator } from '../services/component-translator.service';
import { CustomWidgetsService } from '../services/custom-widgets.service';
import type { DynamicRenderer } from '../services/dynamic-renderer.service';
import type { PreactComponent } from '../services/preact-backed-component';
import type { SisenseContextService } from '../services/sisense-context.service';
import {
  createCustomWidgetsContextConnector,
  createPluginContextConnector,
} from './context-connectors';

const LATE_TYPE = 'late-widget';
const BODY_TEXT = 'late widget body';

const lateWidgetProps: WidgetProps = {
  id: 'late-1',
  widgetType: 'custom',
  customWidgetType: LATE_TYPE,
  dataOptions: {},
  title: 'Late',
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

/** The body the stub translator gives every registered Angular component. */
const LateWidgetBody: PreactComponent<unknown> = () => BODY_TEXT;

/** Props of {@link TextProbe}. */
interface TextProbeProps {
  text: string;
  children?: unknown;
}

/**
 * Renders its text, then its children. The cast is needed: Preact renders an array of children,
 * but its function component type declares a single node.
 */
const TextProbe = ({ text, children }: TextProbeProps) => [text, children] as never;

/**
 * Reads the late widget as a dashboard does, and renders what it found: its abilities (rename is
 * enabled only for a widget type with known abilities) and its body, the component the registry
 * holds for its type. Re-renders only through the registry view `useComposedDashboard` reads.
 */
const LateWidgetProbe = () => {
  const { dashboard } = useComposedDashboard({
    widgets: [lateWidgetProps],
    config: editModeConfig,
  });
  const Body = useCustomWidgets().getCustomWidget(LATE_TYPE);
  const renameEnabled = dashboard.widgets[0]?.config?.header?.title?.editing?.enabled === true;
  return createElement(
    TextProbe,
    { text: `rename:${String(renameEnabled)}` },
    // The registry holds the body under its React type; the Preact runtime renders it as is.
    Body ? createElement(Body as never, {}) : null,
  );
};

/** A Sisense context connector without an app, as the wrappers give before the app is ready. */
const createSisenseContextConnectorStub = () => ({
  propsObserver: new DataObserver<CustomSisenseContextProviderProps>({
    context: {
      isInitialized: true,
      tracking: { enabled: false, packageName: 'sdk-ui-angular' },
      errorBoundary: { showErrorBox: true },
    },
  }),
  providerComponent: CustomSisenseContextProvider,
});

/** The Angular component class registered after mount; the stub translator ignores it. */
class LateAngularWidget {
  dataOptions = {};
}

describe('a custom widget registered after mount', () => {
  it('reaches the registry: the dashboard gets its abilities and the registry its body', async () => {
    // The renderer is never reached: the translation is stubbed below.
    const translator = new ComponentTranslator({} as DynamicRenderer);
    vi.spyOn(translator, 'toPreactComponent').mockReturnValue(LateWidgetBody);
    const customWidgetsService = new CustomWidgetsService(translator);
    const sisenseContextServiceStub = {
      getConfig: vi.fn().mockReturnValue({ plugins: [] }),
      getApp$: vi.fn().mockReturnValue(of({})),
    } satisfies Partial<Record<keyof SisenseContextService, unknown>>;
    // A class with private members: a stub of the two methods the connector calls needs a cast.
    const sisenseContextService = sisenseContextServiceStub as unknown as SisenseContextService;

    // The wrappers' connector order: the plugin connector mounts the registry.
    const adapter = new ComponentAdapter(LateWidgetProbe, [
      createPluginContextConnector(sisenseContextService),
      createCustomWidgetsContextConnector(customWidgetsService),
      createSisenseContextConnectorStub(),
    ]);
    const root = document.createElement('div');
    adapter.render(root, undefined);

    await vi.waitFor(() => expect(root.textContent).toBe('rename:false'));

    customWidgetsService.registerCustomWidget(LATE_TYPE, LateAngularWidget);

    await vi.waitFor(() => expect(root.textContent).toBe(`rename:true${BODY_TEXT}`));
    adapter.destroy();
  });
});
