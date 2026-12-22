import { useState } from 'react';

import { translatePivotTableDataOptions } from '@/domains/visualizations/core/chart-data-options/translate-data-options.js';
import type {
  PivotTableDataOptions,
  PivotTableDataOptionsInternal,
} from '@/domains/visualizations/core/chart-data-options/types.js';
import { safeCombine } from '@/domains/visualizations/core/chart-data-options/utils.js';

import type { PivotSortCriteria } from '../sorting-utils.js';

type UsePivotTableDataOptionsInternalResult = {
  dataOptionsInternal: PivotTableDataOptionsInternal;
  updateSort: (sortCriteria: PivotSortCriteria) => void;
};

type UsePivotTableDataOptionsInternalProps = {
  dataOptions: PivotTableDataOptions;
};

/**
 * A hook that returns the JAQL request object from pivot table props.
 *
 * @param props - The pivot table's public data options, translated again whenever they change.
 * @returns The internal data options, and `updateSort` to apply row sort changes made in the pivot
 *   UI to them (the changes are lost when the public data options change).
 */
export const usePivotTableDataOptionsInternal = (
  props: UsePivotTableDataOptionsInternalProps,
): UsePivotTableDataOptionsInternalResult => {
  const { dataOptions } = props;
  const [dataOptionsInternal, setDataOptionsInternal] = useState<PivotTableDataOptionsInternal>(
    () => translatePivotTableDataOptions(dataOptions),
  );

  // New public data options are translated again, adjusting state while rendering, which drops a
  // sort made in the pivot UI.
  const [translatedDataOptions, setTranslatedDataOptions] = useState(dataOptions);
  if (translatedDataOptions !== dataOptions) {
    setTranslatedDataOptions(dataOptions);
    setDataOptionsInternal(translatePivotTableDataOptions(dataOptions));
  }

  return {
    dataOptionsInternal,
    updateSort(sortCriteria: PivotSortCriteria) {
      setDataOptionsInternal({
        ...dataOptionsInternal,
        rows: dataOptionsInternal.rows?.map((row, index) => {
          const rowSortCriteria = sortCriteria.rows.find(({ rowIndex }) => rowIndex === index);

          if (!rowSortCriteria) {
            return row;
          }

          // remove existing row sorting if it was explicitly removed
          if (rowSortCriteria.sort === null) {
            return safeCombine(row, { sortType: undefined });
          }

          return safeCombine(row, { sortType: rowSortCriteria.sort });
        }),
      });
    },
  };
};
