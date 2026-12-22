import type { DataService, PluginConfig } from '@sisense/sdk-pivot-query-client';
import { renderHook } from '@testing-library/react';

import type { PivotScripts } from '../pivot-scripts';
import { useApplyPivotScripts } from './use-apply-pivot-scripts';

const createDataService = () => {
  const setPluginHandlers = vi.fn();
  const setGlobalStyles = vi.fn();
  return {
    dataService: { setPluginHandlers, setGlobalStyles } as unknown as DataService,
    setPluginHandlers,
    setGlobalStyles,
  };
};

const transform: PluginConfig = { target: { type: ['value'] }, handler: () => {} };

describe('useApplyPivotScripts', () => {
  it('gives the transforms and the global styles to the data service', () => {
    const { dataService, setPluginHandlers, setGlobalStyles } = createDataService();
    const globalStyles = { color: 'red' };

    renderHook(() =>
      useApplyPivotScripts({ dataService, scripts: { transforms: [transform], globalStyles } }),
    );

    expect(setPluginHandlers).toHaveBeenCalledWith([transform]);
    expect(setGlobalStyles).toHaveBeenCalledWith(globalStyles);
  });

  it('gives them to a new data service', () => {
    const first = createDataService();
    const second = createDataService();
    const scripts = { transforms: [transform] };
    const { rerender } = renderHook(
      ({ dataService }) => useApplyPivotScripts({ dataService, scripts }),
      { initialProps: { dataService: first.dataService } },
    );

    rerender({ dataService: second.dataService });

    expect(second.setPluginHandlers).toHaveBeenCalledWith([transform]);
  });

  it('removes them when the scripts are gone', () => {
    const { dataService, setPluginHandlers, setGlobalStyles } = createDataService();
    const initialProps: { scripts?: PivotScripts } = {
      scripts: { transforms: [transform], globalStyles: { color: 'red' } },
    };
    const { rerender } = renderHook(
      ({ scripts }) => useApplyPivotScripts({ dataService, scripts }),
      { initialProps },
    );

    rerender({ scripts: undefined });

    expect(setPluginHandlers).toHaveBeenLastCalledWith([]);
    expect(setGlobalStyles).toHaveBeenLastCalledWith(undefined);
  });
});
