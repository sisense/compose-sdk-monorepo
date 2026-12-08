import { CommonWidget } from '../common-widget';
import type { WidgetProps } from './types';

/**
 * Facade component that renders a widget within a dashboard based on the widget type.
 *
 * @example
 * ```tsx
 * import { measureFactory } from '@sisense/sdk-data';
 * import { Widget, WidgetProps } from '@sisense/sdk-ui';
 * import * as DM from './sample-ecommerce';
 *
 * const widgetProps: WidgetProps = {
 *   id: 'widget-1',
 *   widgetType: 'chart',
 *   chartType: 'indicator',
 *   dataOptions: { value: [measureFactory.sum(DM.Commerce.Cost)] },
 * };
 *
 * const CodeExample = () => <Widget {...widgetProps} />;
 *
 * export default CodeExample;
 * ```
 *
 * @param props - The widget's props; `widgetType` picks the widget to render.
 * @returns The widget.
 * @group Dashboards
 * @public
 */
export const Widget: React.FC<WidgetProps> = (props) => {
  return <CommonWidget key={props.id} {...props} />;
};
