import type { Attribute, Filter, Measure } from '@sisense/sdk-data';
import {
  filterFactory,
  isIncludeAllMembersFilter,
  isMembersFilter,
  isRankingFilter,
} from '@sisense/sdk-data';

import { resolveFollowedFilterType } from '@/domains/dashboarding/convert-filter-to-widget/resolve-followed-filter-type.js';
import { toRawDashboardFilter } from '@/domains/dashboarding/convert-filter-to-widget/to-raw-dashboard-filter.js';
import { isReadableAdoption } from '@/domains/widgets/components/filter-widget/readable-filter.js';
import type {
  FilterWidgetFilterType,
  FilterWidgetProps,
} from '@/domains/widgets/components/filter-widget/types';
import { cloneFilter, isSameAttribute } from '@/shared/utils/filters.js';

/**
 * Whether a first selection may claim `existing` under its guid.
 *
 * Include-all members are a blank seed (List ↔ Condition type switch) and are always
 * claimable. Members may only claim members; Condition / relative / range may only claim
 * non-members. Without this, a List Apply at the same date level as a Condition filter
 * stole the Condition guid, replaced the relative JAQL with members, and left the
 * Condition widget on Set filter while wiping the Condition expression.
 *
 * @param existing - The filter already in the dashboard under the guid to claim.
 * @param incoming - The filter of the first selection.
 * @returns `true` when `existing` is include-all or both filters are members filters or both are
 *   not, otherwise `false`.
 */
function canAdoptFilter(existing: Filter, incoming: Filter): boolean {
  if (isIncludeAllMembersFilter(existing)) return true;
  const existingMembers = isMembersFilter(existing);
  const incomingMembers = isMembersFilter(incoming);
  return existingMembers === incomingMembers;
}

/** One dimension's link to its backing filter. */
type FilterWidgetLink = { filterId: string };

/** Links stored in `widgetsOptions[id].filterWidgetOptions`: the first dimension's, and every one's. */
export type FilterWidgetLinks = { filterId: string; filterIds?: Array<string | null> };

/**
 * One dimension's link out of a widget's links. The first dimension's is also the
 * widget's own `filterId`, which is all a widget saved before several dimensions has.
 *
 * @param links - The widget's links, if any.
 * @param index - The dimension's place.
 * @returns The dimension's link, or undefined when it has none.
 */
export function filterWidgetLinkAt(
  links: FilterWidgetLinks | undefined,
  index: number,
): FilterWidgetLink | undefined {
  const filterId = links?.filterIds?.[index] ?? (index === 0 ? links?.filterId : undefined);
  return filterId ? { filterId } : undefined;
}

/**
 * A widget's links with one dimension's set.
 *
 * @param links - The widget's links, if any.
 * @param index - The dimension's place.
 * @param filterId - The dimension's backing filter.
 * @returns The new links.
 */
export function withFilterWidgetLinkAt(
  links: FilterWidgetLinks | undefined,
  index: number,
  filterId: string,
): FilterWidgetLinks {
  const filterIds: Array<string | null> = [...(links?.filterIds ?? [links?.filterId ?? null])];
  while (filterIds.length <= index) filterIds.push(null);
  filterIds[index] = filterId;
  return { filterId: filterIds[0] ?? links?.filterId ?? '', filterIds };
}

type ResolveFilterWidgetFilterOptions = {
  /** Widget render mode — gates which same-attribute filters may be adopted. */
  filterType?: FilterWidgetFilterType;
  /**
   * Whether another filter widget dimension holds the filter with this guid. Given, a dimension
   * that holds no filter follows a same-attribute filter no other dimension holds, whatever its
   * type; omitted, it never does.
   */
  isClaimedElsewhere?: (guid: string) => boolean;
};

/** The filter type a dimension takes to show the filter it follows. */
export type FollowedFilterWidgetType = {
  filterType: FilterWidgetFilterType;
  /** The measure the followed ranking filter ranks by, for a Rank. */
  rankBy?: Measure;
};

/**
 * The type a dimension takes to show `filter`, when its own type cannot: the mapping of a
 * dashboard filter into a filter widget, read from the filter's stored form.
 *
 * @param filter - The filter the dimension resolves.
 * @param filterType - The dimension's own filter type.
 * @returns The type to take, or `null` when its own type shows the filter or no type can.
 */
