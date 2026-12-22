import type { WidgetBrowserItemProps } from '../types';

const SEPARATOR = '::';

/**
 * Escapes `\` and `:` so that neither part can contain an unescaped `::` separator.
 *
 * @param value - Dashboard oid or widget id.
 * @returns The value with `\` and `:` escaped.
 */
const escapePart = (value: string): string =>
  value.replace(/[\\:]/g, (character) => `\\${character}`);

/**
 * Builds the key the browser tracks a widget's selection by: its dashboard oid and its id, so that
 * widgets with the same id on different dashboards stay apart.
 *
 * `\` and `:` in either part are escaped, so two different widgets never get the same key.
 *
 * @param item - Browser item.
 * @returns The key `dashboardOid::id`, with an empty dashboard oid for a widget without one.
 */
export const buildWidgetBrowserSelectionKey = (item: WidgetBrowserItemProps): string =>
  `${escapePart(item.dashboardOid ?? '')}${SEPARATOR}${escapePart(item.id)}`;
