import { useEffect } from 'react';

import type { DataService } from '@sisense/sdk-pivot-query-client';

import type { PivotScripts } from '../pivot-scripts';

type UseApplyPivotScriptsProps = {
  dataService: DataService;
  scripts?: PivotScripts;
};

/**
 * A hook that applies the cell transforms and global styles of the host's scripts.
 *
 * The data service reads them when a load starts, so call this hook before the one that starts
 * loading, and load the data again when the scripts change.
 *
 * @param props - The pivot data service to apply the scripts to, and the scripts. Without scripts,
 *   the ones applied before are removed.
 */
export const useApplyPivotScripts = (props: UseApplyPivotScriptsProps) => {
  const { dataService, scripts } = props;
  const transforms = scripts?.transforms;
  const globalStyles = scripts?.globalStyles;

  useEffect(() => {
    dataService.setPluginHandlers([...(transforms ?? [])]);
    dataService.setGlobalStyles(globalStyles);
  }, [dataService, transforms, globalStyles]);
};
