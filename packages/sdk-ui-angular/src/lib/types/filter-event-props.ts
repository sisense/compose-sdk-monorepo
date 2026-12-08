import type { Filter, FilterRelations } from '@sisense/sdk-data';

/** @public */
export type FilterChangeEvent = {
  /** Filter that was changed. */
  filter: Filter | null;
};

/** @public */
export type FilterEditEvent = {
  /** Index of the filter level that triggers the edit event (in the case of a cascading filter). */
  levelIndex?: number;
};

/** @public */
export type FiltersPanelChangeEvent = {
  /** The updated filters. */
  filters: Filter[] | FilterRelations;
};

/**
 * Filter change event handler.
 *
 * @public
 */
export type FilterChangeEventHandler = (event: FilterChangeEvent) => void;

/**
 * Filter edit event handler.
 *
 * @public
 */
export type FilterEditEventHandler = (event: FilterEditEvent) => void;

/**
 * Filter delete event handler.
 *
 * @public
 */
export type FilterDeleteEventHandler = () => void;

/**
 * Filters panel change event handler.
 *
 * @public
 */
export type FiltersPanelChangeEventHandler = (event: FiltersPanelChangeEvent) => void;

/**
 * Event props shared by filter tiles: callbacks for when the filter is changed, edited or
 * deleted from the tile.
 */
export interface BaseFilterTileEventProps {
  /**
   * {@inheritDoc FilterChangeEventHandler}
   */
  filterChange?: FilterChangeEventHandler;
  /**
   * {@inheritDoc FilterEditEventHandler}
   */
  filterEdit?: FilterEditEventHandler;
  /**
   * {@inheritDoc FilterDeleteEventHandler}
   */
  filterDelete?: FilterDeleteEventHandler;
}
