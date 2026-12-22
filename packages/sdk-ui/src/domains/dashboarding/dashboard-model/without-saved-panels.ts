// Kept apart from `with-saved-panels.ts`, with type-only imports: code generation and the NLQ
// translator (the `analytics-composer/node` entry) use these helpers, and the overlay's imports
// would pull the widget registry and colour utilities into that entry.
import type { SpecificWidgetOptions, WidgetsOptions } from './types.js';

type PartialDtoOptions = NonNullable<SpecificWidgetOptions['partialDtoOptions']>;

/**
 * Widget options `T` without the saved panels snapshot (`partialDtoOptions.panels`, `type`,
 * `metadata` and `filters`).
 */
type WithoutSavedPanels<T> = Omit<T, 'partialDtoOptions'> & {
  partialDtoOptions?: Omit<PartialDtoOptions, 'panels' | 'type' | 'metadata' | 'filters'>;
};

/**
 * Removes the saved panels snapshot (`panels`, the `type` it belongs to, the saved
 * `metadata` and `filters`) from a widget's options, for output that is not written back to Fusion (generated
 * code, dashboard JSON). A `partialDtoOptions` left empty is dropped too.
 *
 * @param options - The widget's dashboard-level options.
 * @returns The options without `partialDtoOptions.panels`, `type`, `metadata` and `filters`.
 */
export function withoutSavedPanels<T extends Pick<SpecificWidgetOptions, 'partialDtoOptions'>>(
  options: T,
): WithoutSavedPanels<T> {
  if (!options.partialDtoOptions) return options;
  const { panels, type, metadata, filters, ...partialDtoOptions } = options.partialDtoOptions;
  if ([panels, type, metadata, filters].every((value) => value === undefined)) return options;
  if (Object.keys(partialDtoOptions).length > 0) return { ...options, partialDtoOptions };
  const { partialDtoOptions: emptied, ...rest } = options;
  void emptied;
  return rest;
}

/**
 * Removes the saved panels snapshot from every widget's options (see
 * {@link withoutSavedPanels}) and drops the widgets left with no options.
 *
 * @param widgetsOptions - The dashboard's widget options.
 * @returns The widget options without snapshots or empty entries.
 */
export function withoutSavedPanelsInAll(widgetsOptions: WidgetsOptions): WidgetsOptions {
  return Object.fromEntries(
    Object.entries(widgetsOptions)
      .map(([widgetId, options]) => [widgetId, withoutSavedPanels(options)] as const)
      .filter(([, options]) => Object.keys(options).length > 0),
  );
}
