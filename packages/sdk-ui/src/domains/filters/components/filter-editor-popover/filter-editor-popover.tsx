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

/**
 * The element to anchor the popover to and, optionally, the points of the anchor and of the popover
 * that meet; by default the popover's top-right corner meets the anchor's top-left one, so it opens
 * to the anchor's left.
 */
type FilterEditorPopoverPosition = Pick<PopoverAnchorPosition, 'anchorEl'> &
  Partial<Pick<PopoverAnchorPosition, 'anchorOrigin' | 'contentOrigin'>>;

const DEFAULT_ANCHOR_ORIGIN: PopoverAnchorPosition['anchorOrigin'] = {
  vertical: 'top',
  horizontal: 'left',
};

const DEFAULT_CONTENT_ORIGIN: PopoverAnchorPosition['contentOrigin'] = {
  vertical: 'top',
  horizontal: 'right',
};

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
  /**
   * Makes an empty member selection, as after Clear all, an "Include all" filter, so Apply stays
   * enabled and applies it. Off by default: with nothing selected, Apply is disabled.
   */
  emptyMembersIncludeAll?: boolean;
  /**
   * Opens the editor read-only, with this note in its footer saying why: the filter shows as it is,
   * its controls take no input and Apply stays disabled. Editable without it.
   */
  readOnlyNote?: string;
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

// Dims the controls of a read-only editor and keeps the pointer off them; `makeInert` keeps them
// from taking focus or keyboard input.
const ReadOnlyContent = styled.div`
  opacity: 0.6;
  pointer-events: none;
  user-select: none;
`;

/**
 * Makes an element and its content inert: no focus, no pointer or keyboard input. Set on the DOM
 * rather than as the `inert` prop, which React 18, the version some hosts run, drops.
 *
 * @param element - The element, or `null` when it unmounts.
 */
const makeInert = (element: HTMLElement | null) => {
  if (element) {
    element.inert = true;
    element.setAttribute('inert', '');
  }
};

const ReadOnlyNote = styled.span`
  font-size: 13px;
  color: inherit;
  white-space: nowrap;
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

/**
 * Popover for editing a filter.
 *
 * @param props - The `filter` to edit and the `position` to anchor the popover to (it renders
 *   nothing until both are set), the parent filters, default data source, data sources and
 *   editor config passed to the editor, `onChange`, called with the edited filter on Apply, and
 *   `onClose`, called on Cancel and when the popover is dismissed. With `readOnlyNote` the
 *   editor opens read-only.
 * @returns The popover with the filter editor, or `null` without a filter or position.
 */
export const FilterEditorPopover = (props: FilterEditorPopoverProps) => {
  const {
    filter,
    parentFilters,
    position,
    onChange,
    onClose,
    defaultDataSource,
    dataSources,
    config,
    emptyMembersIncludeAll,
    readOnlyNote,
  } = props;
  const isReadOnly = readOnlyNote !== undefined;
  const { t } = useTranslation();
  const { themeSettings } = useThemeContext();
  const popoverTheme = themeSettings.general.popover;
  const [editedFilter, setEditedFilter] = useState<Filter | null>(filter ?? null);
  const shouldShowPopover = !!(filter && position);
  const dataSource = filter?.attribute.dataSource;

  if (!shouldShowPopover) {
    return null;
  }

  const filterEditor = (
    <FilterEditor
      filter={filter}
      parentFilters={parentFilters}
      onChange={(filter) => setEditedFilter(filter)}
      defaultDataSource={defaultDataSource}
      dataSources={dataSources}
      config={config}
      emptyMembersIncludeAll={emptyMembersIncludeAll}
    />
  );

  return (
    <Popover
      open={shouldShowPopover}
      position={{
        anchorEl: position.anchorEl,
        anchorOrigin: position.anchorOrigin ?? DEFAULT_ANCHOR_ORIGIN,
        contentOrigin: position.contentOrigin ?? DEFAULT_CONTENT_ORIGIN,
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
        {isReadOnly ? (
          <ReadOnlyContent ref={makeInert} data-testid="filter-editor-popover-read-only-content">
            {filterEditor}
          </ReadOnlyContent>
        ) : (
          filterEditor
        )}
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
            {isReadOnly && (
              <ReadOnlyNote data-testid="filter-editor-popover-read-only-note">
                {readOnlyNote}
              </ReadOnlyNote>
            )}
            <FilterEditorFooterDescription filter={editedFilter} />
            <Button
              onClick={() => !isReadOnly && editedFilter && onChange?.(editedFilter)}
              disabled={isReadOnly || !editedFilter}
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
