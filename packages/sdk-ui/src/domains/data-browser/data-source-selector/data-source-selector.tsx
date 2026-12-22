import React, { useState } from 'react';

import styled from '@emotion/styled';
import Button from '@mui/material/Button';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import type { DataSource } from '@sisense/sdk-data';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';
import { getElementStateColor } from '@/infra/contexts/theme-provider/utils';
import { Popover } from '@/shared/components/popover';
import { useDataSourceLabelResolver } from '@/shared/hooks/use-data-source-label-resolver.js';
import { ApprovalIcon } from '@/shared/icons/approval-icon';
import { ArrowIcon } from '@/shared/icons/arrow-icon';
import { ElasticubeIcon } from '@/shared/icons/elasticube-icon';
import { getSlightlyDifferentColor } from '@/shared/utils/color';
import type { DataSourceObject } from '@/shared/utils/data-sources-utils';
import { toDataSourceObject } from '@/shared/utils/data-sources-utils';
import { ElementStates } from '@/types';

/** Props of {@link DataSourceSelector}. */
export type DataSourceSelectorProps = {
  /** The data sources to choose from. */
  dataSources: DataSource[];
  /** The currently selected data source, shown on the selector button. */
  selectedDataSource: DataSource;
  /** Callback invoked with the data source the user picks from the list. */
  onChange: (dataSource: DataSource) => void;
};

/**
 * A button showing the selected data source that opens a popover list to pick another one.
 *
 * @param props - The data sources, the selected data source and the change callback.
 * @returns The selector button and its data sources popover.
 */
export function DataSourceSelector(props: DataSourceSelectorProps) {
  const { dataSources, selectedDataSource, onChange } = props;
  const { themeSettings } = useThemeContext();
  const getDataSourceLabel = useDataSourceLabelResolver();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const isOpen = Boolean(anchorEl);

  const handleOpenPopover = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClosePopover = () => {
    setAnchorEl(null);
  };

  const handleSelect = (ds: DataSource) => {
    onChange(ds);
    handleClosePopover();
  };

  const dataSourceObjects = dataSources.map(toDataSourceObject);
  const findDataSourceByDataSourceObject = createFindDataSourceByDataSourceObject(dataSources);

  return (
    <>
      <SelectorButton
        onClick={handleOpenPopover}
        startIcon={<ElasticubeIcon />}
        endIcon={<ArrowIcon direction="down" />}
        theme={themeSettings}
      >
        <ShrinkableText theme={themeSettings}>
          {selectedDataSource ? getDataSourceLabel(selectedDataSource) : 'Select data source'}
        </ShrinkableText>
      </SelectorButton>

      <DataSourceSelectorPopover
        position={
          anchorEl
            ? {
                anchorEl: anchorEl,
                anchorOrigin: {
                  vertical: 'bottom',
                  horizontal: 'left',
                },
                contentOrigin: {
                  vertical: 'top',
                  horizontal: 'left',
                },
              }
            : undefined
        }
        open={isOpen}
        onClose={handleClosePopover}
        theme={themeSettings}
      >
        <DataSourcesList theme={themeSettings}>
          {dataSourceObjects.map((ds) => {
            const dataSource = findDataSourceByDataSourceObject(ds);
            const isSelected = dataSource === selectedDataSource;
            return (
              <DataSourcesListItem
                key={ds.id}
                selected={isSelected}
                onClick={() => handleSelect(dataSource)}
                theme={themeSettings}
              >
                <DataSourceItem label={getDataSourceLabel(dataSource)} isSelected={isSelected} />
              </DataSourcesListItem>
            );
          })}
        </DataSourcesList>
      </DataSourceSelectorPopover>
    </>
  );
}

const createFindDataSourceByDataSourceObject = (dataSources: DataSource[]) => {
  const datasourcesMap: Record<string, DataSource> = dataSources.reduce((acc, ds) => {
    const dsObject = toDataSourceObject(ds);
    return { ...acc, [dsObject.id]: ds };
  }, {});
  return (dataSourceObject: DataSourceObject): DataSource => {
    const foundDataSource = datasourcesMap[dataSourceObject.id];
    if (!foundDataSource) {
      throw new Error(`Could not find data source with id ${dataSourceObject.id}`);
    }
    return foundDataSource;
  };
};

