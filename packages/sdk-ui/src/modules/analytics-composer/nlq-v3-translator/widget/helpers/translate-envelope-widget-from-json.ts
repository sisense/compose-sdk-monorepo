import omit from 'lodash-es/omit';

import type {
  DataSchemaContext,
  NlqTranslationInput,
  NlqTranslationOptions,
  NlqTranslationResult,
} from '../../../types.js';
import type { DataSourceJSON, WidgetConfigJSON } from '../../types.js';
import type { WidgetMeta } from './to-widget-props.js';

const WIDGET_ENVELOPE_OMIT_KEYS = [
  'widgetType',
  'id',
  'title',
  'description',
  'dataSource',
  'config',
  'highlightSelectionDisabled',
  'drilldownOptions',
] as const;

type WidgetEnvelopeJSON = {
  readonly id: string;
  readonly title?: string;
  readonly description?: string;
  readonly dataSource?: DataSourceJSON;
  readonly config?: WidgetConfigJSON;
  readonly highlightSelectionDisabled?: boolean;
};

/**
 * Strips widget envelope fields and delegates to a chart/pivot sub-translator,
 * then maps component props to widget props with metadata.
 *
 * The translation options travel to the sub-translator untouched, so a widget's chart or pivot
 * payload is translated against the same widget types as the widget itself.
 *
 * @param widgetJSON - The widget JSON, envelope fields included.
 * @param context - The data source the payload is translated against.
 * @param translate - The sub-translator of the payload, which takes the same options.
 * @param toWidgetProps - Builds the widget props from the component props and the envelope.
 * @param options - The widget types the JSON is translated against, passed to the sub-translator.
 * @returns The widget props, or the errors the sub-translator collected.
 */
export const translateEnvelopeWidgetFromJSON = <
  TWidgetJSON extends WidgetEnvelopeJSON,
  TPayload,
  TComponentProps,
  TWidgetProps,
>(
  widgetJSON: TWidgetJSON,
  context: DataSchemaContext,
  translate: (
    input: NlqTranslationInput<TPayload, DataSchemaContext>,
    options?: NlqTranslationOptions,
  ) => NlqTranslationResult<TComponentProps>,
  toWidgetProps: (props: TComponentProps, meta: WidgetMeta) => TWidgetProps,
  options?: NlqTranslationOptions,
): NlqTranslationResult<TWidgetProps> => {
  const { id, title, description, dataSource, config, highlightSelectionDisabled } = widgetJSON;
  const payload = omit(widgetJSON, WIDGET_ENVELOPE_OMIT_KEYS) as TPayload;
  const result = translate({ data: payload, context }, options);
  if (!result.success) {
    return result;
  }
  return {
    success: true,
    data: toWidgetProps(result.data, {
      id,
      title,
      description,
      dataSource,
      config,
      highlightSelectionDisabled,
    }),
  };
};
