import { useState } from 'react';

import type { DataSource } from '@sisense/sdk-data';

/**
 * Holds the data source selected in a data browser.
 *
 * @param initialDataSource - The data source selected initially; later changes to it are ignored.
 * @returns The selected data source and a function to select another one.
 */
export const useDataSourceSelection = (
  initialDataSource: DataSource,
): { selectedDataSource: DataSource; selectDataSource: (dataSource: DataSource) => void } => {
  const [selectedDataSource, selectDataSource] = useState(initialDataSource);
  return { selectedDataSource, selectDataSource };
};
