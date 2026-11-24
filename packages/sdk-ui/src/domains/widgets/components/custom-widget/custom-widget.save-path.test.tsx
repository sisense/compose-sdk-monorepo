/** @vitest-environment jsdom */
// End to end over the custom family: a body registered after the first render renders, and the
// update it emits reaches the dashboard's persistence as a `visualizationState/changed` save.
import { useEffect } from 'react';

import { render, screen, waitFor } from '@testing-library/react';

import { MockedSisenseContextProvider, setup } from '@/__test-helpers__';
import { useComposedDashboard } from '@/domains/dashboarding/use-composed-dashboard';
import { isCustomWidgetProps } from '@/domains/widgets/components/widget-by-id/utils';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { useCustomWidgets } from '@/infra/contexts/custom-widgets-provider/use-custom-widgets';
import { ModalProvider } from '@/infra/contexts/modal-provider/modal-provider';
import type { VisualizationStateUpdate } from '@/infra/plugins/widget-plugins/types';

import { CustomWidget } from './custom-widget';

const CUSTOM_WIDGET_TYPE = 'my-plugin';

const widgetProps: WidgetProps = {
  id: 'custom-1',
  widgetType: 'custom',
  customWidgetType: CUSTOM_WIDGET_TYPE,
  dataOptions: {},
  title: 'Custom',
};

/** Props the plugin body reads: the plugin-facing change handler the host adapts. */
type PluginBodyProps = { onChange?: (update: VisualizationStateUpdate) => void };

/** A plugin body that emits a state update when its button is pressed. */
const PluginBody = ({ onChange }: PluginBodyProps) => (
  <button onClick={() => onChange?.({ customOptions: { lastPage: 3 } })}>emit</button>
);

const makePersistence = () => ({
  addWidget: vi.fn(),
  updateWidget: vi.fn().mockResolvedValue(undefined),
});

/**
 * Renders the composed custom widget and registers its body in an effect, as the documented
 * `useCustomWidgets` guide and the wrappers' adapter do.
 *
 * @param props - The dashboard persistence to compose with, and whether to register the body.
 * @returns The rendered custom widget.
 */
const Harness = ({
  persistence,
  register = true,
}: {
  persistence: ReturnType<typeof makePersistence>;
  register?: boolean;
}) => {
  const { registerCustomWidget } = useCustomWidgets();
  useEffect(() => {
    if (register) registerCustomWidget<PluginBodyProps>(CUSTOM_WIDGET_TYPE, PluginBody);
  }, [registerCustomWidget, register]);

  const { dashboard } = useComposedDashboard({ widgets: [widgetProps] }, { persistence });
  const composed = dashboard.widgets[0];
  if (!composed || !isCustomWidgetProps(composed)) return null;
  return <CustomWidget {...composed} />;
};

describe('CustomWidget save path', () => {
  it('shows the register prompt while no body is registered', () => {
    render(
      <MockedSisenseContextProvider>
        <ModalProvider>
          <Harness persistence={makePersistence()} register={false} />
        </ModalProvider>
      </MockedSisenseContextProvider>,
    );

    expect(screen.getByRole('generic', { name: 'error-box' })).toBeInTheDocument();
  });

  it('renders the body of a widget registered after the first render', async () => {
    render(
      <MockedSisenseContextProvider>
        <ModalProvider>
          <Harness persistence={makePersistence()} />
        </ModalProvider>
      </MockedSisenseContextProvider>,
    );

    expect(await screen.findByRole('button', { name: 'emit' })).toBeInTheDocument();
    expect(screen.queryByRole('generic', { name: 'error-box' })).not.toBeInTheDocument();
  });

  it("persists a body's state update as a visualizationState/changed save", async () => {
    const persistence = makePersistence();
    const { user } = setup(
      <MockedSisenseContextProvider>
        <ModalProvider>
          <Harness persistence={persistence} />
        </ModalProvider>
      </MockedSisenseContextProvider>,
    );

    await user.click(await screen.findByRole('button', { name: 'emit' }));

    await waitFor(() =>
      expect(persistence.updateWidget).toHaveBeenCalledWith('custom-1', {
        customOptions: { lastPage: 3 },
      }),
    );
  });
});
