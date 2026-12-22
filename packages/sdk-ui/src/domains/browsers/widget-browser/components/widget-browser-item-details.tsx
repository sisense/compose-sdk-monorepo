import { useMemo } from 'react';

import styled from '@emotion/styled';

import { QueryDefinition } from '@/domains/visualizations/core/query-definition/query-definition';

import { DashboardGlyph, DataSourceGlyph } from '../../browser/browser-icons';
import { useBrowserTheme } from '../../browser/hooks/use-browser-theme';
import {
  getItemDashboardTitle,
  getItemDataSourceTitle,
} from '../metadata/widget-browser-item-metadata';
import { getWidgetQueryDefinitionInput } from '../query/get-widget-query-definition-input';
import type { WidgetBrowserItemProps } from '../types';

type WidgetBrowserItemDetailsProps = {
  readonly item: WidgetBrowserItemProps;
};

/**
 * The details under a card's preview: the widget's measures "by" its dimensions as pills on one
 * row, the ones that do not fit counted as "+N", then the dashboard and the data source, each on
 * its own line behind a small icon.
 *
 * @param props - The widget to describe.
 * @returns The details, or `null` when there is nothing to show.
 */
export const WidgetBrowserItemDetails = (props: WidgetBrowserItemDetailsProps) => {
  const { item } = props;
  const theme = useBrowserTheme();

  const query = useMemo(() => {
    const input = getWidgetQueryDefinitionInput(item);
    return input && { measures: input.measures, dimensions: input.dimensions };
  }, [item]);
  const hasQuery = Boolean(query && (query.measures?.length || query.dimensions?.length));
  const dashboardTitle = getItemDashboardTitle(item);
  const dataSourceTitle = getItemDataSourceTitle(item);

  if (!hasQuery && dashboardTitle === undefined && dataSourceTitle === undefined) {
    return null;
  }

  return (
    <DetailsRoot textColor={theme.itemTextColor} fontFamily={theme.fontFamily}>
      {hasQuery && query && (
        <QueryRow>
          <QueryDefinition query={query} overflow="collapse" />
        </QueryRow>
      )}
      {dashboardTitle !== undefined && (
        <MetadataLine title={dashboardTitle}>
          <DashboardGlyph />
          <MetadataValue>{dashboardTitle}</MetadataValue>
        </MetadataLine>
      )}
      {dataSourceTitle !== undefined && (
        <MetadataLine title={dataSourceTitle}>
          <DataSourceGlyph />
          <MetadataValue>{dataSourceTitle}</MetadataValue>
        </MetadataLine>
      )}
    </DetailsRoot>
  );
};

// Every line as tall as a pill (24px), 4px apart; the pills get 4px more under them.
const DetailsRoot = styled.div<{ textColor: string; fontFamily: string }>`
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  font-family: ${({ fontFamily }) => fontFamily};
  font-size: 13px;
  line-height: 16px;
  color: ${({ textColor }) => textColor};
`;

const QueryRow = styled.div`
  min-width: 0;

  &:not(:last-child) {
    margin-bottom: 4px;
  }
`;

const MetadataLine = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  min-height: 24px;

  & > svg {
    flex: 0 0 auto;
  }
`;

const MetadataValue = styled.span`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