const DataSourceItem = ({ label, isSelected }: { label: string; isSelected: boolean }) => {
  const { themeSettings } = useThemeContext();
  return (
    <DataSourceItemContainer isSelected={isSelected}>
      <ElasticubeIcon />
      <ShrinkableText theme={themeSettings}>{label}</ShrinkableText>
      <ApprovalIcon />
    </DataSourceItemContainer>
  );
};

const DataSourceItemContainer = styled.div<Selectable>`
  display: flex;
  align-items: center;
  justify-content: flex-start;
  width: 100%;

  & > :last-child {
    margin-left: auto;
    opacity: ${({ isSelected }) => (isSelected ? 1 : 0)};
  }
`;

type Selectable = {
  isSelected?: boolean;
};

const DataSourcesListItem = styled(ListItemButton)<Themable>`
  padding: 2px 4px;
  gap: 4px;
  width: 100%;

  font-size: 13px;
  font-weight: 400;

  color: ${({ theme }) => theme.general.popover.input.dropdownList.item.textColor};
  background-color: ${({ theme }) =>
    getElementStateColor(
      theme.general.popover.input.dropdownList.item.backgroundColor,
      ElementStates.DEFAULT,
    )};

  &:hover {
    cursor: pointer;
    color: ${({ theme }) =>
      getElementStateColor(
        theme.general.popover.input.dropdownList.item.textColor,
        ElementStates.HOVER,
      )};
    background-color: ${({ theme }) =>
      getElementStateColor(
        theme.general.popover.input.dropdownList.item.backgroundColor,
        ElementStates.HOVER,
      )};
  }

  svg path {
    fill: ${({ theme }) =>
      getElementStateColor(
        theme.general.popover.input.dropdownList.item.textColor,
        ElementStates.DEFAULT,
      )};
  }
`;

const CLASSNAME = {
  BTN_ROOT: '.MuiButtonBase-root',
  BTN_START_ICON: '.MuiButton-startIcon',
  BTN_END_ICON: '.MuiButton-endIcon',
  POPOVER_PAPER_ROOT: '.MuiPaper-root',
};
const SelectorButton = styled(Button)<Themable>`
  & ${CLASSNAME.BTN_START_ICON} {
    margin: 0;
  }
  & ${CLASSNAME.BTN_END_ICON} {
    margin: 0;
  }
  &${CLASSNAME.BTN_ROOT} {
    height: 28px;
    max-width: 100%;
    margin-right: auto;
    padding: 0;
    font-size: 13px;
    font-weight: 400;
    line-height: 16px;
    color: ${({ theme }) => theme.general.popover.content.textColor};
    background: ${({ theme }) => theme.general.popover.content.backgroundColor};
    text-transform: none;

    & :hover {
      background-color: ${({ theme }) =>
        getSlightlyDifferentColor(theme.general.popover.content.backgroundColor)};
    }
  }
`;

const ShrinkableText = styled.span<Themable>`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  width: 100%;
  text-transform: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const DataSourceSelectorPopover = styled(Popover)<Themable>`
  & ${CLASSNAME.POPOVER_PAPER_ROOT} {
    //main container - 2x padding
    max-width: 433px;
    box-shadow: ${({ theme }) => theme.general.popover.input.dropdownList.shadow};
  }
`;

const DataSourcesList = styled(List)<Themable>`
  max-height: 250px;
  overflow-y: auto;
  padding: 4px 0 8px;
  margin: 0 6px;
  color: ${({ theme }) =>
    getElementStateColor(
      theme.general.popover.input.dropdownList.textColor,
      ElementStates.DEFAULT,
    )};
  background-color: ${({ theme }) =>
    getElementStateColor(
      theme.general.popover.input.dropdownList.backgroundColor,
      ElementStates.DEFAULT,
    )};
`;
