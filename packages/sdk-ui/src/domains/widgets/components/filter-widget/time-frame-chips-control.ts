import type { Attribute } from '@sisense/sdk-data';

import { getFilterAttributeValueType } from '@/domains/filters/shared/filter-attribute-value-type.js';

import type { FilterWidgetFilterType } from './types';

/** What decides a filter widget's control. */
type FilterWidgetControlInput = {
  /** The widget's dimension. */
  attribute: Attribute;
  /** The widget's filter type. */
  filterType?: FilterWidgetFilterType;
  /** Whether the Time Frame is shown as chips. */
  showAsChips?: boolean;
};

/**
 * Whether a filter widget's control is the Time Frame shown as chips — the only control that can
 * outgrow the widget as its chips wrap or stack, and so the only one auto height applies to. The
 * Time Frame needs a date attribute: on any other the control is a members list.
 *
 * @param widget - The widget's attribute, filter type and chips setting.
 * @returns True for a Time Frame shown as chips on a date attribute.
 */
export const isTimeFrameChipsControl = (widget: FilterWidgetControlInput): boolean =>
  widget.filterType === 'period' &&
  widget.showAsChips === true &&
  getFilterAttributeValueType(widget.attribute) === 'datetime';
