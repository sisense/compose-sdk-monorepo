import type { CascadingFilter, Filter } from '@sisense/sdk-data';
import type { DeepRequired } from 'ts-essentials';

import type { DataPointEntry } from '@/types';

/**
 * Common filters apply mode.
 *
 * @public
 */
export enum CommonFiltersApplyMode {
  HIGHLIGHT = 'highlight',
  FILTER = 'filter',
}

/**
 * Options for common filters defined at the dashboard level to be applied to certain widgets.
 *
 * @public
 */
export type CommonFiltersOptions = {
  /**
   * Apply mode for common filters: 'highlight' or 'filter'.
   */
  applyMode?: `${CommonFiltersApplyMode}`;
  /**
   * Boolean flag whether widget interactions – for example, selection of bars on a bar chart –
   * should affect common filters.
   *
   * If not specified, the default value is `true`.
   */
  shouldAffectFilters?: boolean;
  /**
   * Filters to ignore when applying common filters.
   */
  ignoreFilters?: FiltersIgnoringRules;
  /**
   * Boolean flag whether to apply all background filters as slice filters ignoring "disabled" state and "ignoreFilters" rules.
   *
   * If not specified, the default value is `true`.
   */
  forceApplyBackgroundFilters?: boolean;
};

/**
 * Filters ignoring rules.
 *
 * @public
 */
export type FiltersIgnoringRules = {
  /**
   * Boolean flag whether to ignore all filters.
   *
   * If not specified, the default value is `false`.
   */
  all?: boolean;
  /**
   * Filter GUIDs to ignore.
   */
  ids?: string[];
};

/** Common filters options with every optional field made required. */
export type CompleteCommonFiltersOptions = DeepRequired<CommonFiltersOptions>;

/** Filters that are real pure simple filters (non-cascading filters). */
export type PureFilter<F extends Filter = Filter> = F extends CascadingFilter ? never : F;

/**
 * A basic data point with entries.
 *
 * @public
 */
export type AbstractDataPointWithEntries = {
  /**
   * A collection of data point entries that represents values for all related `dataOptions`.
   */
  entries?: Record<string, DataPointEntry | DataPointEntry[]>;
};
