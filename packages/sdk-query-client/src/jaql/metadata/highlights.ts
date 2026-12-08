import type { Filter, MetadataItem } from '@sisense/sdk-data';
import {
  getAttributeCompareId,
  getJaqlElementCompareId,
  isIncludeAllMembersFilter,
  MetadataTypes,
} from '@sisense/sdk-data';

/**
 * Embeds the highlight filter that targets a metadata item's attribute as the item's JAQL `in`
 * selection, so the query returns all members and flags the highlighted ones.
 *
 * Mutates its inputs: it sets `metadataItem.jaql.in` and clears `isScope` on the matched filter. A
 * missing, disabled or include-all filter leaves the item unchanged.
 *
 * @param metadataItem - The dimension metadata item to highlight.
 * @param highlights - The highlight filters to search for one targeting the item's attribute.
 * @returns The same `metadataItem` instance, with the highlight applied when one matched.
 */
export function applyHighlightFilters(metadataItem: MetadataItem, highlights: Filter[]) {
  const filter = highlights?.find((f) => isHighlightOfMetadataItem(f, metadataItem));

  if (filter && !filter.config.disabled && !isIncludeAllMembersFilter(filter)) {
    if (filter.isScope) {
      filter.isScope = false;
    }

    metadataItem.jaql.in = {
      selected: filter.jaql(),
    };
  }
  return metadataItem;
}

/**
 * Splits highlight filters by whether the query has a dimension for the attribute they target.
 * Include-all filters are dropped from both groups.
 *
 * @param attributesMetadata - The metadata items of the query dimensions.
 * @param highlights - The highlight filters to split.
 * @returns A pair: the highlights that match a query dimension, and the highlights that match none.
 */
export function matchHighlightsWithAttributes(
  attributesMetadata: MetadataItem[],
  highlights: Filter[],
) {
  const highlightsWithAttributes: Filter[] = [];
  const highlightsWithoutAttributes: Filter[] = [];

  highlights.forEach((filter) => {
    if (isIncludeAllMembersFilter(filter)) {
      return;
    }
    const isMatch = attributesMetadata.some((d) => isHighlightOfMetadataItem(filter, d));
    if (isMatch) {
      highlightsWithAttributes.push(filter);
    } else {
      highlightsWithoutAttributes.push(filter);
    }
  });

  return [highlightsWithAttributes, highlightsWithoutAttributes];
}

/**
 * Whether a highlight filter targets the element of a query metadata item.
 *
 * An element is matched by {@link getMetadataItemId}. A calculated dimension is also matched by its
 * compare id (formula with resolved context keys, plus its level): Fusion gives each copy of one
 * calculated dimension its own random context keys, so a dashboard filter and a widget's own copy
 * have different raw formulas.
 *
 * @param filter - The highlight filter.
 * @param metadataItem - The dimension metadata item of the query.
 * @returns `true` when the filter highlights the item's element.
 */
function isHighlightOfMetadataItem(filter: Filter, metadataItem: MetadataItem): boolean {
  if (getMetadataItemId(metadataItem) === filter.attribute.id) {
    return true;
  }
  // Not every context entry resolves the same way from an attribute and from its JAQL (a calculated
  // measure keeps its key in JAQL), so the compare id only widens the match above
  return (
    MetadataTypes.isCalculatedAttribute(filter.attribute) &&
    MetadataTypes.isCalculatedAttribute(metadataItem.jaql) &&
    getJaqlElementCompareId(metadataItem.jaql) === getAttributeCompareId(filter.attribute)
  );
}

/**
 * Builds the identity key used to match a highlight filter to a query dimension.
 *
 * Keyed on `dim` for a regular attribute. A calculated dimension has no `dim`, so its `formula` is
 * used instead (matching `DimensionalCalculatedAttribute.id`, which returns the formula). Two
 * copies of one calculated dimension differ in their context keys, so highlight matching also
 * compares calculated dimensions by compare id (see `isHighlightOfMetadataItem`).
 *
 * @param metadataItem - The dimension or filter metadata item to derive an identity from.
 * @returns The identity key: `dim` (or `formula` for a calculated dimension), suffixed with the
 * level and bucket when present.
 * @internal
 */
export function getMetadataItemId(metadataItem: MetadataItem): string {
  const { dim, formula, level, dateTimeLevel, bucket } = metadataItem.jaql;
  let id = `${dim ?? formula}`;

  if (level || dateTimeLevel) {
    id += `_${level || dateTimeLevel}`;
  }

  if (bucket) {
    id += `_${bucket}`;
  }

  return id;
}
