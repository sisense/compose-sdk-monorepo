import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';
import Stack from '@mui/material/Stack';
import type { DataSource } from '@sisense/sdk-data';
import { type Filter } from '@sisense/sdk-data';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';
import { Button } from '@/shared/components/button';
import type { PopoverAnchorPosition } from '@/shared/components/popover';
import { Popover } from '@/shared/components/popover';
import { useDataSourceLabelResolver } from '@/shared/hooks/use-data-source-label-resolver.js';
import type { LabelableDataSource } from '@/shared/utils/data-sources-utils.js';

import { CubeIcon } from '../icons/index.js';
import { FilterEditorFooterDescription } from './filter-editor-footer-description.js';
import { FilterEditor } from './filter-editor.js';
import type { FilterEditorConfig } from './types.js';

type FilterEditorPopoverPosition = Pick<PopoverAnchorPosition, 'anchorEl'>;

type FilterEditorPopoverProps = {
  filter?: Filter | null;
  parentFilters?: Filter[];
  position?: FilterEditorPopoverPosition;
  onChange?: (filter: Filter) => void;
  onClose?: () => void;
  /** Default data source used for filter attribute. */
  defaultDataSource?: DataSource;
  dataSources?: DataSource[];
  config?: FilterEditorConfig;
};

const ModalHeader = styled.div<Themable>`
  background-color: ${({ theme }) => theme.general.popover.header.backgroundColor};
  color: ${({ theme }) => theme.general.popover.header.textColor};
  display: flex;
  height: 42px;
  align-items: center;
  border-radius: 4px;
  padding: 12px;
  box-sizing: border-box;
`;

const ModalHeaderTitle = styled.span`
  height: 24px;
  font-size: 15px;
  font-weight: 700;
  padding-left: 16px;
  line-height: 24px;
  color: inherit;
`;

const ModalHeaderInfo = styled.span<Themable>`
  display: flex;
  align-items: center;
  font-size: 13px;
  box-sizing: border-box;
  color: inherit;
  column-gap: 5px;
  background-color: ${({ theme }) => theme.general.popover.header.backgroundColor};
`;

const ModalHeaderVerticalDivider = styled.span`
  display: inline-block;
  width: 1px;
  height: 24px;
  background: #3a4356;
  margin: 0 16px;
  box-sizing: border-box;
`;

const ModalFooter = styled.div<Themable>`
  display: flex;
  height: 61px;
  align-items: center;
  padding: 12px;
  box-sizing: border-box;
  padding: 0 16px;
  border-top: 1px solid #e7e8ea;
  background-color: ${({ theme }) => theme.general.popover.footer.backgroundColor};
  color: ${({ theme }) => theme.general.popover.footer.textColor};
`;

const Container = styled.div<Themable>`
  background-color: ${({ theme }) => theme.general.popover.content.backgroundColor};
  border-radius: ${({ theme }) => theme.general.popover.cornerRadius};
  box-shadow: ${({ theme }) => theme.general.popover.shadow};
  color: ${({ theme }) => theme.general.popover.content.textColor};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  width: 700px;
`;

type DataSourceLabelProps = {
  dataSource: LabelableDataSource;
};

/**
 * Label of the data source in the popover header. Rendered only while the popover is shown, so
 * each open mounts it and refreshes stale display names, whatever keeps the popover mounted.
 *
 * @param props - Component props with the data source to label.
 * @returns The data source label.
 */
const DataSourceLabel = (props: DataSourceLabelProps) => {
  const getDataSourceLabel = useDataSourceLabelResolver();
  return <>{getDataSourceLabel(props.dataSource)}</>;
};

/** Popover for editing a filter. */
export const FilterEditorPopover = ({
  filter,
  parentFilters,
  position,
  onChange,
  onClose,
  defaultDataSource,
  dataSources,
  config,
}: FilterEditorPopoverProps) => {
  const { t } = useTranslation();
  const { themeSettings } = useThemeContext();
  const popoverTheme = themeSettings.general.popover;
  const [editedFilter, setEditedFilter] = useState<Filter | null>(filter ?? null);
  const shouldShowPopover = !!(filter && position);
  const dataSource = filter?.attribute.dataSource;

  if (!shouldShowPopover) {
    return null;
  }

  return (
    <Popover
      open={shouldShowPopover}
      position={{
        anchorEl: position.anchorEl,
        anchorOrigin: {
          vertical: 'top',
          horizontal: 'left',
        },
        contentOrigin: {
          vertical: 'top',
          horizontal: 'right',
        },
      }}
      onClose={onClose}
      aria-label="Filter editor popover"
    >
      <Container theme={themeSettings} data-testid="csdk-filter-editor-popover-root">
        <ModalHeader theme={themeSettings}>
          <ModalHeaderTitle data-testid="filter-editor-popover-header-attribute">
            {filter?.attribute.title}
          </ModalHeaderTitle>
          <ModalHeaderVerticalDivider />
          <ModalHeaderInfo theme={themeSettings}>
            <CubeIcon aria-label="cube-icon" color={popoverTheme.header.textColor} />
            <span data-testid="filter-editor-popover-header-datasource">
              {dataSource && <DataSourceLabel dataSource={dataSource} />}
            </span>
          </ModalHeaderInfo>
        </ModalHeader>
        <FilterEditor
          filter={filter}
          parentFilters={parentFilters}
          onChange={(filter) => setEditedFilter(filter)}
          defaultDataSource={defaultDataSource}
          dataSources={dataSources}
          config={config}
        />
        <ModalFooter theme={themeSettings}>
          <Stack
            direction="row"
            spacing="10px"
            sx={{
              width: '100%',
              justifyContent: 'flex-end',
              alignItems: 'center',
            }}
          >
            <FilterEditorFooterDescription filter={editedFilter} />
            <Button
              onClick={() => editedFilter && onChange?.(editedFilter)}
              disabled={!editedFilter}
              data-testid="csdk-filter-editor-apply-button"
            >
              {t('filterEditor.buttons.apply')}
            </Button>
            <Button type="secondary" onClick={onClose}>
              {t('filterEditor.buttons.cancel')}
            </Button>
          </Stack>
        </ModalFooter>
      </Container>
    </Popover>
  );
};
