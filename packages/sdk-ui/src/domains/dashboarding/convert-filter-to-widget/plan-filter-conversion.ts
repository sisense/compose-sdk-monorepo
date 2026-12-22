import {
  type CascadingFilterDto,
  type FilterDto,
  isCascadingFilterDto,
} from '@/infra/api/types/dashboard-dto';

import { classifyFilter } from './classify-filter';
import { asRecord, splitClause } from './filter-clause';
import type {
  DashboardFilterJaql,
  FilterClassification,
  FilterConversionOptions,
  FilterToWidgetPlan,
  PlannedDimensionJaql,
  PlannedWidget,
} from './types';

// The name the filter tile falls back to when the filter has no title: the column part of its path.
const nameFromDim = (dim: string): string => {
  const path = dim.replace(/^\[|\]$/g, '');
  const dot = path.indexOf('.');
  return dot < 0 ? path : path.slice(dot + 1);
};

// The dimension is named like the filter, which labels it in the widget. The filter's title is already
// the name the filter editor generated for its dimension and date level, or the one the user gave it.
const planDimension = (
  jaql: DashboardFilterJaql,
  { defaultDataSource }: FilterConversionOptions,
): PlannedDimensionJaql | undefined => {
  const datasource = jaql.datasource ?? defaultDataSource;
  if (!datasource) return undefined;

  const { dim, table, column, datatype, level, bucket, title } = jaql;

  return {
    dim,
    datatype,
    title: title || nameFromDim(dim),
    datasource,
    ...(table ? { table } : {}),
    ...(column ? { column } : {}),
    ...(level ? { level } : {}),
    ...(bucket ? { bucket } : {}),
  };
};

// The clause the filter holds after the conversion: its own selection, or include-all when the
// widget cannot hold it, with the background clause kept either way. The tile is collapsed, as the
// tile of a filter created for a new filter widget is.
const planLinkedFilterJaql = (
  jaql: DashboardFilterJaql,
  resetsToIncludeAll: boolean,
): DashboardFilterJaql => {
  // `isPrimary` and `instanceid` are left out on purpose: the plan carries them beside the JAQL.
  const { isPrimary, instanceid, ...kept } = jaql;
  const { foreground, background } = splitClause(jaql);
  return {
    ...kept,
    collapsed: true,
    filter: {
      ...(resetsToIncludeAll ? { all: true } : foreground),
      ...(background ? { filter: background } : {}),
    },
  };
};

const planWidget = (
  item: FilterDto,
  { widgetType, resetsToIncludeAll }: FilterClassification,
  options: FilterConversionOptions,
): PlannedWidget | undefined => {
  const { jaql } = item;
  const dimension = planDimension(jaql, options);
  if (!dimension) return undefined;

  const { foreground, background } = splitClause(jaql);
  const multiSelection =
    widgetType !== 'members' || resetsToIncludeAll || foreground.multiSelection !== false;
  const rankBy = widgetType === 'rank' ? asRecord(foreground.by) : undefined;

  return {
    dimension: { jaql: dimension },
    style: {
      filterType: widgetType,
      allowMultiselect: multiSelection,
      multiSelection,
      ...(rankBy ? { rankBy } : {}),
    },
    ...(background ? { dimensionFilter: { jaql: { ...dimension, filter: background } } } : {}),
    linkedFilter: {
      instanceid: item.instanceid,
      jaql: planLinkedFilterJaql(jaql, resetsToIncludeAll),
      locked: item.locked === true,
      isPrimary: false,
    },
  };
};

/**
 * Plans the conversion of a dashboard filter into a filter widget: the widget to create, the filter
 * it owns afterwards, and what the user has to confirm first.
 *
 * @param item - The dashboard filter in the plain-JSON shape the dashboard stores.
 * @param options - Host-supplied inputs: the default data source.
 * @returns The plan, or `null` when the option is not offered: a cascading filter, or one with no
 * dimension or data source to attach a widget to.
 * @sisenseInternal
 */
export function planFilterConversion(
  item: FilterDto | CascadingFilterDto,
  options: FilterConversionOptions = {},
): FilterToWidgetPlan | null {
  const classification = classifyFilter(item);
  if (!classification || isCascadingFilterDto(item)) return null;

  const widget = planWidget(item, classification, options);
  return widget ? { reasons: classification.reasons, widget } : null;
}
