/** @vitest-environment jsdom */
import type { ReactNode } from 'react';

import { EMPTY_PIVOT_QUERY_RESULT_DATA } from '@sisense/sdk-data';
import { cleanup, render, screen } from '@testing-library/react';

import { setupI18nMock } from '@/__test-helpers__';
import type { WidgetNarrativeConfig } from '@/domains/narrative/core/widget-narrative-config';
import { executePivotQueryMock } from '@/domains/query-execution/core/__mocks__/execute-query';
import {
  usePivotBuilderMock,
  usePivotClientMock,
} from '@/domains/visualizations/components/pivot-table/__mocks__/pivot-hooks';
import { createMockPivotQueryClient } from '@/domains/visualizations/components/pivot-table/__mocks__/pivot-query-client-mock';
import { usePivotBuilder } from '@/domains/visualizations/components/pivot-table/hooks/use-pivot-builder';
import { usePivotClient } from '@/domains/visualizations/components/pivot-table/hooks/use-pivot-client';
import { pivotDefinition } from '@/domains/widgets/built-in-widgets/pivot/definition';
import {
  eraseWidgetDefinition,
  type InternalWidgetDefinitions,
  WidgetDefinitionRegistryProvider,
} from '@/domains/widgets/widget-definitions';
import { type ClientApplication } from '@/infra/app/types';
import { useSisenseContextMock } from '@/infra/contexts/sisense-context/__mocks__/sisense-context';
import type { SisenseContextPayload } from '@/infra/contexts/sisense-context/sisense-context';

import { mockPivotTableWidgetProps } from '../../__mocks__/mocks';
import { PivotTableWidget } from './pivot-table-widget';
import type { PivotTableWidgetProps } from './types';

setupI18nMock();

vi.mock('@/domains/query-execution/core/execute-query');
vi.mock('@/infra/contexts/sisense-context/sisense-context');
vi.mock('@/domains/visualizations/components/pivot-table/hooks/use-pivot-client');
vi.mock('@/domains/visualizations/components/pivot-table/hooks/use-pivot-builder');
vi.mock('./use-with-pivot-table-widget-drilldown.js', () => ({
  useWithPivotTableWidgetDrilldown: (params: { propsToExtend: PivotTableWidgetProps }) => ({
    propsWithDrilldown: params.propsToExtend,
  }),
}));
vi.mock('@/domains/narrative/components/widget-narrative', () => ({
  WidgetNarrative: () => <div data-testid="widget-narrative-mock" />,
}));
vi.mock('@/domains/narrative/components/narrative-trigger-button', () => ({
  NarrativeTriggerButton: () => <button data-testid="widget-narrative-trigger-button" />,
}));

const internalDefinitions: InternalWidgetDefinitions = new Map([
  ['pivot', eraseWidgetDefinition(pivotDefinition)],
]);

const RegistryWrapper = ({ children }: { children: ReactNode }) => (
  <WidgetDefinitionRegistryProvider internalDefinitions={internalDefinitions}>
    {children}
  </WidgetDefinitionRegistryProvider>
);

function mockContext({
  isEnabled = true,
  hasUserAccess = true,
}: {
  /** `api/v2/settings/ai` narration.enabled. */
  isEnabled?: boolean;
  /** `api/globals` props.aiNarrativeAccess. */
  hasUserAccess?: boolean;
} = {}) {
  const contextMock: SisenseContextPayload = {
    app: {
      pivotQueryClient: createMockPivotQueryClient(),
      settings: {
        trackingConfig: { enabled: false },
        narrativeConfig: { enabled: true },
        narrative: { isEnabled, hasUserAccess, canGenerateNarrativeViaAI: true },
      },
    } as unknown as ClientApplication,
    isInitialized: true,
    tracking: { enabled: false, packageName: '' },
    errorBoundary: { showErrorBox: true },
  };
  useSisenseContextMock.mockReturnValue(contextMock);
}

function renderPivot(narrative: WidgetNarrativeConfig) {
  const props: PivotTableWidgetProps = {
    ...mockPivotTableWidgetProps,
    config: { narrative: { enabled: true, displayLocation: 'above', ...narrative } },
  };
  return render(<PivotTableWidget {...props} />, { wrapper: RegistryWrapper });
}

describe('PivotTableWidget narrative gate', () => {
  beforeEach(() => {
    executePivotQueryMock.mockResolvedValue(EMPTY_PIVOT_QUERY_RESULT_DATA);
    vi.mocked(usePivotClient).mockImplementation(usePivotClientMock);
    vi.mocked(usePivotBuilder).mockImplementation(usePivotBuilderMock);
  });

  it('renders the auto-shown narrative and the toggle when every gate is open', async () => {
    mockContext();
    renderPivot({ autoShow: true });
    expect(await screen.findByTestId('widget-narrative-mock')).toBeTruthy();
    cleanup();

    mockContext();
    renderPivot({ autoShow: false });
    expect(await screen.findByTestId('widget-narrative-trigger-button')).toBeTruthy();
  });

  it.each([
    ['the user is denied the Narrative feature', { hasUserAccess: false }],
    ['narration is off in the server AI settings', { isEnabled: false }],
  ])('renders no narrative and no toggle when %s', async (_, gate) => {
    mockContext(gate);
    renderPivot({ autoShow: true });
    await screen.findByRole('region', { name: 'Pivot table' });
    expect(screen.queryByTestId('widget-narrative-mock')).toBeNull();
    cleanup();

    mockContext(gate);
    renderPivot({ autoShow: false });
    await screen.findByRole('region', { name: 'Pivot table' });
    expect(screen.queryByTestId('widget-narrative-trigger-button')).toBeNull();
  });

  it('reserves no narrative top slot when the user is denied the Narrative feature', async () => {
    mockContext();
    const narrativeOff = renderPivot({ enabled: false, autoShow: true });
    await screen.findByTestId('mock-pivot-element');
    const expected = narrativeOff.container.innerHTML;
    cleanup();

    mockContext({ hasUserAccess: false });
    const denied = renderPivot({ autoShow: true });
    await screen.findByTestId('mock-pivot-element');
    expect(denied.container.innerHTML).toBe(expected);
  });
});
