import type { DataSource, Measure } from '@sisense/sdk-data';

/** A press on the Ranked by field, handed to a {@link RankingMeasureHost}. */
export type RankingMeasureRequest = {
  /** The measure the ranking uses now, or `null` before one is picked. */
  current: Measure | null;
  /** The data sources the filter editor offers. */
  dataSources: DataSource[];
  /** Sets the measure the ranking ranks by. */
  onPick: (measure: Measure) => void;
};

/**
 * A host's own way to pick what a Top or Bottom condition ranks by, in place of the Add Measure
 * popover — the formula editor opens it as a level of its own frame. Not for dashboards: without it,
 * the field opens Add Measure as before.
 */
export type RankingMeasureHost = {
  /** Called on a press on the Ranked by field, which then ends in a chevron. */
  pick: (request: RankingMeasureRequest) => void;
  /** Told whether the selected condition is a ranking still waiting for its measure. */
  onWaitingChange?: (waiting: boolean) => void;
};

/** Configuration of the filter editor: which controls and conditions it offers. */
export type FilterEditorConfig = {
  multiSelect?: {
    visible?: boolean;
  };
  /**
   * Controls whether the ranking conditions — "Top" and "Bottom" — are offered.
   *
   * Hiding them still keeps a ranking condition that the edited filter already uses, so an existing
   * ranking filter stays editable rather than opening onto a condition that is missing from the list.
   */
  ranking?: {
    visible?: boolean;
  };
  /**
   * Restricts the editor to selecting members.
   *
   * Describes the filter, not the user: it is set when a filter structurally supports nothing but
   * member selection, such as a cascading filter level. Not a permission flag — to restrict the
   * conditions a user may choose, narrow the individual capabilities instead.
   */
  membersOnlyMode?: boolean;
};
