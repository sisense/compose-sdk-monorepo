import type {
  Attribute,
  BackgroundFilterJaql,
  BaseFilterJaql,
  CascadingFilter,
  ConditionFilterJaql,
  ExcludeMembersFilterJaql,
  Filter,
  FilterJaql,
  IncludeMembersFilterJaql,
  MembersFilter,
  RankingFilter,
  TurnOffMembersFilterJaql,
} from '@sisense/sdk-data';
import {
  DimensionalBaseMeasure,
  getColumnNameFromAttribute,
  getTableNameFromAttribute,
  isCascadingFilter,
  isMembersFilter,
  isRankingFilter,
  MetadataTypes,
} from '@sisense/sdk-data';

import {
  MAX_ROW_HEIGHT,
  MIN_COLUMN_WIDTH,
  MIN_ROW_HEIGHT,
} from '@/domains/dashboarding/components/editable-layout/const';
import type { WidgetsPanelLayout } from '@/domains/dashboarding/types';
import type { CascadingFilterDto, FilterDto, LayoutDto } from '@/infra/api/types/dashboard-dto';

/**
 * Translates a {@link Filter} to a {@link FilterDto}.
 * @param filter - The filter to translate.
 * @returns FilterDto.
 */
export function filterToFilterDto(filter: Filter): FilterDto | CascadingFilterDto {
  return isCascadingFilter(filter)
    ? cascadingFilterToFilterDto(filter)
    : regularFilterToFilterDto(filter);
}

function regularFilterToFilterDto(filter: Filter): FilterDto {
  if (isMembersFilter(filter)) {
    return membersFilterToDto(filter);
  } else if (isRankingFilter(filter)) {
    return rankingFilterToDto(filter);
  }
  return getFilterBaseDto(filter);
}

function cascadingFilterToFilterDto(filter: CascadingFilter): CascadingFilterDto {
  return {
    isCascading: true,
    instanceid: filter.config.guid,
    disabled: filter.config.disabled,
    locked: filter.config.locked,
    levels: filter.filters.map((f) => {
      const levelFilterDto = regularFilterToFilterDto(f);
      return {
        ...levelFilterDto.jaql,
        instanceid: levelFilterDto.instanceid,
      };
    }),
  };
}

/**
 * Gets the `table` and `column` a filter JAQL refers to. A calculated dimension has a formula, not
 * a column, and a pass-through filter may have no expression: both get none, as Fusion stores them.
 *
 * @param attribute - The filter attribute.
 * @returns The `table` and `column`, or an empty object.
 */
function getColumnReference(attribute: Attribute): { table?: string; column?: string } {
  if (MetadataTypes.isCalculatedAttribute(attribute) || typeof attribute.expression !== 'string') {
    return {};
  }
  return {
    table: getTableNameFromAttribute(attribute),
    column: getColumnNameFromAttribute(attribute),
  };
}

function getFilterBaseDto(filter: Filter): FilterDto {
  const {
    config: { disabled, collapsed },
  } = filter;
  const filterJaql: FilterJaql = Object.assign(Object.create(filter), {
    config: { ...filter.config, disabled: false },
  }).jaql(true);

  return {
    jaql: {
      ...filterJaql,
      ...getColumnReference(filter.attribute),
      // Fusion keeps the filter tile expand state in the JAQL
      ...(collapsed !== undefined && { collapsed }),
    },
    disabled,
    locked: filter.config.locked,
    instanceid: filter.config.guid,
    isCascading: false,
  };
}

const isExcludeMembersJaql = (clause: unknown): clause is ExcludeMembersFilterJaql =>
  typeof clause === 'object' && clause !== null && 'exclude' in clause;

// The query form of an exclude filter with a background filter is an `and` that opens with the
// selection; without one the selection is the clause itself.
const findExcludeSelection = (clause: unknown): ExcludeMembersFilterJaql | undefined => {
  const [first] =
    typeof clause === 'object' && clause !== null && 'and' in clause && Array.isArray(clause.and)
      ? clause.and
      : [clause];
  return isExcludeMembersJaql(first) ? first : undefined;
};

