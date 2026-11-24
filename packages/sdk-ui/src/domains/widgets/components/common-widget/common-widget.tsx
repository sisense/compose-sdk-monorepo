import { UnsupportedWidgetBox } from '@/domains/widgets/shared/unsupported-widget-box';
import { MenuProvider } from '@/infra/contexts/menu-provider/menu-provider';

import { ChartWidget } from '../chart-widget';
import { CustomWidget } from '../custom-widget';
import { FilterWidget } from '../filter-widget';
import { NarrativeWidget } from '../narrative-widget';
import { PivotTableWidget } from '../pivot-table-widget';
import { TextWidget } from '../text-widget';
import type { WidgetType } from '../widget/types';
import type { CommonWidgetProps } from './types';

/** The host of one widget family, taking the props of that family. */
type FamilyHost<T extends WidgetType> = React.ComponentType<
  Extract<CommonWidgetProps, { widgetType: T }>
>;

/**
 * The chart host of a dashboard widget, with widget-local highlight selection disabled: inside a
 * dashboard, selection is owned by cross-filtering.
 *
 * @param widgetProps - The chart widget props.
 * @returns The chart widget.
 */
const ChartFamilyHost: FamilyHost<'chart'> = (widgetProps) => (
  <ChartWidget {...widgetProps} highlightSelectionDisabled={true} />
);

/**
 * One host per widget family. Hosts are per family, not per widget type: a new chart type or a
 * new custom widget type needs no entry here.
 */
const FAMILY_HOSTS: { [T in WidgetType]: FamilyHost<T> } = {
  chart: ChartFamilyHost,
  pivot: PivotTableWidget,
  custom: CustomWidget,
  text: TextWidget,
  filter: FilterWidget,
  narrative: NarrativeWidget,
};

/**
 * Facade component that renders a widget within a dashboard based on the widget type.
 *
 * @param widgetProps - The widget props.
 * @returns The widget rendered by the host of its family, or the unsupported widget box when no
 * family matches.
 * @group Dashboards
 * @internal
 */
export const CommonWidget: React.FC<CommonWidgetProps> = (widgetProps) => {
  // Untyped callers can pass a widget type outside the union, including the name of an inherited
  // member such as `toString`, so only an own entry of the table answers the lookup. Widening the
  // host's props is sound here: it is only ever called with the props of the family that selected
  // it.
  const Host = (
    Object.prototype.hasOwnProperty.call(FAMILY_HOSTS, widgetProps.widgetType)
      ? FAMILY_HOSTS[widgetProps.widgetType]
      : undefined
  ) as React.ComponentType<CommonWidgetProps> | undefined;

  return (
    <MenuProvider onBeforeMenuOpen={widgetProps.onBeforeMenuOpen}>
      {Host ? (
        <Host {...widgetProps} />
      ) : (
        <UnsupportedWidgetBox widgetType={widgetProps.widgetType} />
      )}
    </MenuProvider>
  );
};