function followedTypeOf(
  filter: Filter,
  filterType: FilterWidgetFilterType | undefined,
): FollowedFilterWidgetType | null {
  const stored = toRawDashboardFilter(filter);
  const followed = stored ? resolveFollowedFilterType(filterType, stored) : null;
  if (!followed) return null;
  return {
    filterType: followed.filterType,
    ...(isRankingFilter(filter) ? { rankBy: filter.measure } : {}),
  };
}

/**
 * Resolves the dashboard filter backing a FilterWidget.
 *
 * The attribute-identity match (same semantic as the dim|level|bucket key) is
 * authoritative. The guid link is only a runtime stability hint and is re-validated
 * on every read: a link pointing to a filter whose attribute no longer matches
 * (edited externally) is stale and ignored; a link whose filter is merely absent
 * stays valid — its guid is reused on re-add to keep filterRelations references.
 *
 * Single source of truth for the resolution rule — every consumer (the connector
 * below, `filterWidgetLinkedIds` in useComposedDashboard) must use it so one derivation
 * cannot desync from the other.
 *
 * @param filters - The dashboard's filters.
 * @param attribute - The widget dimension's attribute.
 * @param link - The dimension's guid link, if any.
 * @param options - Optional widget render mode and claim check that widen what may be adopted or
 *   followed.
 * @returns The resolved filter (or `null`), the link guid when still valid, the widget's own filter
 *   at another level (or `null`), and the type the dimension takes to show the filter (or `null`).
 */
export function resolveFilterWidgetFilter(
  filters: readonly Filter[],
  attribute: Attribute,
  link: FilterWidgetLink | undefined,
  options?: ResolveFilterWidgetFilterOptions,
): {
  filter: Filter | null;
  validLinkGuid: string | undefined;
  /**
   * The linked filter when the link went stale on GRANULARITY ALONE — the widget's own
   * filter at a level its `attribute` does not name. It is also the resolved `filter`,
   * and it is what the write path replaces so moving level cannot leave the widget's
   * previous filter behind as a second tile.
   */
  ownFilterAtOtherLevel: Filter | null;
  /**
   * The type the dimension takes to show `filter` when its own type cannot — something other
   * than the widget changed the filter, a selection in a chart for one — or `null`.
   */
  followedType: FollowedFilterWidgetType | null;
} {
  const filterByLink: Filter | null = link?.filterId
    ? filters.find((f) => f.config.guid === link.filterId) ?? null
    : null;

  const isLinkStale = filterByLink !== null && !isSameAttribute(filterByLink.attribute, attribute);
  const linkedFilter = isLinkStale ? null : filterByLink;
  const validLinkGuid = isLinkStale ? undefined : link?.filterId;

  const adoptionCandidate: Filter | null = !validLinkGuid
    ? filters.find(
        (f) =>
          isSameAttribute(f.attribute, attribute) && isReadableAdoption(f, options?.filterType),
      ) ?? null
    : null;

  // Same dimension, so the same widget's filter — only its level moved. A stale link on
  // another dimension is a foreign filter and stays untouched.
  const ownFilterAtOtherLevel =
    isLinkStale && filterByLink.attribute.expression === attribute.expression ? filterByLink : null;

  /* A dimension that holds nothing else follows a same-attribute filter its type cannot show —
     one a selection in a chart or a restored default wrote — as long as no other dimension holds
     it. Links are runtime state only, so after a reload the other dimensions hold their filters
     by attribute match alone, and only the caller, which sees every filter widget, can say which
     filters those are. */
  const isClaimedElsewhere = options?.isClaimedElsewhere;
  const followCandidate: Filter | null =
    isClaimedElsewhere && !validLinkGuid && !ownFilterAtOtherLevel && !adoptionCandidate
      ? filters.find(
          (f) =>
            isSameAttribute(f.attribute, attribute) &&
            !isClaimedElsewhere(f.config.guid) &&
            followedTypeOf(f, options?.filterType) !== null,
        ) ?? null
      : null;

  /* Own before adopted, matching the write path: the widget's own filter is handed back even
     though its `attribute` names another level, because the level that filter carries IS the
     level the widget committed. A host whose copy of the widget lags (the widget metadata
     never receives the level event) would otherwise leave the widget with no filter at all —
     it then read its level off the stale attribute, re-published its members there, and the
     commit walked back a level: `2010` at Years returning as `Q1 2010`. Resolving an adoption
     candidate first would show the widget a stranger's selection at the level it happens to
     have moved to, while the write path replaced its own filter. */
  const filter = linkedFilter ?? ownFilterAtOtherLevel ?? adoptionCandidate ?? followCandidate;
  return {
    filter,
    validLinkGuid,
    ownFilterAtOtherLevel,
    followedType: filter ? followedTypeOf(filter, options?.filterType) : null,
  };
}

