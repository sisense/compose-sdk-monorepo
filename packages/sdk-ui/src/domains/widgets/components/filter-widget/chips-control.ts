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
 * Whether a filter widget's control is the Time Frame shown as chips. The Time Frame needs a date
 * attribute: on any other the control is a members list. See {@link isChipsControl} for every
 * control drawn as chips.
 *
 * @param widget - The widget's attribute, filter type and chips setting.
 * @returns True for a Time Frame shown as chips on a date attribute.
 */
export const isTimeFrameChipsControl = (widget: FilterWidgetControlInput): boolean =>
  widget.filterType === 'period' &&
  widget.showAsChips === true &&
  getFilterAttributeValueType(widget.attribute) === 'datetime';

/**
 * Whether a filter widget's control is drawn as chips: the Time Frame shown as chips on a date
 * attribute, or the value chips (`'chips'`) on a text or numeric one — a date attribute shows the
 * List there. Chips are the controls that can outgrow the widget as they wrap or stack, and so the
 * ones auto height applies to.
 *
 * @param widget - The widget's attribute, filter type and chips setting.
 * @returns True for a control drawn as chips.
 */
export const isChipsControl = (widget: FilterWidgetControlInput): boolean =>
  isTimeFrameChipsControl(widget) ||
  (widget.filterType === 'chips' && getFilterAttributeValueType(widget.attribute) !== 'datetime');
