import type React from 'react';
import { useEffect } from 'react';

import { act, render, screen } from '@testing-library/react';
import type { Mock } from 'vitest';

import { setup } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import {
  useWidgetDefinitionRegistryRoot,
  WidgetDefinitionRegistry,
  WidgetDefinitionRegistryProvider,
} from '@/domains/widgets/widget-definitions';
import {
  PLUGIN_ABILITY_DEFAULTS,
  withAbilityOverrides,
} from '@/domains/widgets/widget-identity/ability-defaults';
import type { WidgetAbilities } from '@/domains/widgets/widget-identity/types';
import { MenuProvider } from '@/infra/contexts/menu-provider/menu-provider';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { withWidgetRegistry } from '@/infra/plugins/__test-helpers__/widget-abilities-registry';
import { toLegacyWidgetDefinition } from '@/infra/plugins/widget-plugins/to-legacy-widget-definition';
import type { GenericDataOptions } from '@/types';

import { CustomWidget } from './custom-widget';

vi.mock('@/infra/contexts/sisense-context/sisense-context');

/** A registry mount with no built-in definitions: the test registers everything it needs. */
const EMPTY_INTERNAL_DEFINITIONS = new Map<never, never>();

describe('CustomWidget', () => {
  const mockUseSisenseContext = useSisenseContext as unknown as Mock;

  let registry: WidgetDefinitionRegistry;

  /**
   * Registers a custom widget body, as a plugin or a legacy registration does.
   *
   * @param customWidgetType - The custom widget type.
   * @param Component - The body component.
   * @param abilities - Abilities to override on the plugin defaults.
   */
  const registerCustomWidget = (
    customWidgetType: string,
    Component: (props: never) => React.JSX.Element | null,
    abilities?: Partial<WidgetAbilities>,
  ) => {
    const definition = toLegacyWidgetDefinition(
      customWidgetType,
      Component as Parameters<typeof toLegacyWidgetDefinition>[1],
    );
    registry.register(
      abilities
        ? { ...definition, abilities: withAbilityOverrides(PLUGIN_ABILITY_DEFAULTS, abilities) }
        : definition,
      'legacy',
    );
  };

  /**
   * Renders a tree inside a real widget definition registry.
   *
   * @param ui - The tree to render.
   * @returns The render result.
   */
  const renderWithRegistry = (ui: React.ReactElement) =>
    render(ui, { wrapper: withWidgetRegistry(registry) });

  beforeEach(() => {
    vi.clearAllMocks();

    mockUseSisenseContext.mockReturnValue({
      isInitialized: true,
      app: {
        defaultDataSource: DM.DataSource,
      },
      errorBoundary: {
        showErrorBox: true,
      },
    });

    registry = new WidgetDefinitionRegistry(new Map());
  });

  it('renders an error if custom widget is not found', () => {
    const { getByRole } = renderWithRegistry(
      <CustomWidget customWidgetType="unknown-custom-widget" dataOptions={{}} title={''} />,
    );

    // So let's look for that text in the DOM:
    expect(getByRole('generic', { name: 'error-box' })).toBeInTheDocument();
  });

  it('sizes the widget from the abilities its plugin declares', () => {
    const customWidgetComponentMock = vi.fn((_props: never) => <div>Custom Widget Content</div>);
    registerCustomWidget('sized-widget', customWidgetComponentMock, {
      layout: { autoHeight: false, defaultSize: { width: 300, height: 200 } },
    });

    renderWithRegistry(<CustomWidget customWidgetType="sized-widget" dataOptions={{}} />);

    expect(customWidgetComponentMock.mock.calls[0]?.[0]).toMatchObject({
      styleOptions: { width: 300, height: 200 },
    });
  });

  // Deliberate difference: the tabber takes Fusion's 512x32 button bar, not the line chart size.
  // No metadata is registered here: the size comes from the tabber manifest, which the lookup reads
  // before the registry.
  it('sizes the tabber as its manifest declares', () => {
    const customWidgetComponentMock = vi.fn((_props: never) => <div>Tabber</div>);
    registerCustomWidget('tabber-buttons', customWidgetComponentMock);

    renderWithRegistry(<CustomWidget customWidgetType="tabber-buttons" dataOptions={{}} />);

    expect(customWidgetComponentMock.mock.calls[0]?.[0]).toMatchObject({
      styleOptions: { width: 512, height: 32 },
    });
  });

  // A plugin may replace a legacy registration with the same component (registry precedence), and
  // MR1b's plugin-tier reconcile re-creates definition objects: the wrapper is keyed on the body
  // component, so a new definition holding the same body keeps the body mounted and its state.
  it('keeps the body mounted when the same component is registered again', async () => {
    let mounts = 0;
    const Body = () => {
      useEffect(() => {
        mounts += 1;
      }, []);
      return <div>Body</div>;
    };
    const definitionOfBody = (source: 'legacy' | 'plugin') => () =>
      registry.register(
        toLegacyWidgetDefinition(
          'my-custom-widget',
          Body as Parameters<typeof toLegacyWidgetDefinition>[1],
        ),
        source,
      );
    const roots: WidgetDefinitionRegistry[] = [];
    const RootProbe = () => {
      roots.push(useWidgetDefinitionRegistryRoot());
      return null;
    };
    render(
      <WidgetDefinitionRegistryProvider internalDefinitions={EMPTY_INTERNAL_DEFINITIONS}>
        <RootProbe />
        <CustomWidget customWidgetType="my-custom-widget" dataOptions={{}} />
      </WidgetDefinitionRegistryProvider>,
    );
    const root = roots[0];
    if (!root) throw new Error('The root probe did not render');
    registry = root;

    act(definitionOfBody('legacy'));
    // The registry view update is deferred to a microtask after the change.
    await act(async () => {});
    expect(mounts).toBe(1);

    // The same component under the same key, in a definition object of its own.
    act(definitionOfBody('plugin'));
    await act(async () => {});

    expect(mounts).toBe(1);
  });

  it('renders custom widget when custom widget is found', () => {
    const customWidgetComponentMock = vi.fn(() => <div>Custom Widget Content</div>);
    // Register a custom widget that just returns some text
    registerCustomWidget('my-custom-widget', customWidgetComponentMock);

    const { getByText, queryByRole } = renderWithRegistry(
      <CustomWidget
        customWidgetType="my-custom-widget"
        dataOptions={{ someProp: [] }}
        title={'My awesome custom widget'}
        filters={[]}
        highlights={[]}
        styleOptions={{
          someStyle: 'value',
        }}
      />,
    );

    // The error boundary text should not appear
    expect(queryByRole('generic', { name: 'error-box' })).not.toBeInTheDocument();

    // And our custom widget component was called
    expect(customWidgetComponentMock).toHaveBeenCalled();
    expect(customWidgetComponentMock.mock.calls[0]).toMatchSnapshot();

    // Our custom widget text is now rendered
    expect(getByText('Custom Widget Content')).toBeInTheDocument();
  });

  it('emits a committed rename as a title/changed event through onChange', async () => {
    registerCustomWidget('my-custom-widget', () => <div>Custom Widget Content</div>);
    const onChange = vi.fn();

    const Wrapper = withWidgetRegistry(registry);
    const { user } = setup(
      <Wrapper>
        <MenuProvider>
          <CustomWidget
            customWidgetType="my-custom-widget"
            dataOptions={{}}
            title="Custom Title"
            config={{ header: { title: { editing: { enabled: true } } } }}
            onChange={onChange}
          />
        </MenuProvider>
      </Wrapper>,
    );

    await user.click(await screen.findByRole('button', { name: 'widget header menu' }));
    await user.click(await screen.findByText('Rename Widget'));
    const input = await screen.findByRole('textbox');
    await user.clear(input);
    await user.type(input, 'Renamed Custom{Enter}');

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({
      type: 'title/changed',
      payload: { title: 'Renamed Custom' },
    });
  });

  it('wraps a plugin state update into a visualizationState/changed event', () => {
    const customWidgetComponentMock = vi.fn((_props: never) => <div>Custom Widget Content</div>);
    registerCustomWidget('my-custom-widget', customWidgetComponentMock);
    const onChange = vi.fn();

    renderWithRegistry(
      <CustomWidget
        customWidgetType="my-custom-widget"
        dataOptions={{}}
        title="Custom Title"
        onChange={onChange}
      />,
    );

    const pluginProps = customWidgetComponentMock.mock.calls[0]?.[0] as {
      onChange?: (update: unknown) => void;
    };
    // The plugin gets an adapter that keeps its VisualizationStateUpdate API, not the widget callback.
    expect(pluginProps.onChange).toBeTypeOf('function');
    expect(pluginProps.onChange).not.toBe(onChange);

    pluginProps.onChange?.({ customOptions: { lastPage: 3 } });

    expect(onChange).toHaveBeenCalledWith({
      type: 'visualizationState/changed',
      payload: { customOptions: { lastPage: 3 } },
    });
  });

  describe('readiness', () => {
    /**
     * A plugin body that reports readiness in every state it renders — with data, with no data
     * and in its own error state — as a plugin declaring `signalsReady` is expected to.
     */
    const ReadinessBody = ({
      dataOptions,
      customOptions,
      onReady,
    }: {
      dataOptions: GenericDataOptions;
      customOptions?: { failed?: boolean };
      onReady?: () => void;
    }) => {
      const failed = customOptions?.failed === true;
      const hasData = Object.keys(dataOptions).length > 0;
      // The dependencies are what decides the rendered state, so the signal arrives once per
      // state and again on each transition, not on every render.
      useEffect(() => {
        onReady?.();
      }, [onReady, failed, hasData]);
      if (failed) return <div>Plugin error</div>;
      return <div>{hasData ? 'Plugin chart' : 'No data'}</div>;
    };

    type ReadinessProps = {
      dataOptions?: GenericDataOptions;
      customOptions?: { failed?: boolean };
    };

    const readinessWidget = (props: ReadinessProps, onReady: () => void) => (
      <CustomWidget
        customWidgetType="ready-widget"
        dataOptions={props.dataOptions ?? {}}
        customOptions={props.customOptions}
        onReady={onReady}
      />
    );

    const renderReadinessPlugin = (props: ReadinessProps, onReady: () => void) =>
      renderWithRegistry(readinessWidget(props, onReady));

    beforeEach(() => {
      registerCustomWidget('ready-widget', ReadinessBody, { signalsReady: true });
    });

    it('passes the host callback to a plugin that declares the readiness ability', () => {
      const onReady = vi.fn();

      const { getByText } = renderReadinessPlugin({ dataOptions: { value: [] } }, onReady);

      expect(getByText('Plugin chart')).toBeInTheDocument();
      // The plugin calls back once it has drawn; the transition case below covers later states.
      expect(onReady).toHaveBeenCalled();
    });

    it.each([
      ['its no-data state', {}, 'No data'],
      ['its error state', { customOptions: { failed: true } }, 'Plugin error'],
    ])('reaches the plugin in %s too', (_, props, text) => {
      const onReady = vi.fn();

      const { getByText } = renderReadinessPlugin(props, onReady);

      expect(getByText(text)).toBeInTheDocument();
      expect(onReady).toHaveBeenCalled();
    });

    it('reaches the plugin again when it moves from one state to another', () => {
      const onReady = vi.fn();
      const { rerender, getByText } = renderReadinessPlugin(
        { dataOptions: { value: [] } },
        onReady,
      );
      expect(getByText('Plugin chart')).toBeInTheDocument();
      // Only what follows the transition counts: a signal fired once on mount is not enough.
      onReady.mockClear();

      rerender(
        readinessWidget({ dataOptions: { value: [] }, customOptions: { failed: true } }, onReady),
      );

      expect(getByText('Plugin error')).toBeInTheDocument();
      expect(onReady).toHaveBeenCalled();
    });

    it('passes no onReady to a plugin that does not declare the ability', () => {
      const body = vi.fn((_props: never) => <div>Custom Widget Content</div>);
      registerCustomWidget('silent-widget', body);
      const onReady = vi.fn();

      renderWithRegistry(
        <CustomWidget customWidgetType="silent-widget" dataOptions={{}} onReady={onReady} />,
      );

      expect(body.mock.calls[0]?.[0]).not.toHaveProperty('onReady');
      expect(onReady).not.toHaveBeenCalled();
    });

    it('passes no onReady to a declaring plugin when the host waits for nothing', () => {
      const body = vi.fn((_props: never) => <div>Custom Widget Content</div>);
      registerCustomWidget('quiet-widget', body, { signalsReady: true });

      renderWithRegistry(<CustomWidget customWidgetType="quiet-widget" dataOptions={{}} />);

      expect(body.mock.calls[0]?.[0]).not.toHaveProperty('onReady');
    });
  });

  it('passes no onChange to the plugin when the widget has none', () => {
    const customWidgetComponentMock = vi.fn((_props: never) => <div>Custom Widget Content</div>);
    registerCustomWidget('my-custom-widget', customWidgetComponentMock);

    renderWithRegistry(
      <CustomWidget customWidgetType="my-custom-widget" dataOptions={{}} title="Custom" />,
    );

    const pluginProps = customWidgetComponentMock.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(pluginProps).not.toHaveProperty('onChange');
  });
});