/**
 * The filter backing each dimension of a filter widget, in its order — one per dimension, `null`
 * where none does. The single resolution rule of {@link resolveFilterWidgetFilter},
 * applied per dimension with that dimension's link.
 *
 * @param filters - The dashboard's filters.
 * @param dimensions - The widget's dimensions (`getFilterWidgetDimensions`).
 * @param links - The widget's links.
 * @param isClaimedElsewhereAt - Optional; given a dimension's index, returns whether another
 *   dimension holds the filter with a guid. Given, a dimension holding nothing may follow a filter
 *   nobody holds.
 * @returns Each dimension's backing filter.
 */
export function resolveFilterWidgetDimensionFilters(
  filters: readonly Filter[],
  dimensions: ReadonlyArray<Pick<FilterWidgetProps, 'attribute' | 'filterType'>>,
  links: FilterWidgetLinks | undefined,
  isClaimedElsewhereAt?: (index: number) => (guid: string) => boolean,
): Array<Filter | null> {
  return dimensions.map(
    (dimension, index) =>
      resolveFilterWidgetFilter(filters, dimension.attribute, filterWidgetLinkAt(links, index), {
        filterType: dimension.filterType,
        isClaimedElsewhere: isClaimedElsewhereAt?.(index),
      }).filter,
  );
}

/** A filter widget of the dashboard, as the claims on its filters see it. */
export type FilterWidgetPeer = {
  widgetId: string;
  dimensions: ReadonlyArray<Pick<FilterWidgetProps, 'attribute' | 'filterType'>>;
  links: FilterWidgetLinks | undefined;
};

/** The filter one dimension of a filter widget holds. */
export type FilterWidgetClaim = { widgetId: string; index: number; guid: string };

/**
 * The filters the dimensions of the dashboard's filter widgets hold: first those they hold without
 * following — by link, as their own at another level, or by attribute match with a type that shows
 * them — then, in the widgets' order, the one each remaining dimension follows. A filter only one
 * dimension follows: the first that can, so two dimensions on one attribute never share it, and
 * removing the other widget keeps it. A filter on this list is not another dimension's to follow.
 *
 * @param filters - The dashboard's filters.
 * @param peers - Every filter widget of the dashboard, in the dashboard's order.
 * @returns One claim per dimension that holds or follows a filter.
 */
export function claimFilterWidgetFilters(
  filters: readonly Filter[],
  peers: readonly FilterWidgetPeer[],
): FilterWidgetClaim[] {
  const held = peers.flatMap(({ widgetId, dimensions, links }) =>
    resolveFilterWidgetDimensionFilters(filters, dimensions, links).flatMap((filter, index) =>
      filter ? [{ widgetId, index, guid: filter.config.guid }] : [],
    ),
  );
  return peers.reduce<FilterWidgetClaim[]>(
    (claims, { widgetId, dimensions, links }) =>
      dimensions.reduce<FilterWidgetClaim[]>((current, dimension, index) => {
        if (current.some((claim) => claim.widgetId === widgetId && claim.index === index)) {
          return current;
        }
        const { filter } = resolveFilterWidgetFilter(
          filters,
          dimension.attribute,
          filterWidgetLinkAt(links, index),
          {
            filterType: dimension.filterType,
            isClaimedElsewhere: isClaimedElsewhereBy(current, widgetId, index),
          },
        );
        return filter ? [...current, { widgetId, index, guid: filter.config.guid }] : current;
      }, claims),
    held,
  );
}

/** The type one dimension of a filter widget takes to show the filter it follows. */
export type FilterWidgetFollow = {
  widgetId: string;
  index: number;
  followedType: FollowedFilterWidgetType;
};

/**
 * The dimensions of the dashboard's filter widgets whose filter something else changed into one
 * their type cannot show, each with the type that shows it. A dimension that holds no filter
 * follows one on its attribute that no other dimension holds.
 *
 * @param filters - The dashboard's filters.
 * @param peers - Every filter widget of the dashboard, with its stored types.
 * @returns One entry per dimension that takes another type.
 */
