import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { type TFunction } from '@sisense/sdk-common';
import type { Attribute, Column } from '@sisense/sdk-data';
import { MetadataTypes } from '@sisense/sdk-data';
import partition from 'lodash-es/partition';
import uniq from 'lodash-es/uniq';

import { SELECTION_TITLE_MAXIMUM_ITEMS } from '@/domains/dashboarding/common-filters/selection-utils';
import { MenuIds, MenuSectionIds } from '@/infra/contexts/menu-provider/menu-ids';
import type { OpenMenuFn } from '@/infra/contexts/menu-provider/types';
import { isSameAttribute } from '@/shared/utils/filters';
import type {
  DataPoint,
  DrilldownSelection,
  MenuItemSection,
  MenuPosition,
  StyledColumn,
} from '@/types.js';

import { DrilldownBreadcrumbs } from '../components/drilldown-breadcrumbs/drilldown-breadcrumbs.js';
import '../drilldown.scss';
import type { Hierarchy } from '../hierarchy-model';
import { getDisplayMemberNameFromDataPoint, useDrilldownCore } from './use-drilldown-core.js';

type UseDrilldownParams = {
  initialDimension: Column | StyledColumn;
  initialDrilldownSelections?: DrilldownSelection[];
  /**
   * Todo: make it optional when we will have a public `MenuProvider`.
   * Without provided function, it should open internal menu with the help of `useMenu` hook.
   */
  openMenu: OpenMenuFn;
  onDrilldownSelectionsChange?: (selections: DrilldownSelection[]) => void;
};

/**
 * Adds drilldown to a widget: holds the drilldown selections and provides the drilldown filters,
 * the current drilldown dimension, the breadcrumbs element and a function that opens the drilldown
 * context menu for selected data points.
 *
 * @param params - The initial dimension, the initial drilldown selections, the function that opens
 *   the menu and the callback for selection changes.
 * @returns The drilldown dimension, selections and filters, the breadcrumbs element and the
 *   function that opens the drilldown menu.
 */
export const useDrilldown = (params: UseDrilldownParams) => {
  const { initialDimension, initialDrilldownSelections, openMenu, onDrilldownSelectionsChange } =
    params;
  const { t: translate } = useTranslation();

  const {
    drilldownFilters,
    drilldownFiltersDisplayValues,
    drilldownDimension,
    drilldownSelections,
    selectDrilldown,
    sliceDrilldownSelections,
    clearDrilldownSelections,
  } = useDrilldownCore({
    initialDimension,
    initialDrilldownSelections,
    onDrilldownSelectionsChange,
  });

  const openDrilldownMenu = useCallback(
    (
      position: MenuPosition,
      points: DataPoint[],
      availableDrilldownPaths: (Attribute | Hierarchy)[] = [],
      onSelect?: (nextDimension: Attribute, hierarchy?: Hierarchy) => void,
    ) => {
      const drilldownMenuSection = getDrilldownMenuItems(
        availableDrilldownPaths,
        drilldownDimension,
        (nextDimension: Attribute, hierarchy?: Hierarchy) => {
          onSelect?.(nextDimension, hierarchy);
          selectDrilldown(points, nextDimension, hierarchy);
        },
        translate,
      );

      const menuItems = [
        getSelectionTitleMenuItem(points, drilldownDimension),
        ...(drilldownMenuSection ? [drilldownMenuSection] : []),
      ];

      openMenu({ id: MenuIds.WIDGET_POINTS_DRILLDOWN, position, itemSections: menuItems });
    },
    [drilldownDimension, translate, selectDrilldown, openMenu],
  );

  const breadcrumbs = useMemo(() => {
    return (
      drilldownDimension && (
        <DrilldownBreadcrumbs
          filtersDisplayValues={drilldownFiltersDisplayValues}
          currentDimension={drilldownDimension}
          clearDrilldownSelections={clearDrilldownSelections}
          sliceDrilldownSelections={sliceDrilldownSelections}
        />
      )
    );
  }, [
    clearDrilldownSelections,
    drilldownDimension,
    drilldownFiltersDisplayValues,
    sliceDrilldownSelections,
  ]);

  return {
    drilldownDimension,
    drilldownSelections,
    drilldownFilters,
    breadcrumbs,
    openDrilldownMenu,
  };
};

/**
 * @param points - The selected data points.
 * @param drilldownDimension - The current drilldown dimension.
 * @returns The menu section whose title lists the selected members, or names the drilldown
 *   dimension when more members are selected than fit in the title.
 * @internal
 */
export function getSelectionTitleMenuItem(
  points: DataPoint[],
  drilldownDimension: Attribute,
): MenuItemSection {
  const selectionNames = uniq(
    points.map(getDisplayMemberNameFromDataPoint).filter((name) => !!name),
  );

  if (selectionNames.length > SELECTION_TITLE_MAXIMUM_ITEMS) {
    return {
      id: MenuSectionIds.DRILLDOWN_CHART_POINTS_SELECTION,
      sectionTitle: drilldownDimension.name,
    };
  }

  return {
    id: MenuSectionIds.DRILLDOWN_CHART_POINTS_SELECTION,
    sectionTitle: selectionNames.join(', '),
  };
}

function getHierarchyLevelMenuItemOffset(index: number) {
  const MENU_ITEM_DEFAUT_PADDING_LEFT = 30;
  const NESTED_MENU_ITEM_OFFSET_LEFT = 12;

  return MENU_ITEM_DEFAUT_PADDING_LEFT + NESTED_MENU_ITEM_OFFSET_LEFT * index;
}

/**
 * @param availableDrilldownPaths - The drilldown paths (attributes or hierarchies) still available.
 * @param drilldownDimension - The current drilldown dimension; its hierarchy levels are disabled.
 * @param selectFn - The function called with the dimension (and hierarchy) a menu item selects.
 * @param translate - The translation function, used for the section title.
 * @returns The menu section with the drilldown directions, or `null` when there are none.
 * @internal
 */
export function getDrilldownMenuItems(
  availableDrilldownPaths: (Attribute | Hierarchy)[],
  drilldownDimension: Attribute,
  selectFn: (nextDimension: Attribute, hierarchy?: Hierarchy) => void,
  translate: TFunction,
): MenuItemSection | null {
  const [availableDrilldownDimensions, availableDrilldownHierarchies] = partition<
    Attribute | Hierarchy,
    Attribute
  >(availableDrilldownPaths, MetadataTypes.isAttribute.bind(MetadataTypes));
  const drilldownDimensionsMenuItems = availableDrilldownDimensions.map((nextDimension) => ({
    caption: nextDimension.name,
    onClick: () => selectFn(nextDimension),
  }));
  const drilldownHierarchiesMenuItems = availableDrilldownHierarchies.map((hierarchy) => {
    return {
      caption: hierarchy.title,
      subItems: [
        {
          items: hierarchy.levels.map((level, index) => ({
            caption: level.name,
            class: index === 0 ? '' : 'csdk-drilldown-hierarchy-nested-menu-item',
            style: {
              paddingLeft: `${getHierarchyLevelMenuItemOffset(index)}px`,
            },
            disabled: isSameAttribute(level, drilldownDimension),
            onClick: () => selectFn(level, hierarchy),
          })),
        },
      ],
    };
  });

  const items = [...drilldownHierarchiesMenuItems, ...drilldownDimensionsMenuItems];
  if (items.length === 0) {
    return null;
  }

  return {
    id: MenuSectionIds.DRILLDOWN_DRILL_DIRECTIONS,
    sectionTitle: translate('drilldown.drillMenuItem'),
    items,
  };
}