function membersFilterToDto(filter: MembersFilter) {
  const filterDto = getFilterBaseDto(filter);

  // Select-all (empty exclusions) must round-trip as Fusion `{ all: true }`,
  // not `{ exclude: { members: [] } }`
  // from MembersFilter.filterJaql().
  if (filter.config.excludeMembers && filter.members.length === 0) {
    filterDto.jaql.filter = {
      all: true,
      multiSelection: filter.config.enableMultiSelection,
    };

    if (filter.config.backgroundFilter) {
      setInnerFilter(
        filterDto.jaql,
        regularFilterToFilterDto(filter.config.backgroundFilter).jaql.filter,
      );
    }

    // Same turned-off nested exclude as the normal path — deactivated members
    // must survive select-all round-trips.
    if (filter.config.deactivatedMembers.length > 0) {
      setInnerFilter(filterDto.jaql, {
        exclude: { members: filter.config.deactivatedMembers },
        turnedOff: true,
      });
    }

    return filterDto;
  }

  (filterDto.jaql.filter as IncludeMembersFilterJaql).multiSelection =
    filter.config.enableMultiSelection;

  // Current implementation of MembersFilter missing original order of members
  if (filter.config.deactivatedMembers.length > 0) {
    if (filter.config.excludeMembers) {
      const selection = findExcludeSelection(filterDto.jaql.filter);
      if (selection) {
        selection.exclude.members = [...filter.members, ...filter.config.deactivatedMembers];
      }
    } else {
      (filterDto.jaql.filter as IncludeMembersFilterJaql).members = [
        ...filter.members,
        ...filter.config.deactivatedMembers,
      ];
    }
  }

  if (filter.config.backgroundFilter) {
    setInnerFilter(
      filterDto.jaql,
      regularFilterToFilterDto(filter.config.backgroundFilter).jaql.filter,
    );
  }

  if (filter.config.deactivatedMembers.length > 0) {
    setInnerFilter(filterDto.jaql, {
      exclude: { members: filter.config.deactivatedMembers },
      turnedOff: true,
    });
  }

  return filterDto;
}

function rankingFilterToDto(filter: RankingFilter): FilterDto {
  const filterDto = getFilterBaseDto(filter);

  // In case of formula we still have messing table and column names in context, but this not break filter
  if (filter.measure instanceof DimensionalBaseMeasure) {
    const resultFilter = filterDto.jaql.filter as ConditionFilterJaql;
    const { by } = resultFilter;
    if (!by) {
      throw new Error('Ranking filter JAQL has no "by" measure to set the table and column on');
    }
    by.table = getTableNameFromAttribute(filter.measure.attribute);
    by.column = getColumnNameFromAttribute(filter.measure.attribute);

    resultFilter.rankingMessage = filter.measure.name;
  }

  return filterDto;
}

/**
 * Recursively sets the inner filter of a parent filter: walks down the chain of nested
 * `filter` fields and attaches `innerFilter` to the innermost one. Mutates `parentFilter`.
 * @param parentFilter - The parent filter.
 * @param innerFilter - The inner filter.
 * @returns Nothing; the parent filter is changed in place.
 */
function setInnerFilter(
  parentFilter: FilterJaql,
  innerFilter: BaseFilterJaql | BackgroundFilterJaql | TurnOffMembersFilterJaql,
): void {
  if (parentFilter.filter) {
    return setInnerFilter(parentFilter.filter as FilterJaql, innerFilter);
  } else {
    parentFilter.filter = innerFilter;
  }
}

/**
 * Translates a widgets panel layout to the Fusion layout DTO. Every cell becomes a subcell with a
 * single element; unset sizes fall back to defaults (height `500px`, max width 2048, and the
 * shared min/max row and column bounds).
 * @param layout - The widgets panel layout to translate.
 * @returns The Fusion layout DTO.
 */
export function layoutToLayoutDto(layout: WidgetsPanelLayout): LayoutDto {
  const DEFAULT_HEIGHT = '500px';
  return {
    columns: layout.columns.map((column) => ({
      width: column.widthPercentage,
      cells: column.rows.map((row) => ({
        subcells: row.cells.map((cell) => ({
          width: cell.widthPercentage,
          elements: [
            {
              widgetid: cell.widgetId,
              height: cell.height ?? DEFAULT_HEIGHT,
              minWidth: cell.minWidth ?? MIN_COLUMN_WIDTH,
              maxWidth: cell.maxWidth ?? 2048,
              minHeight: cell.minHeight ?? MIN_ROW_HEIGHT,
              maxHeight: cell.maxHeight ?? MAX_ROW_HEIGHT,
            },
          ],
        })),
      })),
    })),
  };
}
