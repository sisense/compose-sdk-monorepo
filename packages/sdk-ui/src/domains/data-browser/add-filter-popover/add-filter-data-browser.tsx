import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { DataSource, DataSourceField, Dimension } from '@sisense/sdk-data';
import { getDimensionsFromDataSourceFields } from '@sisense/sdk-data';

import { useGetDataSourceFields } from '@/domains/data-browser/data-source-dimensional-model/hooks/use-get-data-source-fields.js';
import { useThemeContext } from '@/infra/contexts/theme-provider';
import { withLazyLoading } from '@/shared/hooks/decorators/with-lazy-loading/index.js';

import { DimensionsBrowserContainer } from '../data-schema-browser/data-schema-browser.styles.js';
import { DataSourceSelector } from '../data-source-selector/data-source-selector.js';
import { useDataSourceSelection } from '../data-source-selector/use-data-source-selection.js';
import { DimensionsBrowser } from '../dimensions-browser/dimensions-browser.js';
import type { AttributiveElement } from '../dimensions-browser/types.js';
import { SearchInput } from '../search-input/search-input.js';

type AddFilterDataBrowserProps = {
  dataSources: DataSource[];
  initialDataSource: DataSource;
  /**
   * Optional. If provided, the user will not be able to see these attributes in the data browser.
   */
  disabledAttributes?: AttributiveElement[];
  onAttributeClick: (attribute: AttributiveElement) => void;
};

/**
 * A custom hook that fetches data source fields with lazy loading.
 * It uses the `withLazyLoading` decorator to handle pagination and loading state.
 */
const useInfiniteGetDataSourceFields = withLazyLoading({
  initialCount: 50,
  chunkSize: 50,
  dataKey: 'dataSourceFields',
})(useGetDataSourceFields);

/**
 * A component that allows users to select a data source and an attribute to create a filter.
 *
 * Used by Fusion via the FilterWidget dimension picker.
 *
 * @sisenseInternal
 */
export const AddFilterDataBrowser = ({
  initialDataSource,
  dataSources,
  disabledAttributes,
  onAttributeClick,
}: AddFilterDataBrowserProps) => {
  const { themeSettings } = useThemeContext();
  const { t } = useTranslation();

  const { selectedDataSource, selectDataSource } = useDataSourceSelection(initialDataSource);
  const [searchValue, setSearchValue] = useState<string>('');

  const { dataSourceFields, isLoading, loadMore } = useInfiniteGetDataSourceFields({
    dataSource: selectedDataSource,
    searchValue,
  });

  const dimensions = useGetDimensionsFromDataSourceFields(dataSourceFields, selectedDataSource);

  return (
    <DimensionsBrowserContainer theme={themeSettings}>
      <DataSourceSelector
        dataSources={dataSources}
        selectedDataSource={selectedDataSource}
        onChange={selectDataSource}
      />
      <SearchInput onChange={setSearchValue} />
      <DimensionsBrowser
        dimensions={dimensions}
        attributeActionConfig={{
          onClick: onAttributeClick,
          getLabel: () => t('dataBrowser.filter'),
        }}
        onScrolledToBottom={loadMore}
        isLoading={isLoading}
        disabledAttributesConfig={
          disabledAttributes && {
            disabledAttributes: disabledAttributes,
            getTooltip: (attribute) =>
              `Filter already exists for ${attribute.title}. Please edit the existing filter, or remove it to add a new one.`,
          }
        }
      />
    </DimensionsBrowserContainer>
  );
};

export const useGetDimensionsFromDataSourceFields = (
  dataSourceFields: DataSourceField[] | undefined,
  dataSource: DataSource,
): Dimension[] => {
  return useMemo(() => {
    return dataSourceFields?.length
      ? getDimensionsFromDataSourceFields(dataSourceFields, dataSource)
      : [];
  }, [dataSourceFields, dataSource]);
};
