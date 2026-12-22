import { useCallback, useState } from 'react';

import type { DataSource, Filter } from '@sisense/sdk-data';

import { AddFilterPopover } from '@/domains/data-browser/add-filter-popover';
import type { AttributiveElement } from '@/domains/data-browser/dimensions-browser/types';

import { FilterEditorPopover } from '../../filter-editor-popover/filter-editor-popover.js';
import type { UseNewFilterCreationConfig } from '../types.js';

type UseNewFilterCreationParams = {
  /** Data source used when the new filter does not name one. */
  defaultDataSource?: DataSource;
  /** Data sources to pick the filter attribute from; the first one is preselected. */
  dataSources: DataSource[];
  /** Called with the new filter once the user applies it in the editor. */
  onFilterCreated: (filter: Filter) => void;
  /** Creation config; the popovers render only when `enabled` is true. */
  config?: UseNewFilterCreationConfig;
  /** Attributes that cannot be picked. */
  disabledAttributes?: AttributiveElement[];
};

type UseNewFilterCreationReturn = {
  NewFilterCreator: () => JSX.Element | null;
  startFilterCreation: (anchorEl: HTMLElement) => void;
};

/**
 * Hook that keeps new filter creation process.
 * Returns a function to start creation a new filter and a component that renders the filter creation popovers.
 *
 * @param params - {@link UseNewFilterCreationParams}.
 * @returns The `NewFilterCreator` component and the `startFilterCreation` function.
 */
export const useNewFilterCreation = (
  params: UseNewFilterCreationParams,
): UseNewFilterCreationReturn => {
  const { dataSources, onFilterCreated, defaultDataSource, config, disabledAttributes } = params;
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [emptyFilterToEdit, setEmptyFilterToEdit] = useState<Filter | null>(null);
  const [isAddFilterPopoverOpen, setIsAddFilterPopoverOpen] = useState<boolean>(false);

  return {
    NewFilterCreator: useCallback(() => {
      return config?.enabled && anchorEl ? (
        <>
          <AddFilterPopover
            anchorEl={anchorEl}
            isOpen={isAddFilterPopoverOpen}
            dataSources={dataSources}
            initialDataSource={dataSources[0]}
            disabledAttributes={disabledAttributes}
            onFilterCreated={(filter) => {
              setEmptyFilterToEdit(filter);
              setIsAddFilterPopoverOpen(false);
            }}
            onClose={() => {
              setIsAddFilterPopoverOpen(false);
              setEmptyFilterToEdit(null);
            }}
          />
          <FilterEditorPopover
            filter={emptyFilterToEdit}
            position={{
              anchorEl,
            }}
            onChange={(filter) => {
              onFilterCreated(filter);
              setEmptyFilterToEdit(null);
            }}
            onClose={() => {
              setEmptyFilterToEdit(null);
            }}
            config={config}
            defaultDataSource={defaultDataSource}
            dataSources={dataSources}
          />
        </>
      ) : null;
    }, [
      config,
      anchorEl,
      isAddFilterPopoverOpen,
      dataSources,
      disabledAttributes,
      emptyFilterToEdit,
      defaultDataSource,
      onFilterCreated,
    ]),
    startFilterCreation: useCallback((anchorEl: HTMLElement) => {
      setAnchorEl(anchorEl);
      setIsAddFilterPopoverOpen(true);
    }, []),
  };
};
