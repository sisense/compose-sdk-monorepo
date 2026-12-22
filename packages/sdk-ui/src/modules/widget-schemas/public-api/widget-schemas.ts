/**
 * Widget schema API exports.
 *
 * Such APIs are for in-company usage only. They may change for in-company needs and are not part
 * of the public contract.
 */

export { getDataOptionsJsonSchema } from '../data-options-schema';
export type { DataOptionsItemKind } from '../item-schemas';
export { getDataOptionsItemJsonSchema } from '../item-schemas';
export { loadStyleOptionsJsonSchema } from '../style-schema-loader';

// Every SDK type the entry's functions reach is exported here too, except the public ones
// (`DataPanelInput`, `ChartType`, `WidgetType`): they are released from `@sisense/sdk-ui` only, as
// one declaration cannot be both public and in-company. The one type that is neither is
// `JSONSchema7Definition`, the type of the values inside a schema's `properties`, `definitions`
// and `allOf`: it belongs to `@types/json-schema`, which this package depends on directly, so a
// host that names it imports it from there.
export type {
  BuiltInWidgetKey,
  WidgetAbilities,
  WidgetInteraction,
} from '@/domains/widgets/widget-identity/types';
export type { CustomWidgetKey, WidgetKey } from '@/domains/widgets/widget-identity/widget-key';
export type { Condition } from '@/domains/widgets/widget-metadata/condition';
export type {
  DataPanelColoringMode,
  DataPanelConfig,
  DataPanelItemCapability,
  JsonSchema,
  VisualizationSkeletonVariant,
  WidgetMetadata,
} from '@/domains/widgets/widget-metadata/types';
export type {
  FusionPluginWidgetType,
  FusionWidgetType,
  NarrativeWidgetType,
} from '@/domains/widgets/components/widget-by-id/types';
