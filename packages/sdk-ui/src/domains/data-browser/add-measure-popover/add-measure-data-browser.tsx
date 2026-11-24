import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';
import type {
  AggregationType,
  Attribute,
  BaseMeasure,
  DataSource,
  Dimension,
  DimensionalAttribute,
  DimensionalDateDimension,
  Measure,
} from '@sisense/sdk-data';
import {
  createMeasureByAggType,
  isDimensionalAttribute,
  isDimensionalBaseMeasure,
  isDimensionalDateDimension,
} from '@sisense/sdk-data';
import groupBy from 'lodash-es/groupBy';

import { useGetDimensionsFromDataSourceFields } from '@/domains/data-browser/add-filter-popover/add-filter-data-browser';
import { useGetDataSourceFields } from '@/domains/data-browser/data-source-dimensional-model/hooks/use-get-data-source-fields.js';
import { FormulaMark } from '@/domains/formulas/formula-editor/components/formula-mark';
import { useMenu } from '@/infra/contexts/menu-provider/hooks/use-menu';
import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';
import { withLazyLoading } from '@/shared/hooks/decorators/with-lazy-loading/index.js';
import type { MenuItemSection } from '@/types';

import { DimensionsBrowserContainer } from '../data-schema-browser/data-schema-browser.styles.js';
import { DataSourceSelector } from '../data-source-selector/data-source-selector.js';
import { useDataSourceSelection } from '../data-source-selector/use-data-source-selection.js';
import { DimensionsBrowser } from '../dimensions-browser/dimensions-browser.js';
import type { AttributiveElement, SelectedAttributeConfig } from '../dimensions-browser/types.js';
import { SearchInput } from '../search-input/search-input.js';
import './add-measure-popover.scss';
import { buildMeasureRankingTitle } from './measure-ranking-title.js';
import { getMeasuresListForAttribute } from './measures.js';

