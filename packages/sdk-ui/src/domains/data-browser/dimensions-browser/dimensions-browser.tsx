import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';
import type { Attribute, DateDimension, Dimension } from '@sisense/sdk-data';
import { MetadataTypes } from '@sisense/sdk-data';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types.js';
import { TranslatableError } from '@/infra/translation/translatable-error.js';
import { GroupedItemsBrowser } from '@/shared/components/grouped-items-browser/grouped-items-browser.js';
import type {
  GroupedItemsBrowserProps,
  GroupSecondaryActionConfig,
  Item,
  ItemActionConfig,
  ItemSecondaryActionConfig,
  ItemsGroup,
} from '@/shared/components/grouped-items-browser/types.js';
import { LoadingDots } from '@/shared/components/loading-dots.js';
import { DateAttributeIcon } from '@/shared/icons/date-attribute-icon.js';
import { NumericAttributeIcon } from '@/shared/icons/numeric-attribute-icon.js';
import { TableIcon } from '@/shared/icons/table-icon.js';
import { TextAttributeIcon } from '@/shared/icons/text-attribute-icon.js';

import type {
  AttributeActionConfig,
  AttributeSecondaryActionConfig,
  AttributiveElement,
  DimensionsBrowserProps,
  DimensionSecondaryActionConfig,
  SelectedAttributeConfig,
} from './types.js';

const attributeIconMapping: { [key: string]: React.ComponentType | undefined } = {
  'text-attribute': TextAttributeIcon,
  'numeric-attribute': NumericAttributeIcon,
  datedimension: DateAttributeIcon,
};

/**
 * A component that displays a list of dimensions and their attributes.
 *
 * @param props - The dimensions, the actions on them and the list's state.
 * @returns The grouped list, or what shows while it loads or finds nothing.
 */
export const DimensionsBrowser: React.FC<DimensionsBrowserProps> = (props) => {
  const {
    dimensions,
    attributeActionConfig,
    attributeSecondaryActionConfig,
    dimensionSecondaryActionConfig,
    onScrolledToBottom,
    isLoading,
    disabledAttributesConfig,
    collapseAll,
    selectedAttributeConfig,
  } = props;
  const hasDimensions = dimensions.length > 0;
  const groupedItemsBrowserProps = useMemo(() => {
    return convertDimensionsBrowserProps({
      dimensions,
      attributeActionConfig,
      dimensionSecondaryActionConfig,
      attributeSecondaryActionConfig,
      onScrolledToBottom,
      disabledAttributesConfig,
      collapseAll,
      selectedAttributeConfig,
    });
  }, [
    dimensions,
    attributeActionConfig,
    dimensionSecondaryActionConfig,
    attributeSecondaryActionConfig,
    onScrolledToBottom,
    disabledAttributesConfig,
    collapseAll,
    selectedAttributeConfig,
  ]);
  return (
    <>
      {hasDimensions && <GroupedItemsBrowser {...groupedItemsBrowserProps} />}
      {!isLoading && !hasDimensions && <NoResults />}
      {isLoading && (
        <LoadingContainer>
          <LoadingDots />
        </LoadingContainer>
      )}
    </>
  );
};

/**
 * Converts the props for the DimensionsBrowser component to the props for the generic GroupedItemsBrowser component.
 *
 * @param props - The DimensionsBrowser's props.
 * @returns The GroupedItemsBrowser's props.
 */
const convertDimensionsBrowserProps = (props: DimensionsBrowserProps): GroupedItemsBrowserProps => {
  const {
    dimensions,
    attributeActionConfig,
    attributeSecondaryActionConfig,
    dimensionSecondaryActionConfig,
    onScrolledToBottom,
    disabledAttributesConfig,
    collapseAll,
    selectedAttributeConfig,
  } = props;
  const findDimension = getDimensionFinder(dimensions);
  const findAttribute = getAttributeFinder(dimensions);

  return {
    groupedItems: convertDimensionsToGroupedItems(
      dimensions,
      disabledAttributesConfig,
      selectedAttributeConfig,
    ),
    itemActionConfig:
      attributeActionConfig && convertAttributeActionConfig(attributeActionConfig, findAttribute),
    itemSecondaryActionConfig:
      attributeSecondaryActionConfig &&
      convertAttributeSecondaryActionConfig(attributeSecondaryActionConfig, findAttribute),
    groupSecondaryActionConfig:
      dimensionSecondaryActionConfig &&
      convertDimensionSecondaryActionConfig(dimensionSecondaryActionConfig, findDimension),
    onScrolledToBottom,
    collapseAll,
  };
};

function isDateDimension(dimension: Dimension): dimension is DateDimension {
  return dimension.type === MetadataTypes.DateDimension;
}

/**
 * If you creat a dimension with the only DateTimeDimensions inside - it will add dummy TextDimension to the attributes list
 * TODO: understand why we need this logic in `sdk-data`.
 *
 * @param attribute - An attribute or a dimension of a dimension's attributes.
 * @returns Whether it is a real attribute.
 */
