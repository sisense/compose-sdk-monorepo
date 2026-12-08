import type { WidgetsOptions } from '@/domains/dashboarding/dashboard-model/types.js';
import { withoutSavedPanelsInAll } from '@/domains/dashboarding/dashboard-model/without-saved-panels.js';

import type { NlqTranslationError } from '../../../types.js';
import type {
  JumpToDashboardConfigJSON,
  SpecificWidgetOptionsJSON,
  WidgetsOptionsJSON,
} from '../../types.js';
import { translateJtdConfigToJSON } from './translate-jtd-config.js';

/**
 * Extracts JSON-serializable widget options from dashboard `widgetsOptions`, with the errors of
 * the widgets whose options could not be written.
 *
 * `filtersOptions` and `partialDtoOptions` are copied; `jtdConfig` is written as
 * {@link JumpToDashboardConfigJSON} and left out, with its errors, when it cannot be. The saved
 * panels snapshot is a persistence detail and stays out of the JSON.
 *
 * A filter widget's link to its dashboard filters (`filterWidgetOptions`, filter guids) is written
 * as indexes into the dashboard JSON `filters` when `filterIndexByGuid` is given; a link to a
 * filter the JSON does not hold is written as `null`, and a link with no index at all is left out.
 *
 * @param widgetsOptions - Dashboard widget options map.
 * @param filterIndexByGuid - The index of each written dashboard filter in the JSON, by its guid.
 * @returns Widget options safe for NLQ JSON (`undefined` when empty), and the errors by widget id.
 */
export function translateWidgetsOptionsToPartialJSON(
  widgetsOptions: WidgetsOptions,
  filterIndexByGuid?: ReadonlyMap<string, number>,
): {
  data: WidgetsOptionsJSON | undefined;
  errors: Record<string, NlqTranslationError[]>;
} {
  const result: WidgetsOptionsJSON = {};
  const errors: Record<string, NlqTranslationError[]> = {};

  for (const [widgetId, options] of Object.entries(withoutSavedPanelsInAll(widgetsOptions))) {
    const jsonOptions: SpecificWidgetOptionsJSON = {};
    if (options.filtersOptions !== undefined) {
      jsonOptions.filtersOptions = options.filtersOptions;
    }
    if (options.jtdConfig !== undefined) {
      const jtdResult = translateJtdConfigToJSON(options.jtdConfig);
      if (jtdResult.success) jsonOptions.jtdConfig = jtdResult.data;
      else errors[widgetId] = jtdResult.errors;
    }
    if (options.partialDtoOptions !== undefined) {
      jsonOptions.partialDtoOptions = options.partialDtoOptions;
    }
    const links = options.filterWidgetOptions;
    if (links && filterIndexByGuid) {
      const filterIndexes = (links.filterIds ?? [links.filterId]).map((guid) =>
        guid ? filterIndexByGuid.get(guid) ?? null : null,
      );
      if (filterIndexes.some((index) => index !== null)) {
        jsonOptions.filterWidgetOptions = { filterIndexes };
      }
    }
    if (Object.keys(jsonOptions).length > 0) {
      result[widgetId] = jsonOptions;
    }
  }

  return { data: Object.keys(result).length > 0 ? result : undefined, errors };
}

/**
 * Extracts JSON-serializable widget options from dashboard `widgetsOptions`
 * ({@link translateWidgetsOptionsToPartialJSON} without its errors).
 *
 * @param widgetsOptions - Dashboard widget options map.
 * @param filterIndexByGuid - The index of each written dashboard filter in the JSON, by its guid.
 * @returns Widget options safe for NLQ JSON, or `undefined` when empty.
 */
export function translateWidgetsOptionsToJSON(
  widgetsOptions: WidgetsOptions,
  filterIndexByGuid?: ReadonlyMap<string, number>,
): WidgetsOptionsJSON | undefined {
  return translateWidgetsOptionsToPartialJSON(widgetsOptions, filterIndexByGuid).data;
}