type AddMeasureDataBrowserProps = {
  dataSources: DataSource[];
  initialDataSource: DataSource;
  onMeasureCreated: (measure: BaseMeasure) => void;
  /**
   * Formula editor support, off by default: with it, `fx` shows left of the search, as in Fusion's
   * picker, and pressing it calls this — the host opens its formula editor in the browser's place.
   */
  onCreateFormula?: () => void;
  /** The measure picked before: its field is marked and scrolled into view, with its aggregation. */
  selectedMeasure?: Measure | null;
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

type MeasureItem = {
  create: () => BaseMeasure;
  aggregation: AggregationType;
  title: string;
  class: string;
  group: string;
};

const SearchRow = styled.div`
  display: flex;
  align-items: stretch;
  gap: 8px;

  & > :last-child {
    flex: 1;
    min-width: 0;
  }
`;

// Fusion's `fx`: a square as tall as the search beside it, the mark alone.
const FormulaButton = styled.button<Themable>`
  flex: none;
  aspect-ratio: 1;
  min-width: 28px;
  padding: 0;
  border: none;
  border-radius: 4px;
  background: ${({ theme }) => theme.general.popover.input.backgroundColor};
  color: ${({ theme }) => theme.general.popover.input.textColor};
  font-size: 15px;
  line-height: 1;
  cursor: pointer;

  &:hover {
    background: ${({ theme }) =>
      theme.general.popover.content.clickableList.item.hover.backgroundColor};
  }
`;

/** The button's mark: lighter and larger than the one beside a formula, in the button's colour. */
const ButtonMark = styled(FormulaMark)`
  font-size: 15px;
  font-weight: 400;
  color: inherit;
`;

const MoreButton = styled.span<Themable>`
  margin-left: 8px;
  color: ${({ theme }) => theme.dashboard.toolbar.secondaryTextColor};
  font-size: 13px;
  line-height: 24px;
`;

const useMeasuresMap = (dimensions: Dimension[]) => {
  const { t } = useTranslation();

  return useMemo(() => {
    const getAttributeMeasures = (attribute: DimensionalAttribute): MeasureItem[] => {
      return getMeasuresListForAttribute(attribute).map((measureConfig) => ({
        aggregation: measureConfig.name,
        title: t(measureConfig.titleKey),
        class: measureConfig.class,
        group: measureConfig.group,
        create: () =>
          createMeasureByAggType(
            measureConfig.name,
            attribute,
            buildMeasureRankingTitle(measureConfig.name, attribute.name, t),
          ),
      }));
    };

    const getDimensionMeasures = (dimension: DimensionalDateDimension): MeasureItem[] => {
      const attributes = [
        dimension.Years,
        dimension.Quarters,
        dimension.Months,
        dimension.Weeks,
        dimension.Days,
      ];

      return attributes.flatMap((attribute) => {
        return getMeasuresListForAttribute(attribute).map((measureConfig) => ({
          aggregation: measureConfig.name,
          title: t('measures.countShort', { level: attribute.title }),
          class: measureConfig.class,
          group: measureConfig.group,
          create: () =>
            createMeasureByAggType(
              measureConfig.name,
              attribute,
              buildMeasureRankingTitle(measureConfig.name, attribute.name, t),
            ),
        }));
      });
    };

    const dimensionMeasureItems: Array<[Dimension, MeasureItem[]]> = dimensions
      .flatMap((dimension) => dimension.dimensions)
      .filter(isDimensionalDateDimension)
      .map((dimension) => [dimension, getDimensionMeasures(dimension)]);

    const attributeMeasureItems: Array<[Attribute, MeasureItem[]]> = dimensions
      .flatMap((dimension) => dimension.attributes)
      .filter(isDimensionalAttribute)
      .map((attribute) => [attribute, getAttributeMeasures(attribute)]);

    return new Map<Attribute | Dimension, MeasureItem[]>(
      attributeMeasureItems.concat(dimensionMeasureItems),
    );
  }, [dimensions, t]);
};

/**
 * A component that allows users to select a data source and an attribute to create a measure.
 *
 * @param props - The data sources, the measure picked before and the handlers.
 * @returns The data source selector, the search and the fields.
 */
export const AddMeasureDataBrowser = (props: AddMeasureDataBrowserProps) => {
  const { initialDataSource, dataSources, onMeasureCreated, onCreateFormula, selectedMeasure } =
    props;
  const { themeSettings } = useThemeContext();
  const { openMenu } = useMenu();
  const { t } = useTranslation();

  const { selectedDataSource, selectDataSource } = useDataSourceSelection(initialDataSource);
  const [searchValue, setSearchValue] = useState<string>('');

  const { dataSourceFields, isLoading, loadMore } = useInfiniteGetDataSourceFields({
    dataSource: selectedDataSource,
    searchValue,
  });

  const dimensions = useGetDimensionsFromDataSourceFields(dataSourceFields, selectedDataSource);

  const measuresByAttribute = useMeasuresMap(dimensions);

  // A field picked before is marked by its column, with the aggregation it was picked under.
  const selectedAttributeConfig = useMemo((): SelectedAttributeConfig | undefined => {
    if (!selectedMeasure || !isDimensionalBaseMeasure(selectedMeasure)) return undefined;
    const { attribute, aggregation } = selectedMeasure;
    const config = getMeasuresListForAttribute(attribute).find(
      (measureConfig) => measureConfig.name === aggregation,
    );
    return {
      isSelected: (candidate) => candidate.expression === attribute.expression,
      label: config && t(config.titleKey),
    };
  }, [selectedMeasure, t]);

  const attributeActionConfig = useMemo(
    () => ({
      onClick: (attribute: AttributiveElement) => {
        const measure = measuresByAttribute.get(attribute)?.[0]?.create();
        if (measure) {
          onMeasureCreated(measure);
        }
      },
      getLabel: (attribute: AttributiveElement) =>
        measuresByAttribute.get(attribute)?.[0]?.title ?? '',
    }),
    [onMeasureCreated, measuresByAttribute],
  );

  const attributeSecondaryActionConfig = useMemo(
    () => ({
      SecondaryActionButtonIcon: () => (
        <MoreButton theme={themeSettings}>{t('dataBrowser.more')}</MoreButton>
      ),
      keepFocusedOnClick: true,
      onClick: (attribute: AttributiveElement, event: React.MouseEvent, onSubmit: () => void) => {
        const menuItems = Object.values(
          groupBy(measuresByAttribute.get(attribute) ?? [], ({ group }) => group),
        ).map<MenuItemSection>((measures) => {
          return {
            items: measures.map((item, index) => ({
              // The aggregation, for a host that draws the menu itself.
              key: item.aggregation,
              caption: item.title,
              class: item.class,
              onClick: () => onMeasureCreated(item.create()),
              style:
                index === measures.length - 1
                  ? {
                      borderBottom: '1px solid lightgray',
                    }
                  : {},
            })),
          };
        });

        const rect = event.currentTarget.getBoundingClientRect();

        openMenu({
          position: {
            left: rect.right,
            top: rect.top,
          },
          alignment: {
            horizontal: 'left',
            vertical: 'top',
          },
          itemSections: menuItems,
          onClose: onSubmit,
        });
      },
    }),
    [themeSettings, t, measuresByAttribute, openMenu, onMeasureCreated],
  );

  return (
    <DimensionsBrowserContainer theme={themeSettings}>
      <DataSourceSelector
        dataSources={dataSources}
        selectedDataSource={selectedDataSource}
        onChange={selectDataSource}
      />
      {onCreateFormula ? (
        <SearchRow>
          <FormulaButton
            type="button"
            theme={themeSettings}
            title={t('dataBrowser.formula')}
            aria-label={t('dataBrowser.formula')}
            onClick={onCreateFormula}
          >
            <ButtonMark />
          </FormulaButton>
          <SearchInput onChange={setSearchValue} />
        </SearchRow>
      ) : (
        <SearchInput onChange={setSearchValue} />
      )}
      <DimensionsBrowser
        dimensions={dimensions}
        attributeActionConfig={attributeActionConfig}
        attributeSecondaryActionConfig={attributeSecondaryActionConfig}
        onScrolledToBottom={loadMore}
        isLoading={isLoading}
        selectedAttributeConfig={selectedAttributeConfig}
      />
    </DimensionsBrowserContainer>
  );
};