export function followFilterWidgetFilters(
  filters: readonly Filter[],
  peers: readonly FilterWidgetPeer[],
): FilterWidgetFollow[] {
  const claims = claimFilterWidgetFilters(filters, peers);
  return peers.flatMap(({ widgetId, dimensions, links }) =>
    dimensions.flatMap((dimension, index) => {
      const { followedType } = resolveFilterWidgetFilter(
        filters,
        dimension.attribute,
        filterWidgetLinkAt(links, index),
        {
          filterType: dimension.filterType,
          isClaimedElsewhere: isClaimedElsewhereBy(claims, widgetId, index),
        },
      );
      return followedType ? [{ widgetId, index, followedType }] : [];
    }),
  );
}

/**
 * Whether a dimension other than the given one holds a filter.
 *
 * @param claims - The claims of the dashboard's filter widgets.
 * @param widgetId - The widget the dimension belongs to.
 * @param index - The dimension's place in it.
 * @returns A predicate over a filter's guid.
 */
export function isClaimedElsewhereBy(
  claims: readonly FilterWidgetClaim[],
  widgetId: string,
  index: number,
): (guid: string) => boolean {
  return (guid) =>
    claims.some(
      (claim) => claim.guid === guid && (claim.widgetId !== widgetId || claim.index !== index),
    );
}

/**
 * Returns a copy of `filter` with `guid` assigned in config.
 * @param filter - Filter to copy.
 * @param guid - Guid to assign on the copy.
 * @returns Returns a new filter with `guid` in config; does not mutate `filter`.
 */
function withFilterGuid(filter: Filter, guid: string): Filter {
  const withGuid = cloneFilter(filter);
  (withGuid.config as { guid: string }).guid = guid;
  return withGuid;
}

/**
 * Resets an existing filter to include-all while preserving its guid, disabled state, and
 * backgroundFilter.
 *
 * Clear / blank Condition Apply resets the linked filter to include-all
 * (`{ all: true }` / empty MembersFilter), it does not delete the tile. Condition mode
 * seeds that as an empty Condition UI; List mode reads it as Set filter / Include all.
 * @param existing - The filter to reset.
 * @param guid - The stable guid to assign to the cleared filter.
 * @returns Returns a new filter expression representing include-all under `guid`.
 */
function resetLinkedFilterToIncludeAll(existing: Filter, guid: string): Filter {
  const { attribute, config } = existing;
  return filterFactory.members(attribute, [], {
    guid,
    disabled: config.disabled,
    ...('backgroundFilter' in config && config.backgroundFilter
      ? { backgroundFilter: config.backgroundFilter }
      : {}),
  });
}

/**
 * Replaces the filter with `guid` in `filters`, or appends `replacement` when absent.
 * @param filters - Current dashboard filters.
 * @param guid - Guid of the filter slot to replace.
 * @param replacement - Filter to install under `guid`.
 * @returns Returns a new filters array with `replacement` installed under `guid`.
 */
function replaceFilterUnderGuid(
  filters: readonly Filter[],
  guid: string,
  replacement: Filter,
): Filter[] {
  const installed = withFilterGuid(replacement, guid);
  const withReplacement = filters.map((f) => (f.config.guid === guid ? installed : f));
  return filters.some((f) => f.config.guid === guid)
    ? withReplacement
    : [...withReplacement, installed];
}

type ConnectorInput = {
  filters: readonly Filter[];
  setFilters: (filters: Filter[]) => void;
  link: FilterWidgetLink | undefined;
  setLink: (link: FilterWidgetLink) => void;
  /** Whether another dimension holds a filter; given, the dimension may follow one nobody holds. */
  isClaimedElsewhere?: (guid: string) => boolean;
};

type FilterWidgetConnection = {
  filter: Filter | null;
  onChange: (filter: Filter | null) => void;
  /** The type the dimension takes to show `filter`, when its own type cannot. */
  followedType: FollowedFilterWidgetType | null;
};

/**
 * Pure connector between a FilterWidget and the shared dashboard filter state.
 *
 * The attribute-identity match (same semantic as the dim|level|bucket key) is
 * authoritative. The guid link is only a runtime stability hint: it disambiguates
 * replacement so filterRelations references stay valid, and it is re-validated on
 * every read — a link whose filter no longer matches the widget attribute (e.g. The
 * filter was re-leveled externally) is treated as absent.
 *
 * Read path: resolves the widget's current filter by validated guid link, falling back
 * to attribute match (adoption) and, given `isClaimedElsewhere`, to a filter on the attribute no
 * other dimension holds (following); reports the type that shows the filter when the widget's own
 * type cannot. Never mutates filter objects or calls setters during read.
 *
 * Write path: establishes or repairs the link on selection (adopting an existing
 * same-attribute filter's guid, or using the new filter's auto-generated guid), then
 * replaces under the stable linked guid to preserve filterRelations references.
 *
 * @param input - The dashboard filters and their setter, the dimension's link and its setter, and
 *   an optional claim check.
 * @returns A function that takes the widget's attribute and filter type and returns the resolved
 *   filter, its change handler and the followed type.
 */
