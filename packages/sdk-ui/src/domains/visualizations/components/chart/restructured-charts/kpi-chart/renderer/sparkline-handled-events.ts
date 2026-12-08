/**
 * Native events a sparkline point has already handled, so the KPI card wrapping the sparkline can
 * tell them apart from a click or right-click on the card itself.
 *
 * A point event is marked rather than stopped from propagating: stopping it would also hide it
 * from every listener above the card -- a popper's click-away listener on `document`, or a
 * consumer's own handler around the card. A `WeakSet` keeps no event alive once the browser is
 * done with it.
 */
const handledBySparkline = new WeakSet<Event>();

/**
 * Marks a native event as handled by a sparkline point, so the card skips its own event for it.
 * The event still propagates as usual.
 *
 * @param event - The native event a sparkline point handled.
 */
export function markHandledBySparkline(event: Event): void {
  handledBySparkline.add(event);
}

/**
 * Checks whether a sparkline point has already handled a native event.
 *
 * @param event - The native event, e.g. a React synthetic event's `nativeEvent`.
 * @returns Whether a sparkline point marked the event as handled.
 */
export function isHandledBySparkline(event: Event): boolean {
  return handledBySparkline.has(event);
}
