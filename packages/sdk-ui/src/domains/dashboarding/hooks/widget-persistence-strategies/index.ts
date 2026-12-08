import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import { chartPersistenceStrategy } from './chart-persistence-strategy';
import { customPersistenceStrategy } from './custom-persistence-strategy';
import { filterPersistenceStrategy } from './filter-persistence-strategy';
import type { WidgetPersistenceStrategies, WidgetPersistenceStrategy } from './types';

export type {
  LooseWidgetDelta,
  WidgetPersistenceStrategies,
  WidgetPersistenceStrategy,
} from './types';

/**
 * Persistence strategies by widget family. Partial by design: pivot, text and narrative widgets
 * persist nothing through this channel, so they have no entry. Keyed by family, never by
 * widget type: per-type differences are props checks inside a strategy.
 */
export const WIDGET_PERSISTENCE_STRATEGIES: WidgetPersistenceStrategies = {
  chart: chartPersistenceStrategy,
  custom: customPersistenceStrategy,
  filter: filterPersistenceStrategy,
};

/**
 * Resolves the persistence strategy of a widget from its family.
 *
 * The family is `widgetProps.widgetType`. For every valid widget it equals
 * `familyOfKey(widgetKeyOf(widgetProps))`, but reading it from props needs no registry and no
 * metadata lookup, and does not throw: a chart type with no manifest gets the chart strategy, an
 * unregistered plugin (`widgetType: 'custom'`) the custom strategy, and props without a widget type
 * (untyped callers) none.
 *
 * @param widget - The widget props.
 * @param strategies - The strategies by family.
 * @returns The family's strategy, or `undefined` when the family persists nothing.
 */
export const persistenceStrategyOf = (
  widget: WidgetProps,
  strategies: WidgetPersistenceStrategies = WIDGET_PERSISTENCE_STRATEGIES,
): WidgetPersistenceStrategy | undefined => {
  const family = widget.widgetType;
  if (!Object.prototype.hasOwnProperty.call(strategies, family)) return undefined;
  // TypeScript cannot correlate the family key with the props type of the strategy it selects
  // (`strategies[family]` is a union of strategies, each taking its own family's props). The
  // strategy stored under `family` takes exactly the props whose `widgetType` is `family`, which
  // is the widget passed here, so widening it to `WidgetProps` is safe.
  return strategies[family] as WidgetPersistenceStrategy | undefined;
};
