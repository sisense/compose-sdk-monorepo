import type { ChartType } from '@/types';

import type {
  CsdkPluginWidgetType,
  FusionPluginWidgetType,
} from '../components/widget-by-id/types';

/**
 * Key of a built-in widget type: one per chart type plus the non-chart widget types.
 * Plugins are not built-ins; the widget type family is `WidgetType`.
 *
 * @sisenseInternal
 */
export type BuiltInWidgetKey = ChartType | 'pivot' | 'text' | 'filter' | 'narrative';

/**
 * Events a widget emits to its host.
 *
 * @sisenseInternal
 */
export type WidgetInteraction =
  | 'widgetClick'
  | 'dataPointClick'
  | 'dataPointContextMenu'
  | 'dataPointsSelect';

/**
 * Declared abilities of a widget type: what the widget is and what it does.
 *
 * Every field is set, for built-in types and plugins alike.
 *
 * @sisenseInternal
 */
export interface WidgetAbilities {
  /**
   * What data the widget works with: none, the members of an attribute (filter widgets) or the
   * result of a query.
   */
  readonly data: 'none' | 'members' | 'query';
  /** Events the widget emits to the host. */
  readonly interactions: readonly WidgetInteraction[];
  /** Renders dashboard selections as highlights; when `false`, they filter its data instead. */
  readonly highlights: boolean;
  /** Accepts drilled data options from the host ("drill into"). */
  readonly drilldown: boolean;
  /** A copy of the widget is meaningful, so the host may offer "Duplicate". */
  readonly duplicable: boolean;
  /** The widget's title can be renamed in place. */
  readonly editableTitle: boolean;
  /** Offers the chart-table toggle: the widget's data can be shown as a table instead. */
  readonly tableView: boolean;
  /**
   * Calls the host's `onReady` callback when it has finished rendering, so a host that waits for
   * its widgets (for a screenshot or an export) can wait for this one. When `false` the widget
   * never calls it, and a host that waited would wait forever.
   *
   * The signal is terminal, not exclusive: a failure the widget does not render itself reaches
   * the host's `onError` instead, and no `onReady` follows it. A host waits for whichever of the
   * two comes first.
   */
  readonly signalsReady: boolean;
  /** Layout facts of the widget. */
  readonly layout: {
    /** Offers the "auto height" style option (the user still switches it on). */
    readonly autoHeight: boolean;
    /** Default size of the widget body, without the header. */
    readonly defaultSize: { readonly width: number; readonly height: number };
  };
}

/**
 * An SDK-shipped widget that travels as a Fusion plugin widget DTO (for example the Tabber).
 */
export interface OfficialPluginWidgetDescriptor {
  /** Custom widget type used in Compose SDK (`customWidgetType`). */
  readonly csdkType: CsdkPluginWidgetType;
  /** Plugin widget type used in the Fusion widget DTO. */
  readonly fusionType: FusionPluginWidgetType;
}
