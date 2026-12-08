import { useEffect, useState } from 'react';

import type { DataService } from '@sisense/sdk-pivot-query-client';
import type { PivotBuilder, PivotClient } from '@sisense/sdk-pivot-ui';

type UsePivotDataServiceOptions = {
  pivotClient: PivotClient;
  pivotBuilder: PivotBuilder;
  shouldBeRecreated: boolean;
};

/**
 * Hook that recreates a new data service when new jaql request is needed to sent
 * and updates the pivot builder with the new data service.
 *
 * @param options - The pivot client that creates data services, the pivot builder to hand a new
 *   one to, and whether to replace the current data service on this render.
 * @returns The current data service. A replaced one is destroyed, as is the last on unmount.
 */
export function usePivotDataService(options: UsePivotDataServiceOptions): DataService {
  const { pivotClient, pivotBuilder, shouldBeRecreated } = options;
  const [dataService, setDataService] = useState<DataService>(() =>
    pivotClient.prepareDataService(),
  );

  useEffect(() => {
    if (shouldBeRecreated) {
      const newDataService = pivotClient.prepareDataService();
      setDataService(newDataService);
      pivotBuilder.updateDataService(newDataService);
    }
  }, [pivotClient, pivotBuilder, shouldBeRecreated]);

  useEffect(() => {
    // Cleanup
    return () => {
      dataService.destroy();
    };
  }, [dataService]);

  return dataService;
}
