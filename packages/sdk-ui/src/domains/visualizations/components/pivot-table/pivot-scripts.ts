import type { MouseEvent as ReactMouseEvent } from 'react';

import type { GlobalStyles, Metadata, PluginConfig } from '@sisense/sdk-pivot-query-client';

/**
 * Changes to the cells of a pivot table that a host app collects from its widget scripts.
 *
 * Pass the same object while nothing changes: a change of the transforms or the global styles
 * loads the data again.
 *
 * @sisenseInternal
 */
export interface PivotScripts {
  /**
   * The cell transforms, called in order for each cell their `target` matches, on every page the
   * pivot draws. A handler changes the cell it gets: its `content`, `contentType` (`text`, `html`
   * or `component`), `style` and `store`.
   */
  readonly transforms?: readonly PluginConfig[];
  /**
   * Styles of every cell. They are applied before the transforms, so a transform can override
   * them. Of the borders only `borderWidth` and `borderColor` are applied.
   */
  readonly globalStyles?: GlobalStyles;
}

/**
 * What a pivot table reports when a cell is clicked, or the pointer enters or leaves it.
 *
 * @sisenseInternal
 */
export interface PivotScriptCellEvent {
  /**
   * The React mouse event of the cell, as Pivot 2.0 gives its scripts; the DOM event is its
   * `nativeEvent`. Its `type` tells a click from a right-click (`contextmenu`).
   */
  readonly domEvent: ReactMouseEvent;
  /** The cell's type, position, and row, column and value items: what a transform handler gets. */
  readonly metadata?: Metadata;
  /** The cell's value and content. */
  readonly cell?: Metadata['cellData'];
}

/**
 * Handles a {@link PivotScriptCellEvent}.
 *
 * @sisenseInternal
 */
export type PivotScriptCellEventHandler = (event: PivotScriptCellEvent) => void;