function isRealAttribute(attribute: Attribute | Dimension): attribute is Attribute {
  return MetadataTypes.isAttribute(attribute);
}

function convertDimensionsToGroupedItems(
  dimensions: Dimension[],
  disabledAttributesConfig?: DimensionsBrowserProps['disabledAttributesConfig'],
  selectedAttributeConfig?: SelectedAttributeConfig,
): ItemsGroup[] {
  return dimensions.map((dimension) => {
    const attributiveElements = getAttributiveElements(dimension);
    return {
      title: dimension.title,
      id: dimension.name,
      description: dimension.description,
      items: attributiveElements.map((attribute) => {
        const isDisabled = disabledAttributesConfig?.disabledAttributes.some(
          // on our default dashboards we have a case of filter attributes with table name in lowercase,
          // when officially they are not, so we need to compare them in a case insensitive way
          (disabledAttribute) =>
            attribute.id.toLocaleLowerCase() === disabledAttribute.id.toLocaleLowerCase(),
        );
        const isSelected = selectedAttributeConfig?.isSelected(attribute) ?? false;
        return {
          id: attribute.id,
          title: attribute.title,
          Icon: attributeIconMapping[attribute.type],
          isDisabled,
          hoverTooltip: isDisabled
            ? disabledAttributesConfig?.getTooltip?.(attribute)
            : attribute.description,
          ...(isSelected && { isSelected, selectedLabel: selectedAttributeConfig?.label }),
        };
      }),
      Icon: TableIcon,
    };
  }, []);
}

function convertAttributeActionConfig(
  attributeActionConfig: AttributeActionConfig,
  findAttribute: (item: Item) => AttributiveElement,
): ItemActionConfig {
  return {
    onClick: (item) => {
      attributeActionConfig.onClick(findAttribute(item));
    },
    getLabel: (item) => attributeActionConfig.getLabel?.(findAttribute(item)) ?? '',
  };
}

function convertAttributeSecondaryActionConfig(
  attributeSecondaryActionConfig: AttributeSecondaryActionConfig,
  findAttribute: (item: Item) => AttributiveElement,
): ItemSecondaryActionConfig {
  return {
    SecondaryActionButtonIcon: ({ item }) => {
      return (
        <attributeSecondaryActionConfig.SecondaryActionButtonIcon attribute={findAttribute(item)} />
      );
    },
    keepFocusedOnClick: attributeSecondaryActionConfig.keepFocusedOnClick,
    onClick: (item, event, onSubmit) => {
      attributeSecondaryActionConfig.onClick(findAttribute(item), event, onSubmit);
    },
  };
}

function convertDimensionSecondaryActionConfig(
  dimensionSecondaryActionConfig: DimensionSecondaryActionConfig,
  findDimension: (group: ItemsGroup) => Dimension,
): GroupSecondaryActionConfig {
  return {
    SecondaryActionButtonIcon: ({ group }) => {
      return (
        <dimensionSecondaryActionConfig.SecondaryActionButtonIcon
          dimension={findDimension(group)}
        />
      );
    },
    onClick: (group) => {
      dimensionSecondaryActionConfig.onClick(findDimension(group));
    },
  };
}

function getAttributiveElements(dimension: Dimension): AttributiveElement[] {
  const pureAttributes = dimension.attributes.filter(isRealAttribute);
  const dateDimensions = dimension.dimensions.filter(isDateDimension);
  return [...pureAttributes, ...dateDimensions].sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Returns a function that finds a dimension by its id.
 *
 * @param dimensions - The dimensions to search.
 * @returns The finder, which throws for a group no dimension has.
 */
function getDimensionFinder(dimensions: Dimension[]): (group: ItemsGroup) => Dimension {
  const dimensionMap = new Map(dimensions.map((dimension) => [dimension.name, dimension]));
  return (group) => {
    const dimension = dimensionMap.get(group.id);
    if (!dimension) {
      throw new TranslatableError('errors.dataBrowser.dimensionNotFound', {
        dimensionId: group.id,
      });
    }
    return dimension;
  };
}

/**
 * Returns a function that finds an attribute by its id.
 *
 * @param dimensions - The dimensions whose attributes to search.
 * @returns The finder, which throws for an item no attribute has.
 */
function getAttributeFinder(dimensions: Dimension[]): (item: Item) => AttributiveElement {
  const attributeMap = new Map(
    dimensions.flatMap(getAttributiveElements).map((attribute) => [attribute.id, attribute]),
  );
  return (item) => {
    const attribute = attributeMap.get(item.id);
    if (!attribute) {
      throw new TranslatableError('errors.dataBrowser.attributeNotFound', { attributeId: item.id });
    }
    return attribute;
  };
}

const LoadingContainer = styled.div`
  display: flex;
  justify-content: center;
`;

const NoResultsContainer = styled.div<Themable>`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  display: flex;
  justify-content: center;
`;

const NoResults = () => {
  const { t } = useTranslation();
  const { themeSettings } = useThemeContext();
  return (
    <NoResultsContainer theme={themeSettings}>{t('dataBrowser.noResults')}</NoResultsContainer>
  );
};
