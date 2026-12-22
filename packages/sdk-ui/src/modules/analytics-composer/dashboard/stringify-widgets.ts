import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import type { TemplateKeyMapByWidgetType, UiFramework } from '../types.js';
import { getWidgetCode } from '../widget/to-widget-code.js';

/**
 * Stringifies dashboard widgets as an array of widget props code.
 *
 * @param widgets - The widget props.
 * @param uiFramework - The UI framework for the generated code.
 * @returns The code of the widget array.
 */
export const stringifyWidgets = (widgets: WidgetProps[], uiFramework: UiFramework): string => {
  const templateKeyMap: TemplateKeyMapByWidgetType = {
    chart: 'chartWidgetPropsTmpl',
    pivot: 'pivotTableWidgetPropsTmpl',
  };
  return `[${widgets
    .map((widgetProps) => getWidgetCode(widgetProps, uiFramework, templateKeyMap))
    .join(',\n')}]`;
};
