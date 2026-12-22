/** @vitest-environment jsdom */
import { filterFactory } from '@sisense/sdk-data';
import { render, waitFor } from '@testing-library/react';

import { MockedSisenseContextProvider, setupI18nMock } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { ScattermapChart } from '@/domains/visualizations/components/scattermap-chart';

setupI18nMock();

const { scattermapMock } = vi.hoisted(() => ({ scattermapMock: vi.fn() }));

// The renderer under test is reached only through the props `RegularChart` hands it.
vi.mock('../scattermap/scattermap', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../scattermap/scattermap')>()),
  Scattermap: (props: unknown) => {
    scattermapMock(props);
    return null;
  },
}));

const dataSet = {
  columns: [
    { name: 'Country', type: 'string' },
    { name: 'Quantity', type: 'number' },
  ],
  rows: [[{ data: 'Canada' }, { data: 1 }]],
};

describe('RegularChart scattermap', () => {
  it('passes the chart filters to the Scattermap renderer for its details query', async () => {
    const filters = [filterFactory.members(DM.Country.Country, ['Canada'])];

    render(
      <MockedSisenseContextProvider tracking={{ enabled: false }}>
        <ScattermapChart
          dataSet={dataSet}
          dataOptions={{ geo: [DM.Country.Country] }}
          filters={filters}
        />
      </MockedSisenseContextProvider>,
    );

    await waitFor(() => expect(scattermapMock).toHaveBeenCalled());
    expect(scattermapMock.mock.calls.at(-1)?.[0]).toMatchObject({ filters });
  });
});