export function connectFilterWidgetToProps(
  input: ConnectorInput,
): (widgetProps: Pick<FilterWidgetProps, 'attribute' | 'filterType'>) => FilterWidgetConnection {
  return (widgetProps) => {
    const { attribute, filterType } = widgetProps;
    const { filters, setFilters, link, setLink, isClaimedElsewhere } = input;

    // --- Read path (pure — no mutations, no setter calls) ---
    const { filter, validLinkGuid, ownFilterAtOtherLevel, followedType } =
      resolveFilterWidgetFilter(filters, attribute, link, { filterType, isClaimedElsewhere });

    /* What a selection replaces, in order of how strongly the filter is this widget's own:
       the validly linked one, then its own filter at another level (the level moved, so no
       attribute match can find it), and only then an ADOPTION candidate — a filter at the
       widget's level that some other hand created, which is the widget's to claim only while it
       has none of its own. Ordering matters: adoption used to come first, so a filter that
       happened to sit at the level the widget moved TO was claimed while the widget's own filter
       stayed behind in the array as a second linked tile. */
    const ownFilterElsewhere = validLinkGuid ? null : ownFilterAtOtherLevel;
    // A filter the widget follows is claimed the same way: it is the filter the widget shows.
    const adoptionCandidate = validLinkGuid || ownFilterElsewhere ? null : filter;

    /* The filter a write would replace, in the order below. A locked one is read-only for the
       widget: no selection, clear or rebuild the widget makes by itself may write it. */
    const writeTarget = validLinkGuid
      ? filters.find((f) => f.config.guid === validLinkGuid)
      : ownFilterElsewhere ?? adoptionCandidate;

    // --- Write path ---
    const onChange = (newFilter: Filter | null): void => {
      if (writeTarget?.config.locked) return;
      if (newFilter === null) {
        /* Reset the filter this widget owns (valid link or its own at another level), and
           failing that the adoption candidate — the filter the widget is showing. The link is
           runtime state only and is gone after a reload, so a widget's own filter is found by
           attribute match from then on; refusing the candidate left Clear doing nothing
           after every reload. A foreign expression (e.g. Condition "This Week" under a List
           at Weeks) is never a candidate: `isReadableAdoption` already drops it on read. */
        const guidToReset =
          validLinkGuid ?? ownFilterElsewhere?.config.guid ?? adoptionCandidate?.config.guid;
        if (!guidToReset) return;

        const existing =
          filters.find((f) => f.config.guid === guidToReset) ??
          ownFilterElsewhere ??
          adoptionCandidate ??
          null;
        if (!existing) return;

        const cleared = resetLinkedFilterToIncludeAll(existing, guidToReset);
        if (!validLinkGuid) {
          setLink({ filterId: guidToReset });
        }
        setFilters(replaceFilterUnderGuid(filters, guidToReset, cleared));
        return;
      }

      const existingGuid = validLinkGuid;
      const claimedFilter = ownFilterElsewhere ?? adoptionCandidate;

      if (existingGuid) {
        // Stable-guid update: reuse the linked guid so filterRelations refs stay valid.
        setFilters(replaceFilterUnderGuid(filters, existingGuid, newFilter));
      } else if (claimedFilter && canAdoptFilter(claimedFilter, newFilter)) {
        /* Replace under the claimed filter's guid — the widget's own at the level it came from,
           or the one it is adopting. Keeping that guid is what holds a widget to ONE filter
           through a level change and keeps filterRelations references pointing at it. */
        const claimedGuid = claimedFilter.config.guid;
        const installed = withFilterGuid(newFilter, claimedGuid);
        setLink({ filterId: claimedGuid });
        setFilters(filters.map((f) => (f.config.guid === claimedGuid ? installed : f)));
      } else {
        // First selection, no existing filter: use the new filter's auto-generated guid
        setLink({ filterId: newFilter.config.guid });
        setFilters([...filters, newFilter]);
      }
    };

    return { filter, onChange, followedType };
  };
}
