/** @vitest-environment jsdom */
// Characterization of the props `CustomWidget` passes to its body (the plugin's visualization).
// Written against the host before the body-prop mapping was extracted, so it pins today's
// behaviour.
import { render } from '@testing-library/react';
import type { Mock } from 'vitest';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { WidgetDefinitionRegistry } from '@/domains/widgets/widget-definitions';
import {
  PLUGIN_ABILITY_DEFAULTS,
  withAbilityOverrides,
} from '@/domains/widgets/widget-identity/ability-defaults';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { withWidgetRegistry } from '@/infra/plugins/__test-helpers__/widget-abilities-registry';

import { CustomWidget } from './custom-widget';
import type { CustomWidgetProps } from './types';

vi.mock('@/infra/contexts/sisense-context/sisense-context');

const bodyMock = vi.fn((_props: Record<string, unknown>) => null);

const lastBodyProps = (): Record<string, unknown> => {
  const calls = bodyMock.mock.calls;
  return calls[calls.length - 1]?.[0];
};

describe('CustomWidget body props (characterization)', () => {
  let registry: WidgetDefinitionRegistry;

  beforeEach(() => {
    bodyMock.mockClear();
    (useSisenseContext as unknown as Mock).mockReturnValue({
      isInitialized: true,
      app: { defaultDataSource: DM.DataSource },
      errorBoundary: { showErrorBox: true },
    });
    registry = new WidgetDefinitionRegistry(new Map());
    registry.register(
      {
        key: 'custom:my-widget',
        displayName: 'My widget',
        abilities: withAbilityOverrides(PLUGIN_ABILITY_DEFAULTS, {
          layout: { defaultSize: { width: 300, height: 200 } },
        }),
        visualization: { Component: bodyMock },
      },
      'plugin',
    );
  });

  const baseProps: CustomWidgetProps = {
    customWidgetType: 'my-widget',
    dataOptions: { category: [{ column: DM.Commerce.Gender }] },
    title: 'Custom',
    id: 'widget-1',
    filters: [],
    highlights: [],
    styleOptions: { header: { hidden: false } },
  };

  it('passes the widget props, the resolved data source and the measured size', () => {
    const onDataPointClick = vi.fn();
    render(<CustomWidget {...baseProps} onDataPointClick={onDataPointClick} />, {
      wrapper: withWidgetRegistry(registry),
    });

    expect(lastBodyProps()).toEqual({
      ...baseProps,
      onDataPointClick,
      // The app's default data source, since the widget sets none.
      dataSource: DM.DataSource,
      // The size the inner container measured; jsdom measures nothing, so the declared default.
      styleOptions: { header: { hidden: false }, width: 300, height: 200 },
    });
  });

  it('passes the widget data source when the widget has one', () => {
    render(<CustomWidget {...baseProps} dataSource="Other" />, {
      wrapper: withWidgetRegistry(registry),
    });

    expect(lastBodyProps().dataSource).toBe('Other');
  });

  it('passes the description only when it is set', () => {
    render(<CustomWidget {...baseProps} description="About" />, {
      wrapper: withWidgetRegistry(registry),
    });
    expect(lastBodyProps().description).toBe('About');

    render(<CustomWidget {...baseProps} description="" />, {
      wrapper: withWidgetRegistry(registry),
    });
    expect(lastBodyProps()).not.toHaveProperty('description');
  });

  it('adapts onChange to visualization state updates, and leaves it out without a listener', () => {
    const onChange = vi.fn();
    render(<CustomWidget {...baseProps} onChange={onChange} />, {
      wrapper: withWidgetRegistry(registry),
    });

    const bodyOnChange = lastBodyProps().onChange as (update: unknown) => void;
    expect(bodyOnChange).not.toBe(onChange);
    bodyOnChange({ styleOptions: { color: 'red' } });
    expect(onChange).toHaveBeenCalledWith({
      type: 'visualizationState/changed',
      payload: { styleOptions: { color: 'red' } },
    });

    render(<CustomWidget {...baseProps} />, { wrapper: withWidgetRegistry(registry) });
    expect(lastBodyProps()).not.toHaveProperty('onChange');
  });

  it('gives the size precedence over the widget width and height', () => {
    render(<CustomWidget {...baseProps} styleOptions={{ width: 800, height: 600 }} />, {
      wrapper: withWidgetRegistry(registry),
    });

    expect(lastBodyProps().styleOptions).toEqual({ width: 300, height: 200 });
  });
});
