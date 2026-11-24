import { isChipsControl } from './chips-control';
import type { FilterWidgetDimension, FilterWidgetProps } from './types';

type DimensionSource = Pick<
  FilterWidgetProps,
  | 'dimensions'
  | 'attribute'
  | 'filter'
  | 'filterType'
  | 'isMultiselect'
  | 'timeFrames'
  | 'showAsChips'
  | 'rankBy'
  | 'excludedDateLevels'
>;

/**
 * Whether a filter widget holds several dimensions — a `dimensions` list, even of one.
 *
 * @param props - The filter widget's props.
 * @returns True when the widget renders its `dimensions` as a row of labelled filters.
 */
export function isMultiDimensionFilterWidget(
  props: Pick<FilterWidgetProps, 'dimensions'>,
): props is Pick<FilterWidgetProps, 'dimensions'> & { dimensions: FilterWidgetDimension[] } {
  return Array.isArray(props.dimensions) && props.dimensions.length > 0;
}

/**
 * The dimensions a filter widget filters, in order: its `dimensions`, or the one its top-level
 * props describe. Every consumer that resolves, links or excludes per dimension reads them here,
 * so one widget shape cannot be handled differently from the other.
 *
 * @param props - The filter widget's props.
 * @returns The widget's dimensions; one for a widget without `dimensions`.
 */
export function getFilterWidgetDimensions(props: DimensionSource): FilterWidgetDimension[] {
  if (isMultiDimensionFilterWidget(props)) return props.dimensions;
  return [
    {
      attribute: props.attribute,
      filter: props.filter,
      filterType: props.filterType,
      isMultiselect: props.isMultiselect,
      timeFrames: props.timeFrames,
      showAsChips: props.showAsChips,
      rankBy: props.rankBy,
      excludedDateLevels: props.excludedDateLevels,
    },
  ];
}

/**
 * Applies a change to one dimension of a filter widget: an entry of `dimensions`, or the
 * top-level props of a widget without them. The first dimension of a multi-dimension widget is
 * mirrored onto the top-level `attribute`, which stays the widget's identity for hosts that read
 * only that.
 *
 * @param props - The filter widget's props.
 * @param index - The dimension's place.
 * @param patch - What changes.
 * @returns The changed props; the same object when `index` names no dimension.
 */
export function withFilterWidgetDimension<P extends DimensionSource>(
  props: P,
  index: number,
  patch: Partial<FilterWidgetDimension>,
): P {
  if (!isMultiDimensionFilterWidget(props)) {
    return index === 0 ? { ...props, ...patch } : props;
  }
  const { dimensions } = props;
  if (index < 0 || index >= dimensions.length) return props;
  const next = dimensions.map((dimension, i) =>
    i === index ? { ...dimension, ...patch } : dimension,
  );
  return {
    ...props,
    dimensions: next,
    ...(index === 0 && patch.attribute ? { attribute: patch.attribute } : {}),
  };
}

/** How a filter takes room in the row: a fixed-width field, a shrinking range, or chips. */
export type FilterWidgetRowItemKind = 'field' | 'range' | 'chips';

/**
 * How a dimension's filter takes room in a multi-dimension row: a dropdown is a fixed field, a
 * range is wider and shrinks with the widget, chips take what their values need.
 *
 * @param dimension - The dimension.
 * @returns The filter's kind of room.
 */
export function getFilterWidgetRowItemKind(
  dimension: FilterWidgetDimension,
): FilterWidgetRowItemKind {
  if (
    isChipsControl({
      attribute: dimension.attribute,
      filterType: dimension.filterType,
      showAsChips: dimension.showAsChips,
    })
  ) {
    return 'chips';
  }
  return dimension.filterType === 'range' ? 'range' : 'field';
}
