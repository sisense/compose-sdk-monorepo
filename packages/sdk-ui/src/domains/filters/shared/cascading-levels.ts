import type { Filter } from '@sisense/sdk-data';
import { filterFactory, isMembersFilter } from '@sisense/sdk-data';

/**
 * Returns a transformer that clears the selected members of every level below the given one, for
 * when a cascading filter level changes and the selections under it may no longer apply.
 *
 * A cleared level keeps the rest of its configuration (guid, single selection, `excludeMembers`,
 * `deactivatedMembers`, background filter and so on). A level that is not a members filter has no
 * selection to clear and is kept as it is.
 *
 * @param changedLevelIndex - Index of the level that changed.
 * @returns A function that takes the levels of a cascading filter and returns the new levels.
 */
export const withLevelsBelowCleared =
  (changedLevelIndex: number) =>
  (levels: readonly Filter[]): Filter[] =>
    levels.map((level, index) =>
      index > changedLevelIndex && isMembersFilter(level)
        ? filterFactory.members(level.attribute, [], level.config)
        : level,
    );
