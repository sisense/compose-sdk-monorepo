import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import type { ExpandedQueryModel, WidgetCodeParams, WidgetPropsConfig } from '../types.js';
import { isByIdWidgetCodeParams } from '../types.js';
import { toWidgetCodeById, toWidgetCodeClientSide } from './to-widget-code.js';
import { toWidgetPropsFromQuery } from './to-widget-props.js';

/**
 * Converts query model to widget props.
 *
 * @param queryModel - Expanded query model.
 * @param config - Widget props config.
 * @returns Widget props, or `undefined` when the query model is empty or cannot be translated.
 */
export const toWidgetProps = (
  queryModel: ExpandedQueryModel,
  config?: WidgetPropsConfig,
): WidgetProps | undefined => {
  return toWidgetPropsFromQuery(queryModel, config);
};

/**
 * Converts widget props to CSDK code.
 *
 * @param widgetCodeParams - Widget code params.
 * @returns CSDK code string.
 */
export const toWidgetCode = (widgetCodeParams: WidgetCodeParams): string => {
  if (isByIdWidgetCodeParams(widgetCodeParams)) {
    return toWidgetCodeById(widgetCodeParams);
  } else {
    return toWidgetCodeClientSide(widgetCodeParams);
  }
};
