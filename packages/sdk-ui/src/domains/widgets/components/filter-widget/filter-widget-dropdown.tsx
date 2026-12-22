import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, FunctionComponent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import {
  DateLevels,
  filterFactory,
  isIncludeAllMembersFilter,
  isLevelAttribute,
  isMembersFilter,
  isRankingFilter,
  Sort,
} from '@sisense/sdk-data';
import type {
  Attribute,
  DimensionalLevelAttribute,
  Filter,
  MembersFilter,
} from '@sisense/sdk-data';
import debounce from 'lodash-es/debounce';

import {
  type DatetimeAttributeStats,
  type NumericAttributeStats,
  useGetAttributeStats,
} from '@/domains/filters/components/filter-editor-popover/hooks/use-get-attribute-stats';
import { granularities } from '@/domains/filters/components/filter-editor-popover/sections/common/granularities';
import type {
  Member,
  SelectedMember,
} from '@/domains/filters/components/member-filter-tile/members-reducer';
import { useGetFilterMembersInternal } from '@/domains/filters/hooks/use-get-filter-members';
import { useSynchronizedFilter } from '@/domains/filters/hooks/use-synchronized-filter';
import { getFilterAttributeValueType } from '@/domains/filters/shared/filter-attribute-value-type.js';
import {
  applyMemberToggle,
  asClearAllSelection,
  asSelectAllSelection,
  withMembersFilterSelection,
} from '@/domains/filters/shared/members-filter-selection';
import type { MembersFilterSelection } from '@/domains/filters/shared/members-filter-selection';
import { haveQueryParamsChanged } from '@/domains/query-execution/hooks/shared/query-params-comparator';
import { useFireOnReady } from '@/domains/widgets/hooks/use-fire-on-ready';
import { useElementHeight } from '@/shared/hooks/use-element-height';
import { usePrevious } from '@/shared/hooks/use-previous';
import { createLevelAttribute } from '@/shared/utils/create-level-attribute';
import { isSameAttribute } from '@/shared/utils/filters';

import {
  ConditionFilter,
  DatePickerFilter,
  DateRangePickerFilter,
  FilterSelect,
  NumberRangeFilter,
  PeriodFilter,
  RankFilter,
} from './components';
import type { DropdownScrollEvent } from './components';
import { isEditableDateConditionFilter } from './components/condition-date.js';
import { isEditableNumericConditionFilter } from './components/condition-numeric.js';
import { isEditableTextConditionFilter } from './components/condition-text.js';
import { asDateMembers, asDateText, asDateTexts } from './components/date-picker-members';
import { isEditableNumberRangeFilter } from './components/number-range.js';
import { isEditableRangeFilter } from './components/range-date.js';
import { useDateMask } from './components/use-date-mask';
import {
  asBackgroundFilter,
  withBackgroundFilter,
  withoutBackgroundFilter,
} from './dimension-restriction';
import {
  filterWidgetDesign,
  membersFilterWidgetDesign,
  resolveFilterWidgetControlStyle,
} from './filter-widget-design';
import { FilterWidgetSetup } from './filter-widget-setup';
import filterWidgetSetupImage from './images/filter-widget-setup.svg';
import {
  filterToTimeFrame,
  readTimeFramesInput,
  specKey,
  TimeFrameChips,
  TimeFrameFilter,
  timeFrameToFilter,
  withoutClaimedGrains,
} from './time-frame';
import type { RelativeSpec } from './time-frame';
import type { FilterWidgetControlStyleOptions, FilterWidgetProps } from './types';
import { ValueChips } from './value-chips';

const BORDER_BOX = 'border-box' as const;

/** The muted note a control shows instead of itself when it cannot show the linked filter. */
const UNSUPPORTED_NOTE_STYLE: CSSProperties = {
  fontSize: 13,
  lineHeight: '16px',
  color: 'var(--secondary-text-color, #9ea2ae)',
};
const LIST_SCROLL_LOAD_MORE_THRESHOLD = 0.75;
const QUERY_MEMBERS_COUNT = 50;
const SEARCH_VALUE_UPDATE_DELAY = 300;

/**
 * A control inside a multi-dimension row: no padding of its own, no width floor —
 *  the row's box decides. The 400px cap stays: it is where a number range puts its slider in
 *  line rather than under its fields.
 */
const ROW_FILTER_WIDGET_DESIGN = {
  minWidth: 0,
  maxWidth: membersFilterWidgetDesign.maxWidth,
  padding: { top: 0, right: 0, bottom: 0, left: 0 },
} as const;

type FilterWidgetDropdownProps = Pick<
  FilterWidgetProps,
  | 'attribute'
  | 'dataSource'
  | 'isMultiselect'
  | 'filter'
  | 'filterType'
  | 'parentFilters'
  | 'dimensionFilters'
  | 'excludedDateLevels'
  | 'emptyState'
  | 'onSetup'
  | 'timeFrames'
  | 'showAsChips'
  | 'onContentHeightChange'
  | 'onValuesCountChange'
  | 'rankBy'
> & {
  /** The control's own styling — `styleOptions.control`, unwrapped by the widget. */
  controlStyleOptions?: FilterWidgetControlStyleOptions;
  /**
   * Called when the user changes the filter selection.
   * The host widget wraps this into its unified `onChange` channel as a `filter/changed` event.
   */
  onFilterUpdate?: (filter: Filter | null) => void;
  /**
   * Called when the user picks a different date granularity, with the attribute at the new level.
   * The host widget wraps this into its unified `onChange` channel as a `dateLevel/changed`
   * event (for example, to sync host widget metadata).
   */
  onDateLevelChange?: (attribute: Attribute) => void;
  /**
   * Calls the provided callback on every rising edge of readiness — after member data loads
   * successfully and the list is ready to display, including after subsequent
   * reloads (for example a dimension change or refetch). Used by the host FilterWidget to
   * surface the `onRender` prop.
   */
  onReady?: () => void;
  /**
   * The control is one filter of a multi-dimension row: the row gives it its box
   * and the spacing around it, so the control drops its own padding and width bounds.
   */
  inRow?: boolean;
  /**
   * The filter is switched off: the control is drawn as a disabled field, its value still
   * readable, and is inert — it takes no focus, opens nothing and clears nothing.
   */
  disabled?: boolean;
};

/**
 * Effective selection mode for the control.
 *
 * The widget's own setting decides — it is the one the reader toggles and the host
 * persists. The single exception is a selection that actually holds more than one member,
 * which renders multi whatever the setting says, so an external change to the shared
 * filter (dashboard cross-filtering, a chart selecting several values) is shown rather
 * than truncated to the first member.
 *
 * The filter's own `enableMultiSelection` is deliberately **not** consulted. A members
 * filter does not serialise `multiSelection` into its JAQL, and the reader that parses
 * JAQL back defaults the flag to `true` — so for any filter that reached this widget
 * through Fusion it is a constant `true`, and cannot tell a genuinely multi-select filter
 * from a single-select one that made a round trip. Reading it is what made every reopened
 * widget editor come back multi. The member count carries the same signal and is real data
 * rather than a defaulted flag.
 * @param widgetMultiselect - The widget's own `isMultiselect` setting.
 * @param selectedCount - How many members the current selection actually holds.
 * @returns Whether the control should render in multi-select mode.
 */
export function getEffectiveMultiselect(
  widgetMultiselect: boolean,
  selectedCount: number,
): boolean {
  return widgetMultiselect || selectedCount > 1;
}

/**
 * Reduces a member selection to a single deterministic member (the alphabetically first)
 * when it holds more than one, for switching a filter from multi- to single-select.
 * @param members - Current member selection (treated as immutable).
 * @returns A newly-allocated array: the single retained member, or a copy of the input.
 */
export function asSingleSelectionMembers(members: readonly string[]): string[] {
  return members.length > 1 ? [[...members].sort()[0]] : [...members];
}

/**
 * Renders the FilterWidget's filter control: a searchable members select, or — for a
 * datetime attribute — the period control, whose panel drafts a level and its values and
 * commits them together.
 *
 * Used internally by FilterWidget to provide the 'members' filter type UI.
 * @param props - See {@link FilterWidgetDropdownProps}. Destructured in the body so this
 *   JSDoc stays a single reference to the props type — every field's own contract lives on
 *   the interface, and repeating the whole list here would drift.
 * @returns The filter control JSX — a members select, a date drill-in, a calendar, a range
 *   picker, a Condition builder, or a Time Frame dropdown, depending on the resolved mode.
 */
export const FilterWidgetDropdown: FunctionComponent<FilterWidgetDropdownProps> = (props) => {
  const {
    attribute,
    dataSource,
    isMultiselect = true,
    filter: filterFromProps = null,
    filterType = 'members',
    onFilterUpdate: updateFilterFromProps,
    parentFilters = [],
    dimensionFilters,
    onDateLevelChange,
    onReady,
    excludedDateLevels,
    controlStyleOptions,
    emptyState,
    onSetup,
    timeFrames,
    showAsChips = false,
    onContentHeightChange,
    onValuesCountChange,
    rankBy,
    inRow = false,
    disabled = false,
  } = props;
  const { t } = useTranslation();
  /* Days are read and written in the reader's own format, so the same mask the calendar
     control renders with is the one this converts through. The member it stores stays
     canonical either way — see `date-picker-members.ts`. */
  const { mask: dateMask } = useDateMask();

  /**
   * Same resolution as the dashboard filter editor — text / numeric / datetime —
   * so Condition and List modes agree on which catalogue applies.
   * Exposed on the root as `data-filter-attribute-value-type` for verification.
   */
  const attributeValueType = getFilterAttributeValueType(attribute);
  const isDateAttribute = attributeValueType === 'datetime';
  /** Design / style mode: List (`members`) vs Condition. */
  const isConditionMode = filterType === 'condition';
  /**
   * The calendar control, offered for datetime attributes only. It works at Day
   * granularity alone — the level screen the List control carries has no counterpart here,
   * because a calendar can only speak in days.
   */
  const isCalendarMode = isDateAttribute && filterType === 'calendar';
  /**
   * The Range control — two masked fields sharing one calendar, datetime attributes only.
   * Gated exactly like `isCalendarMode`: a live dimension swap off datetime falls through
   * to the plain members list below rather than showing a dedicated unsupported message,
   * the same graceful degradation Calendar already has.
   */
  const isRangeMode = isDateAttribute && filterType === 'range';
  /**
   * The numeric Range control — Minimum / Maximum fields with a dual-handle slider.
   * The same `'range'` type as the date control above, on a numeric attribute. It publishes a
   * numeric filter, never members, and carries no level. A text attribute falls through to
   * the members list, the same graceful degradation as a date-only type on a non-date field.
   */
  const isNumberRangeMode = attributeValueType === 'numeric' && filterType === 'range';
  /**
   * Time Frame — a one-click list of ready-made relative windows (Today, Last 7 days,
   * This month, …), datetime attributes only. Gated exactly like Calendar and Range: a
   * live dimension swap off datetime falls through to the plain members list below.
   */
  const isTimeFrameMode = isDateAttribute && filterType === 'period';
  /**
   * Time Frame drawn as chips rather than a dropdown — the same frames, selection and publish.
   * Chips take the widget's whole width, so this lifts the members container's width cap.
   */
  const isTimeFrameChips = isTimeFrameMode && showAsChips;
  /**
   * Chips — a text or numeric column's values as a row of chips, single select. The List's data
   * contract (same members query, same members filter) with the List's paging and server search
   * left out. A datetime attribute falls through to the List, whose date panel it then shows —
   * its chips are the Time Frame's.
   */
  const isValueChips = filterType === 'chips' && !isDateAttribute;
  /**
   * Rank — Top / Bottom N by a measure the designer fixed. Offered for every attribute type
   * and, like Condition, it publishes its own filter (a ranking), never members, so it skips
   * the members query and the members synchronizer.
   */
  const isRankMode = filterType === 'rank';
  /*
   * A linked filter Range cannot read (relative, exclusive Before/After, members —
   * anything `isEditableRangeFilter` rejects) must not silently render as two empty
   * fields, which looks like include-all while the dashboard is actually filtered
   * (CodeRabbit review finding). Mirrors Condition's own `blankBackground`/
   * `filterUnsupported` gate below: a MembersFilter (fresh widget, or leftover from a
   * List/Calendar type switch) is a genuine empty seed, not an unsupported shape.
   */
  const rangeBlankBackground =
    filterFromProps == null ||
    isIncludeAllMembersFilter(filterFromProps) ||
    isMembersFilter(filterFromProps);
  const rangeFilterUnsupported =
    isRangeMode && !rangeBlankBackground && !isEditableRangeFilter(filterFromProps);
  /* The numeric Range shows only an inclusive `between` / `≥` / `≤`; anything else on the
     linked filter (an AND / OR chain, `<`, `=`, …) gets the same stub, never two empty
     fields over a filtered dashboard. */
  const numberRangeFilterUnsupported =
    isNumberRangeMode && !rangeBlankBackground && !isEditableNumberRangeFilter(filterFromProps);

  /**
   * The level the host is on, which is the FILTER's whenever it has one.
   *
   * The filter is what the dashboard actually filters by, and the only carrier every host
   * round-trips reliably: some hosts forward `filters/updated` but drop the widget's
   * `dateLevel/changed`, so their copy of the widget can sit at the level the widget
   * was saved at indefinitely. Reading the level from the attribute there undid a commit —
   * a Years selection came back as the quarter its member key fell in.
   *
   * Falls back to the attribute for a widget with no filter yet, which is how a host picks
   * the starting level (and how the editor moves a freshly picked dimension to a free one).
   *
   * List/Calendar only follow a MembersFilter (or include-all). A same-level Condition
   * RelativeDateFilter must not drag this widget's granularity around via adoption.
   *
   * Range is neither — a `DateRangeFilter` is always built at Days (`range-date.ts`'s
   * `rangeDraftToFilter`), so without this branch the widget's own granularity would sit
   * wherever the host attribute happened to be instead of following the filter it is
   * actually showing.
   */
  const levelCarrier =
    filterFromProps &&
    isLevelAttribute(filterFromProps.attribute) &&
    filterFromProps.attribute.expression === attribute.expression &&
    (isConditionMode ||
      isRankMode ||
      isRangeMode ||
      isTimeFrameMode ||
      isMembersFilter(filterFromProps) ||
      isIncludeAllMembersFilter(filterFromProps))
      ? filterFromProps
      : null;
  const committedGranularity = levelCarrier
    ? // Cast rationale: levelCarrier is narrowed to a LevelAttribute filter above.
      (levelCarrier.attribute as DimensionalLevelAttribute).granularity
    : // Cast rationale: `granularity` exists only on LevelAttribute; for plain
      // (non-date) attributes the property is undefined and the fallback applies.
      (attribute as DimensionalLevelAttribute).granularity;

  // ── Date granularity (date attributes only) ──────────────────────────────
  const [dateGranularity, setDateGranularity] = useState<string>(
    committedGranularity ?? DateLevels.Years,
  );

  // Resync local granularity during render when the host swaps dimension or level
  // (empty → Quarters, or Years → Quarters on the same expression). Use
  // `incomingGranularity` for derived work on that render — setState below still
  // holds the previous value until the follow-up render.
  const incomingGranularity = committedGranularity ?? DateLevels.Years;
  const [trackedAttribute, setTrackedAttribute] = useState(() => ({
    expression: attribute.expression,
    granularity: incomingGranularity,
  }));
  const hostLevelChanged =
    attribute.expression !== trackedAttribute.expression ||
    incomingGranularity !== trackedAttribute.granularity;
  if (hostLevelChanged) {
    setTrackedAttribute({
      expression: attribute.expression,
      granularity: incomingGranularity,
    });
    setDateGranularity(incomingGranularity);
  }
  const resolvedGranularity = hostLevelChanged ? incomingGranularity : dateGranularity;

  // For date attributes, create a LevelAttribute that includes the selected granularity.
  // For non-date attributes the plain attribute is used as-is.
  /* Named the way every other date-level attribute in the SDK is — `Years in Date` — because
     the name travels: it becomes the filter's jaql title, so a host that syncs tile titles
     from the filter would rename its linked tile from `Years in Date` to the bare column
     `Date` the moment a value was picked. */
  const effectiveAttribute = useMemo(() => {
    if (!isDateAttribute || !attribute.expression) return attribute;
    // Cast rationale: isDateAttribute guarantees a datetime attribute here.
    return createLevelAttribute(attribute as DimensionalLevelAttribute, resolvedGranularity, t);
  }, [isDateAttribute, attribute, resolvedGranularity, t]);

  /**
   * The level the date panel is editing, when it differs from the committed one.
   *
   * A separate piece of state rather than a change to `dateGranularity`, which is what
   * keeps `Cancel` free of queries: the committed level — and therefore the widget's own
   * members query, `effectiveAttribute` and the filter-sync effect — never moves while
   * the panel is open. Abandoning the draft is just dropping this value.
   */
  const [draftLevel, setDraftLevel] = useState<string | null>(null);

  const [searchValue, setSearchValue] = useState('');

  // searchFilter drives the text-search API query for list (non-date) dimensions.
  // For date dimensions this is unused — member fetch is driven by the level attribute only.
  const [searchFilter, setSearchFilter] = useState<Filter>(() =>
    attribute.expression
      ? filterFactory.contains(attribute, '')
      : filterFactory.members(attribute, []),
  );

  // Resync the text-search filter when the DIMENSION changes. Date granularity on the
  // same expression is owned by `handleDateLevelChange` / the render sync above.
  const prevExpressionRef = useRef(attribute.expression);
  useEffect(() => {
    if (prevExpressionRef.current === attribute.expression) return;
    prevExpressionRef.current = attribute.expression;
    setSearchValue('');
    setSearchFilter(
      attribute.expression
        ? filterFactory.contains(attribute, '')
        : filterFactory.members(attribute, []),
    );
  }, [attribute]);

  const debouncedSetSearchFilter = useMemo(
    () =>
      debounce(
        (search: string) =>
          setSearchFilter(
            attribute.expression
              ? filterFactory.contains(attribute, search)
              : filterFactory.members(attribute, []),
          ),
        SEARCH_VALUE_UPDATE_DELAY,
      ),
    [attribute],
  );

  const onSearchValueChange = useCallback(
    (search: string) => {
      setSearchValue(search);
      debouncedSetSearchFilter(search);
    },
    [debouncedSetSearchFilter],
  );

  /* A List search does not outlive a switch to Chips: the chips have no server search, and a
     search left behind would come back with the List. Reset during render, when the type changes,
     so no effect has to chase it. */
  const [wasValueChips, setWasValueChips] = useState(isValueChips);
  if (wasValueChips !== isValueChips) {
    setWasValueChips(isValueChips);
    if (isValueChips && searchValue !== '') {
      debouncedSetSearchFilter.cancel();
      setSearchValue('');
      setSearchFilter(
        attribute.expression
          ? filterFactory.contains(attribute, '')
          : filterFactory.members(attribute, []),
      );
    }
  }

  // List mode only. Condition mode publishes TextFilters; feeding those into the
  // members synchronizer would read `.members` off a text filter and break.
  const membersFilterFromProps =
    isConditionMode ||
    isRankMode ||
    !filterFromProps ||
    !Array.isArray((filterFromProps as MembersFilter).members)
      ? null
      : (filterFromProps as MembersFilter);

  // Cast rationale: the 'members' filter type UI operates on MembersFilter; a
  // non-members filter injected for the same dimension is intentionally taken
  // over as a members filter on first user selection (same-dim override
  // semantics), preserving its guid via withMembersFilterSelection.
  /* `onFilterUpdate` is an OPTIONAL prop and the hook calls it on every publish, so an
     omitted callback has to be absorbed here. It previously reached the hook through a cast
     that claimed it was always a function, which turned "host did not pass one" into a
     `TypeError` the first time anything was applied — silent only because no path had
     published without it before. */
  const publishToHost = useCallback(
    (nextFilter: MembersFilter) => updateFilterFromProps?.(nextFilter),
    [updateFilterFromProps],
  );

  /**
   * Condition and Rank Apply: publish the filter first, then move the widget level when the
   * published grain differs from the host attribute.
   *
   * Order is the reverse of List/Calendar. Those hosts discard any selection captured
   * against the old level on `dateLevel/changed`, so level must win first. Date Condition
   * is self-describing — the filter already carries Days/Weeks/… — and a preceding
   * `dateLevel/changed` remounts the Angular canvas around include-all and drops Apply.
   * Filter-then-level keeps the Apply, then aligns widget metadata so a sibling List on
   * the same dimension cannot adopt this filter or inherit its grain.
   */
  const publishConditionFilter = useCallback(
    (nextFilter: Filter | null) => {
      updateFilterFromProps?.(nextFilter);
      if (
        !nextFilter?.attribute ||
        !isLevelAttribute(nextFilter.attribute) ||
        !isLevelAttribute(attribute) ||
        nextFilter.attribute.expression !== attribute.expression
      ) {
        return;
      }
      const hostGrain = attribute.granularity ?? DateLevels.Years;
      if (nextFilter.attribute.granularity === hostGrain) return;
      onDateLevelChange?.(nextFilter.attribute);
      setDateGranularity(nextFilter.attribute.granularity);
    },
    [updateFilterFromProps, attribute, onDateLevelChange],
  );

  /**
   * Range's one publish — Apply-only, like Condition, but simpler: a `DateRangeFilter` is
   * always built at Days (`range-date.ts`), so there is no filter-reported grain to follow.
   * The widget's own granularity is realigned to Days directly, the same way Calendar's
   * `handleDatePickerChange` does, and — matching the List/Calendar ordering — before the
   * filter itself, so a host that discards a selection captured against the old level on
   * `dateLevel/changed` sees the level move first.
   */
  const publishRangeFilter = useCallback(
    (nextFilter: Filter | null) => {
      if (resolvedGranularity !== DateLevels.Days) {
        onDateLevelChange?.(
          createLevelAttribute(attribute as DimensionalLevelAttribute, DateLevels.Days, t),
        );
        setDateGranularity(DateLevels.Days);
      }
      updateFilterFromProps?.(nextFilter);
    },
    [resolvedGranularity, attribute, onDateLevelChange, t, updateFilterFromProps],
  );

  /**
   * Time Frame's one publish — a picked frame becomes a `RelativeDateFilter` at the
   * frame's grain (or `null` for a cleared trigger, published as include-all by the
   * host wrapper). Like Range, the widget's own granularity is realigned before the
   * filter goes out so a host that discards a selection captured against the old
   * level on `dateLevel/changed` sees the level move first. Unlike Range (Days
   * only), the target grain here is whichever grain the picked frame belongs to.
   */
  const publishTimeFrameFilter = useCallback(
    (spec: RelativeSpec | null) => {
      if (spec === null) {
        updateFilterFromProps?.(null);
        return;
      }
      const nextFilter = timeFrameToFilter(spec, attribute, t);
      const nextLevel = (nextFilter.attribute as DimensionalLevelAttribute).granularity;
      if (nextLevel !== resolvedGranularity) {
        onDateLevelChange?.(nextFilter.attribute);
        setDateGranularity(nextLevel);
      }
      updateFilterFromProps?.(nextFilter);
    },
    [attribute, resolvedGranularity, onDateLevelChange, t, updateFilterFromProps],
  );

  // Cast rationale for the seed: see the note above about same-dim override semantics.
  const { filter, updateFilter: publishFilter } = useSynchronizedFilter<MembersFilter>(
    membersFilterFromProps,
    publishToHost,
    () =>
      filterFactory.members(effectiveAttribute, [], {
        enableMultiSelection: isMultiselect,
      }) as MembersFilter,
  );

  /**
   * How the widget's own restriction has to be carried by what it publishes.
   *
   * Read from `dimensionFilters` and not `parentFilters`: the latter also holds the dashboard
   * filters the widget opted in to, which are transient dashboard state and must not be baked
   * into the widget's filter — a selection frozen against them would stop tracking the dashboard.
   */
  const backgroundFilter = useMemo(
    () => asBackgroundFilter(dimensionFilters ?? [], effectiveAttribute),
    [dimensionFilters, effectiveAttribute],
  );

  /**
   * Every publish goes through here, so the restriction rides along on the filter's config the
   * same way the dashboard filter panel carries one — and survives select-all, which is
   * representational (`members: []`) and would otherwise widen to the whole dimension.
   *
   * Authoritative wherever the host declares `dimensionFilters`: there they are the only thing
   * that says what restricts this widget, so a restriction already on the filter is an echo of an
   * earlier publish and is replaced — including with nothing, once its dimension filter is
   * deleted. A caller that declares none is passing a filter the widget did not author, and its
   * background filter is left exactly as given.
   */
  const updateFilter = useCallback(
    (next: MembersFilter) =>
      publishFilter(dimensionFilters ? withBackgroundFilter(backgroundFilter)(next) : next),
    [publishFilter, dimensionFilters, backgroundFilter],
  );

  // Rebuild when dimension or date granularity changes. Filter is seeded once, so
  // expression-only comparison misses host level pushes (empty→Quarters or
  // Years→Quarters) while the seeded filter still carries the previous level.
  // Preserve members + excludeMembers — clearing them flashes "Set filter" after
  // select-all when createLevelAttribute briefly differs from filter.attribute.
  useEffect(() => {
    if (!updateFilterFromProps) return;
    /* Condition, Range and Time Frame publish Text/Numeric/DateRange/RelativeDate filters,
       not members. Rebuilding a MembersFilter here when the grain moves (Before → Days, or
       a Time Frame pick that re-levels) overwrote the Apply payload, so the host stored
       include-all and the trigger came back as Set filter. Range hits this exact path via
       its own `publishRangeFilter`'s `setDateGranularity` call, and Time Frame hits it via
       `publishTimeFrameFilter` the same way — without this guard the grain move would fire
       right back through here and clobber the just-published relative filter with an empty
       MembersFilter. */
    if (isConditionMode || isRankMode || isRangeMode || isNumberRangeMode || isTimeFrameMode) {
      return;
    }
    if (isSameAttribute(filter.attribute, effectiveAttribute)) return;
    updateFilter(
      // Cast rationale: filterFactory.members returns the base Filter type but always
      // constructs a MembersFilter (same as the createEmptyFilter seed above).
      filterFactory.members(effectiveAttribute, filter.members, {
        guid: filter.config.guid,
        excludeMembers: filter.config.excludeMembers,
        deactivatedMembers: filter.config.deactivatedMembers,
        backgroundFilter: filter.config.backgroundFilter,
        enableMultiSelection: isMultiselect,
        // A rebuild nobody asked for keeps a switched-off filter off, and a locked one locked.
        disabled: filter.config.disabled,
        locked: filter.config.locked,
      }) as MembersFilter,
    );
  }, [
    filter,
    effectiveAttribute,
    isMultiselect,
    isConditionMode,
    isRankMode,
    isRangeMode,
    isNumberRangeMode,
    isTimeFrameMode,
    updateFilter,
    updateFilterFromProps,
  ]);

  /**
   * Scoping for both member queries. The text search belongs here for date dimensions too:
   * the date panel offers a search box over its value list, so leaving it out left that box
   * updating the input and filtering nothing.
   */
  /* Chips query the whole column: they have no server search, so a List search must not narrow
     what they offer — nor what the cleanup of values the column no longer has reads as the column. */
  const memberQueryParentFilters = useMemo(
    () => (isValueChips ? parentFilters : [...parentFilters, searchFilter]),
    [parentFilters, searchFilter, isValueChips],
  );

  const membersQueryAligned =
    !isConditionMode &&
    !isRankMode &&
    !isRangeMode &&
    !isNumberRangeMode &&
    !isTimeFrameMode &&
    Boolean(effectiveAttribute.expression) &&
    isSameAttribute(filter.attribute, effectiveAttribute);

  /**
   * The filter the member query runs on: the widget's own, moved to newest-first for a date
   * dimension so the freshest periods head the list.
   *
   * Stated here rather than inherited from the attribute the filter arrives with, which is
   * only sorted by accident — jaql translation defaults a datetime filter to descending, but
   * a level attribute built for a newly picked level or dimension carries no sort at all, and
   * the engine then answers oldest-first. Same order the filter editor popover asks for.
   *
   * Query-only, and deliberately not folded into `effectiveAttribute`: the order is how this
   * widget reads the dimension, not part of what the dashboard is filtered by, so it stays out
   * of the jaql the host persists and out of the attribute its linked-filter lookups key on.
   */
  const membersQueryFilter = useMemo(() => {
    /* The restriction reaches the query through `parentFilters` and nowhere else. Reading it off
       the filter as well would apply it twice, and — because the widget is what wrote it there —
       would make the list narrow itself: the nested clause outlives the dimension filter that
       produced it, comes back in on the next seed, and the list never widens again. */
    const queryFilter = withoutBackgroundFilter(filter);
    if (!isDateAttribute || queryFilter.attribute.getSort() === Sort.Descending) {
      return queryFilter;
    }
    return filterFactory.members(
      queryFilter.attribute.sort(Sort.Descending),
      queryFilter.members,
      queryFilter.config,
      // Cast rationale: filterFactory.members returns the base Filter type but always
      // constructs a MembersFilter.
    ) as MembersFilter;
  }, [isDateAttribute, filter]);

  const {
    data,
    isError: membersFailed,
    loadMore: loadMoreMembers,
    isLoading: membersLoading,
    isAllItemsLoaded: membersAllItemsLoaded,
    totalMembersCount,
  } = useGetFilterMembersInternal({
    filter: membersQueryFilter,
    defaultDataSource: dataSource,
    // Date dimensions: skip the text-search parentFilter — granularity handles scoping.
    parentFilters: memberQueryParentFilters,
    /* The List keeps a selected value outside the loaded page in view, first. Chips show their
       own values only: a value outside them is no chip, so nothing is selected. */
    allowMissingMembers: !isValueChips,
    count: QUERY_MEMBERS_COUNT,
    includeTotalCount: true,
    // No dimension picked yet (the editor mounts the dropdown before one exists) —
    // an empty-dim query is rejected by the analytical engine ("Jaql element
    // doesn't contain dim"), so keep it disabled until a real attribute arrives.
    // Matching expression + date level (via isSameAttribute) suppresses the
    // transient render between a prop swap and the rebuilding effect above.
    enabled: membersQueryAligned,
  });

  // `useExecuteQueryInternal` keeps prior rows while params change / query is
  // disabled — drop them so the list does not flash members from the previous
  // date level (e.g. Years) under an already-updated Quarters UI.
  const alignedMembersData = membersQueryAligned ? data : undefined;

  /* A failure belongs to the query that produced it, and the members hook does not say which one
     that was: it keeps `isError` with `isLoading` false through the render that changes the query,
     until its own effect starts the next one. Alignment alone does not catch that render — the
     rebuilt filter and the new attribute are already in step there — so a failure read on the
     render that changed the query is the previous query's. The data above needs no such guard:
     the hook reports `isLoading` for a changed query while it keeps the previous rows.

     Keyed on what the members query actually runs with — the dimension it asks for and the
     filters that scope it — and compared the way the query hook compares its own params, rather
     than on the identity of the assembled `membersQueryFilter`: that filter is rebuilt whenever
     the selection changes, which asks for exactly the same members, and the rebuild would drop
     readiness and raise it again on the next render, handing the host a second `onReady` for one
     drawn state. The widget's own restriction needs no entry here: `membersQueryFilter` carries
     none, and it reaches the query through `memberQueryParentFilters` like every other scope. */
  const membersQueryParams = useMemo(
    () => ({ dimensions: [membersQueryFilter.attribute], filters: memberQueryParentFilters }),
    [membersQueryFilter, memberQueryParentFilters],
  );
  const previousMembersQueryParams = usePrevious(membersQueryParams);
  const membersQueryJustChanged =
    previousMembersQueryParams !== undefined &&
    haveQueryParamsChanged(previousMembersQueryParams, membersQueryParams);

  /* A failed members query is rendered inline — the list stays empty, nothing is thrown and the
     widget's `onError` never runs — so it is a drawn state, not a pending one. Aligned like the
     data above: a failure from the previous dimension or date level must not report the current
     one as drawn. */
  const alignedMembersFailed = membersQueryAligned && membersFailed && !membersQueryJustChanged;

  /**
   * The date panel's own members query, for a level the reader is drafting.
   *
   * Its own query rather than moving the one above, because a drafted level is not the
   * widget's level: browsing Quarters must not disturb what the closed trigger reads, and
   * abandoning the draft must not cost a request to get back. It runs only while a
   * different level is actually drafted, and asks for members at that level alone — the
   * filter it carries has no members of its own, since changing level empties the
   * selection anyway.
   */
  const draftLevelFilter = useMemo(() => {
    if (!isDateAttribute || draftLevel === null || draftLevel === resolvedGranularity) {
      return null;
    }
    return filterFactory.members(
      // Newest-first, for the same reason the committed level's query is — a level attribute
      // built here has no sort of its own to inherit.
      createLevelAttribute(
        // Cast rationale: the date panel only renders for datetime attributes.
        attribute as DimensionalLevelAttribute,
        draftLevel,
        t,
      ).sort(Sort.Descending),
      [],
      { enableMultiSelection: isMultiselect },
      // Cast rationale: filterFactory.members returns the base Filter type but always
      // constructs a MembersFilter.
    ) as MembersFilter;
  }, [isDateAttribute, draftLevel, resolvedGranularity, attribute, isMultiselect, t]);

  const {
    data: draftData,
    loadMore: loadMoreDraftMembers,
    isLoading: draftMembersLoading,
    isAllItemsLoaded: draftAllItemsLoaded,
    totalMembersCount: draftTotalMembersCount,
  } = useGetFilterMembersInternal({
    filter: draftLevelFilter ?? membersQueryFilter,
    defaultDataSource: dataSource,
    parentFilters: memberQueryParentFilters,
    allowMissingMembers: true,
    count: QUERY_MEMBERS_COUNT,
    includeTotalCount: true,
    enabled: draftLevelFilter !== null,
  });

  /** The member page the date panel shows: the drafted level's when there is one. */
  const dateMembers = useMemo(
    () =>
      draftLevelFilter
        ? {
            allMembers: draftData?.allMembers ?? [],
            loadMore: loadMoreDraftMembers,
            isLoading: draftMembersLoading,
            allItemsLoaded: Boolean(draftAllItemsLoaded),
            totalMembersCount: draftTotalMembersCount,
          }
        : {
            allMembers: alignedMembersData?.allMembers ?? [],
            loadMore: loadMoreMembers,
            isLoading: membersLoading,
            allItemsLoaded: Boolean(membersAllItemsLoaded),
            totalMembersCount,
          },
    [
      draftLevelFilter,
      draftData,
      loadMoreDraftMembers,
      draftMembersLoading,
      draftAllItemsLoaded,
      draftTotalMembersCount,
      alignedMembersData,
      loadMoreMembers,
      membersLoading,
      membersAllItemsLoaded,
      totalMembersCount,
    ],
  );

  /* Terminal at once in every mode that publishes its own filter and runs no members query —
     the same list `membersQueryAligned` above excludes, so the two must be read together: a mode
     missing here waits for members that are never requested and signals nothing at all.

     No dimension is terminal too, in both of its empty states: the dashboard's "Set up filter"
     button and the editor's illustration are each drawn at once, ask for nothing and change only
     when the host picks a dimension. Signalled from here rather than from the empty state itself,
     so the widget has one readiness gate and neither branch can be left out of it. */
  const hasNoDimension = !attribute.expression;
  useFireOnReady(
    hasNoDimension ||
      isConditionMode ||
      isRankMode ||
      isRangeMode ||
      isNumberRangeMode ||
      isTimeFrameMode ||
      (!membersLoading && (alignedMembersData !== undefined || alignedMembersFailed)),
    onReady,
  );

  const { selectedMembers, allMembers, excludeMembers } = alignedMembersData ?? {
    selectedMembers: [],
    allMembers: [],
    // Prefer the synchronized filter flag — falling back to `false` flashes
    // "Set filter" for select-all while the members query is still aligning.
    excludeMembers: filter.config.excludeMembers,
  };

  const selectedCount = useMemo(
    () => selectedMembers.filter((m) => !m.inactive).length,
    [selectedMembers],
  );

  /** The selection as rendered; falls back to the filter's own members before it aligns. */
  const activeMemberKeys = useMemo(() => {
    const keys = selectedMembers.filter((member) => !member.inactive).map((member) => member.key);
    return keys.length > 0 ? keys : filter.members;
  }, [selectedMembers, filter.members]);

  /**
   * Follows the widget's own `isMultiselect` setting when it is toggled live (widget editor
   * / standalone). The filter's `enableMultiSelection` is seeded once, so without this the
   * toggle would be ignored. Turning it off also drops the selection to a single member —
   * a single-select control cannot hold several — keeping the first in sort order, which
   * for Day members is the earliest day. Turning it back on keeps what is selected.
   *
   * Gated on the toggle actually changing, which is what keeps it from fighting
   * {@link getEffectiveMultiselect}: a selection widened from outside (cross-filtering)
   * arrives with no change of setting, so it is left alone and shown rather than truncated.
   *
   * It reduces the selection as RENDERED, not the filter's own `members`. A widget still
   * being created has no linked filter behind it, so its members never reach the
   * synchronized filter and reducing that empty list published nothing at all.
   */
  const prevIsMultiselect = usePrevious(isMultiselect);
  useEffect(() => {
    if (prevIsMultiselect === undefined || prevIsMultiselect === isMultiselect) return;
    /* Chips are single select whatever the setting holds, and publish one value per pick; a
       reduction here would race the host's own reset on a type switch. */
    if (isValueChips) return;
    const nextMembers = isMultiselect
      ? activeMemberKeys
      : asSingleSelectionMembers(activeMemberKeys);
    updateFilter(
      // Cast rationale: filterFactory.members returns the base Filter type but always
      // constructs a MembersFilter (same as createEmptyFilter / withMembersFilterSelection).
      filterFactory.members(filter.attribute, nextMembers, {
        guid: filter.config.guid,
        excludeMembers: filter.config.excludeMembers,
        deactivatedMembers: filter.config.deactivatedMembers,
        backgroundFilter: filter.config.backgroundFilter,
        enableMultiSelection: isMultiselect,
        disabled: filter.config.disabled,
        locked: filter.config.locked,
      }) as MembersFilter,
    );
  }, [isMultiselect, prevIsMultiselect, activeMemberKeys, filter, updateFilter, isValueChips]);

  /* Chips ignore `isMultiselect`, as the other single-select types do. */
  const effectiveMultiselect =
    !isValueChips && getEffectiveMultiselect(isMultiselect, selectedCount);

  /**
   * A chip pick: a members filter holding that value alone, single select — the clause a
   * single-select List publishes — or, for `null` (the selected chip clicked again), include-all.
   * Whatever the filter held before goes, several values or an exclude included.
   */
  const handleChipPick = useCallback(
    (key: string | null) => {
      const next = withMembersFilterSelection(
        filter,
        key === null
          ? asSelectAllSelection()
          : { selectedMembers: [{ key, title: key }], excludeMembers: false },
      );
      updateFilter(
        // Cast rationale: filterFactory.members returns the base Filter type but always
        // constructs a MembersFilter.
        filterFactory.members(next.attribute, next.members, {
          guid: next.config.guid,
          excludeMembers: next.config.excludeMembers,
          deactivatedMembers: next.config.deactivatedMembers,
          backgroundFilter: next.config.backgroundFilter,
          enableMultiSelection: false,
          locked: next.config.locked,
        }) as MembersFilter,
      );
    },
    [filter, updateFilter],
  );

  /* A value the chips no longer offer is dropped from the filter itself: a Dimension Filter, or a
     dashboard filter the widget follows, took it out of the column. Only once the whole column is
     loaded — a value past the first page is still in the column, and a chart may have picked it.
     An exclude names what is left out, not a value, and is left alone. Whatever stays is kept as
     it is: several values set from outside stay several. */
  useEffect(() => {
    if (
      !isValueChips ||
      !membersQueryAligned ||
      membersLoading ||
      !membersAllItemsLoaded ||
      filter.config.excludeMembers ||
      filter.members.length === 0
    ) {
      return;
    }
    const offered = new Set(allMembers.map((member) => member.key));
    const kept = filter.members.filter((member) => offered.has(String(member)));
    if (kept.length === filter.members.length) {
      return;
    }
    /* Built from the filter itself, not from a selection, so the members a host deactivated are
       carried over as they are. With no member left, active or deactivated, it is include-all —
       the select-all a click on the selected chip publishes. */
    const deactivated = filter.config.deactivatedMembers ?? [];
    updateFilter(
      // Cast rationale: filterFactory.members returns the base Filter type but always constructs a
      // MembersFilter.
      filterFactory.members(filter.attribute, kept, {
        guid: filter.config.guid,
        excludeMembers: kept.length === 0 && deactivated.length === 0,
        deactivatedMembers: deactivated,
        backgroundFilter: filter.config.backgroundFilter,
        enableMultiSelection: filter.config.enableMultiSelection,
        disabled: filter.config.disabled,
        locked: filter.config.locked,
      }) as MembersFilter,
    );
  }, [
    isValueChips,
    membersQueryAligned,
    membersLoading,
    membersAllItemsLoaded,
    filter,
    allMembers,
    updateFilter,
  ]);

  /* How many values the member list holds under the parent filters, for a host's design pane — it
     offers Chips only while there are some. Not while a search narrows the query. */
  useEffect(() => {
    if (
      !onValuesCountChange ||
      !membersQueryAligned ||
      membersLoading ||
      searchValue.length > 0 ||
      typeof totalMembersCount !== 'number'
    ) {
      return;
    }
    onValuesCountChange(totalMembersCount);
  }, [onValuesCountChange, membersQueryAligned, membersLoading, searchValue, totalMembersCount]);

  const handleListScroll = useCallback(
    ({ top, direction }: DropdownScrollEvent) => {
      if (!membersLoading && top > LIST_SCROLL_LOAD_MORE_THRESHOLD && direction === 'down') {
        loadMoreMembers(QUERY_MEMBERS_COUNT);
      }
    },
    [loadMoreMembers, membersLoading],
  );

  const handleSelectMember = useCallback(
    (member: Member, isSelected: boolean) => {
      const nextSelection = applyMemberToggle(
        { selectedMembers, excludeMembers },
        member,
        isSelected,
        {
          enableMultiSelection: effectiveMultiselect,
          loadedMembersCount: allMembers.length,
          allItemsLoaded: !!membersAllItemsLoaded,
          hasSearchFilter: searchValue.length > 0,
        },
      );
      updateFilter(withMembersFilterSelection(filter, nextSelection));
    },
    [
      selectedMembers,
      excludeMembers,
      effectiveMultiselect,
      allMembers.length,
      membersAllItemsLoaded,
      searchValue,
      filter,
      updateFilter,
    ],
  );

  /* Select-all stays the empty selection — what the control reads as Include all. The widget's
     own dimension filter rides along on the filter's config, so "all" resolves to the members it
     allows without the filter having to list them. */
  const handleSelectAll = useCallback(() => {
    updateFilter(withMembersFilterSelection(filter, asSelectAllSelection()));
  }, [filter, updateFilter]);

  const handleClearAll = useCallback(() => {
    updateFilter(withMembersFilterSelection(filter, asClearAllSelection()));
  }, [filter, updateFilter]);

  // ── Date panel draft ───────────────────────────────────────────────────────
  // The date panel is a transaction. **Nothing inside it reaches the filter until Apply**
  // — neither a member edit nor a level change — so the dashboard, its other widgets and
  // any linked filter stay untouched while the panel is open. `Cancel` therefore has
  // nothing to undo and publishes nothing at all.
  //
  // The level is bufferable because `dateQueryFilter` below, not the committed filter,
  // feeds the members query: the value list follows the drafted level while the filter
  // still carries the committed one.
  const [dateDraft, setDateDraft] = useState<MembersFilterSelection | null>(null);

  const dateSelection = useMemo<MembersFilterSelection>(
    () => dateDraft ?? { selectedMembers, excludeMembers },
    [dateDraft, selectedMembers, excludeMembers],
  );

  const handleDraftSelectMember = useCallback(
    (member: Member, isSelected: boolean) => {
      setDateDraft(
        /* Counts come from the page the panel is showing, which is the drafted level's when
           there is one — collapsing to select-all on the committed level's totals would be
           deciding "every member is ticked" from a different level's list. */
        applyMemberToggle(dateSelection, member, isSelected, {
          enableMultiSelection: effectiveMultiselect,
          loadedMembersCount: dateMembers.allMembers.length,
          allItemsLoaded: dateMembers.allItemsLoaded,
          hasSearchFilter: searchValue.length > 0,
        }),
      );
    },
    [dateSelection, effectiveMultiselect, dateMembers, searchValue.length],
  );

  const handleDraftSelectAll = useCallback(() => setDateDraft(asSelectAllSelection()), []);
  const handleDraftClearAll = useCallback(() => setDateDraft(asClearAllSelection()), []);

  /**
   * The closed trigger's ✕ on the date control.
   *
   * Publishes at once, unlike everything inside the panel: there is no panel open and so no
   * `Apply` coming, and a ✕ that only blanked the box would leave the dashboard filtered by
   * something the widget no longer shows. Any draft is dropped with it, so a level the
   * reader was trying is not committed as a side effect of clearing.
   */
  const handleDateClearFilter = useCallback(() => {
    setDraftLevel(null);
    setDateDraft(null);
    updateFilter(withMembersFilterSelection(filter, asClearAllSelection()));
  }, [filter, updateFilter]);

  // The one publish the panel makes. The level goes in here too, so a drafted level and
  // its members land in a single filter update rather than two.
  const handleDateApply = useCallback(() => {
    const committedLevel = draftLevel ?? resolvedGranularity;
    const levelAttribute = createLevelAttribute(
      // Cast rationale: the date panel only renders for datetime attributes.
      attribute as DimensionalLevelAttribute,
      committedLevel,
      t,
    );
    /* Moved to the drafted level first, then handed to the same helper the flat control
       uses, so both controls emit an identical payload for an identical selection. Doing
       the member split here instead would quietly diverge: the helper re-derives
       `deactivatedMembers` from the selection and takes `enableMultiSelection` from the
       filter's own config, neither of which is a pass-through of the previous filter. */
    const atDraftedLevel = filterFactory.members(levelAttribute, filter.members, {
      guid: filter.config.guid,
      excludeMembers: filter.config.excludeMembers,
      deactivatedMembers: filter.config.deactivatedMembers,
      backgroundFilter: filter.config.backgroundFilter,
      enableMultiSelection: filter.config.enableMultiSelection,
      locked: filter.config.locked,
      // Cast rationale: filterFactory.members returns the base Filter type but always
      // constructs a MembersFilter.
    }) as MembersFilter;

    if (draftLevel !== null) {
      /* The level is reported BEFORE the filter, and the order is load-bearing for hosts
         that rewrite dimension granularity on `dateLevel/changed` and discard any selection
         captured against the old level — a filter published first would be thrown away by
         the level event that followed it. Reporting the level first also lets the host
         resolve the previous linked filter by its old dim+level key before the jaql is
         rewritten. Apply commits both halves at once, so this is the only ordering that
         works; a level change on its own used to arrive before any selection, which is why
         the old sequence was safe by construction. */
      onDateLevelChange?.(levelAttribute);
      // Only now does the committed level move, which is also when the widget's own
      // members query follows it — once, as part of the commit.
      setDateGranularity(draftLevel);
    }

    updateFilter(withMembersFilterSelection(atDraftedLevel, dateSelection));
    setDraftLevel(null);
    setDateDraft(null);
  }, [
    attribute,
    resolvedGranularity,
    draftLevel,
    dateSelection,
    filter.config,
    filter.members,
    updateFilter,
    onDateLevelChange,
    t,
  ]);

  /* What the dimension covers, at Day granularity — the same lookup the dashboard filter
     editor's calendar uses, so the two agree on the span. It aims the calendar's
     Earliest / Latest chips and greys the days beyond the data; it never blocks a pick,
     because the base can be queried past its current edges. Only asked for while the
     calendar is the control on screen. */
  const needsDayStats =
    isCalendarMode || isRangeMode || isTimeFrameMode || (isConditionMode && isDateAttribute);
  const { data: dayStats } = useGetAttributeStats<DatetimeAttributeStats>({
    /* Day-span stats aim Earliest / Latest chips on the calendar, on Range's own fields,
       and on date Condition anchors. Text/numeric Condition never asks, so the query stays
       disabled. */
    attribute: useMemo(
      () =>
        needsDayStats
          ? createLevelAttribute(attribute as DimensionalLevelAttribute, DateLevels.Days, t)
          : attribute,
      [needsDayStats, attribute, t],
    ),
    filters: parentFilters,
    enabled: needsDayStats && Boolean(attribute.expression),
    ...(dataSource && { defaultDataSource: dataSource }),
  });

  /* The numeric column's own min / max — the numeric Range's placeholders and slider span.
     Same lookup and the same `parentFilters` the day span above uses, so
     the widget's Dimension Filters narrow it and dashboard filters count only when the widget
     opts in (invariant #12). */
  const { data: numberStats } = useGetAttributeStats<NumericAttributeStats>({
    attribute,
    filters: parentFilters,
    enabled: isNumberRangeMode && Boolean(attribute.expression),
    ...(dataSource && { defaultDataSource: dataSource }),
  });

  /**
   * The calendar's one publish. It fires only on Apply or Enter, so unlike the List panel
   * there is no separate draft to hold here — the control owns its own.
   *
   * The filter is rebuilt at Day granularity and handed to the same helper the List
   * control commits through, so an identical set of days produces an identical payload
   * whichever control chose them.
   */
  const handleDatePickerChange = useCallback(
    (texts: string[]) => {
      const dayAttribute = createLevelAttribute(
        // Cast rationale: the calendar only renders for datetime attributes.
        attribute as DimensionalLevelAttribute,
        DateLevels.Days,
        t,
      );
      const atDayLevel = filterFactory.members(dayAttribute, [], {
        guid: filter.config.guid,
        backgroundFilter: filter.config.backgroundFilter,
        enableMultiSelection: filter.config.enableMultiSelection,
        locked: filter.config.locked,
        // Cast rationale: filterFactory.members returns the base Filter type but always
        // constructs a MembersFilter.
      }) as MembersFilter;

      /* The level is reported before the filter, matching the List panel: a host that
         rewrites dimension granularity on `dateLevel/changed` discards any selection
         captured against the old level, so a filter published first would be thrown away. */
      if (resolvedGranularity !== DateLevels.Days) {
        onDateLevelChange?.(dayAttribute);
        setDateGranularity(DateLevels.Days);
      }

      /* Chronological, which for these members is a plain sort: they are ISO days, whose
         lexicographic order is their calendar order. Publishing them sorted keeps the
         payload stable however the days were picked, and makes "the first member" mean
         "the earliest day" for every host that truncates a multi-selection to one. */
      const members = asDateMembers(dateMask, texts).sort();

      updateFilter(
        withMembersFilterSelection(atDayLevel, {
          selectedMembers: members.map((key) => ({
            key,
            // The day as the calendar spells it, which is what a host shows in a tagline.
            title: asDateText(dateMask, key) ?? key,
          })),
          excludeMembers: false,
        }),
      );
    },
    [
      attribute,
      dateMask,
      filter.config,
      resolvedGranularity,
      updateFilter,
      onDateLevelChange,
      setDateGranularity,
      t,
    ],
  );

  /**
   * Abandoning the draft, in full: drop the drafted level and the drafted selection.
   *
   * Nothing was published and the committed level never moved, so there is no filter
   * update to reverse and no query to re-run — the widget is already in the state the
   * panel opened on.
   */
  const handleDateCancel = useCallback(() => {
    setDraftLevel(null);
    setDateDraft(null);
  }, []);

  // ── Date level change ──────────────────────────────────────────────────────
  const translatedGranularities = useMemo(() => {
    const excluded = new Set(excludedDateLevels ?? []);
    const offered = granularities.filter((g) => !excluded.has(g.value));
    /* Always surface the level the widget is currently on — even when another filter
       already claims it — so the control still names its selection while the rest of
       the busy levels stay hidden. */
    const current =
      isDateAttribute && !offered.some((g) => g.value === resolvedGranularity)
        ? granularities.find((g) => g.value === resolvedGranularity)
        : undefined;
    const levels = current ? [current, ...offered] : offered;
    return levels.map((g) => ({ ...g, displayValue: t(g.displayValue) }));
  }, [t, excludedDateLevels, isDateAttribute, resolvedGranularity]);

  /**
   * The date panel drafting a level. Nothing leaves the widget: the committed level, the
   * members query and the filter all stay where they are until `Apply`.
   *
   * The periods belong to the level that produced them — `Q3 2025` is not a month — so
   * the drafted selection empties with the level rather than lingering over a list that
   * no longer offers it.
   */
  const handleDraftLevelChange = useCallback((newGranularity: string) => {
    setDraftLevel(newGranularity);
    setDateDraft(asClearAllSelection());
  }, []);

  const placeholder = t('filterWidget.placeholders.setFilter');

  // The level list the date panel offers, and the current level's own name — both from
  // the already-translated, already-excluded granularities.
  const levelItems = useMemo(
    () => translatedGranularities.map((g) => ({ id: g.value, label: g.displayValue })),
    [translatedGranularities],
  );
  /** The name of the level the panel is showing — the drafted one when there is one. */
  const draftLevelLabel = useMemo(() => {
    const level = draftLevel ?? resolvedGranularity;
    return translatedGranularities.find((g) => g.value === level)?.displayValue ?? level;
  }, [translatedGranularities, draftLevel, resolvedGranularity]);

  /** Paging for the panel's list, which may be the drafted level's rather than the widget's. */
  const handleDateListScroll = useCallback(
    ({ top, direction }: DropdownScrollEvent) => {
      if (!dateMembers.isLoading && top > LIST_SCROLL_LOAD_MORE_THRESHOLD && direction === 'down') {
        dateMembers.loadMore(QUERY_MEMBERS_COUNT);
      }
    },
    [dateMembers],
  );

  // When no dimension has been selected yet (placeholder attribute with empty expression),
  // render a compact dashboard setup button or the editor illustration — never a broken query.
  // All hooks are called above unconditionally to satisfy the Rules of Hooks.
  const layout = inRow ? ROW_FILTER_WIDGET_DESIGN : membersFilterWidgetDesign;
  /* The two steps and the placement are resolved against the defaults; the colours go to
     the controls as the style itself, so a colour it never set can still fall through to
     the dashboard theme (see `useFieldPalette`) rather than to a default that would
     silently outrank it. */
  const { tokens, containerAlign } = resolveFilterWidgetControlStyle(controlStyleOptions);

  const membersSelect = (
    <FilterSelect
      members={allMembers}
      selectedMembers={selectedMembers}
      excludeMembers={excludeMembers}
      enableMultiSelection={effectiveMultiselect}
      isMembersLoading={membersLoading}
      searchValue={searchValue}
      onSearchValueChange={onSearchValueChange}
      /* Chips fall back to this control while their values load or when there are none, and
         never search the server or page — so neither does the fallback. */
      showSearch={!isDateAttribute && !isValueChips}
      onSelectMember={handleSelectMember}
      onSelectAll={handleSelectAll}
      onClearAll={handleClearAll}
      onListScroll={isValueChips ? undefined : handleListScroll}
      placeholder={placeholder}
      width="100%"
      size={tokens.size}
      radius={tokens.cornerRadius}
      controlStyle={controlStyleOptions}
      totalMembersCount={searchValue.length === 0 ? totalMembersCount : undefined}
      disabled={disabled}
    />
  );

  /**
   * The Time Frame curated set, read through the guard: unknown keys dropped, order
   * canonical, fewer than 2 valid keys falls back to the default 11. Computed
   * unconditionally so its identity is stable — the branch below reads it only in
   * Time Frame mode.
   */
  const timeFrameCurated = useMemo(() => readTimeFramesInput(timeFrames), [timeFrames]);

  /**
   * The linked filter as a frame from the curated set — `undefined` if the filter
   * is not a `RelativeDateFilter`, or matches no curated frame. A picked frame
   * withdrawn from the set resets to `Set filter`, and a stored clause that matches
   * no curated frame seeds as nothing-selected rather than an invented row.
   * MembersFilter and include-all read as no selection.
   */
  const timeFrameSelected = useMemo(
    () => (isTimeFrameMode ? filterToTimeFrame(filterFromProps, timeFrameCurated) : undefined),
    [isTimeFrameMode, filterFromProps, timeFrameCurated],
  );
  const timeFrameSelectedKey = timeFrameSelected ? specKey(timeFrameSelected) : undefined;

  /**
   * What the control offers: the curated set minus frames on a level another filter already
   * claims (`excludedDateLevels`), which can leave fewer than two, or none. The selected
   * frame's grain is never dropped, so a selection stays on offer and clearable.
   */
  const timeFrameOffered = useMemo(
    () => withoutClaimedGrains(timeFrameCurated, excludedDateLevels, timeFrameSelected),
    [timeFrameCurated, excludedDateLevels, timeFrameSelected],
  );

  /* The height the control needs, its padding included — reported to a host that fits the widget to
     its content (Fusion's automatic height), so wrapped or stacked chips grow the widget instead of
     spilling out of it. */
  const { ref: contentRef, height: contentHeight } = useElementHeight<HTMLDivElement>();

  /* Either chips control on screen: it takes the widget's whole width and grows as it wraps. Value
     chips with nothing to show — loading, or no values — are the List's control instead. */
  const showsValueChips = isValueChips && allMembers.length > 0;
  const isChips = isTimeFrameChips || showsValueChips;

  /* Value chips report their height only once they are on screen: the List shown while the values
     load is not the height to fit the widget to, and a host fits it once (`fitHeight`). The flag is
     a dependency so the chips' first report goes out even at the List's height. */
  const reportsContentHeight = !isValueChips || showsValueChips;
  useEffect(() => {
    if (reportsContentHeight && contentHeight > 0) {
      onContentHeightChange?.(contentHeight);
    }
  }, [reportsContentHeight, contentHeight, onContentHeightChange]);
  /* Chips can be taller than the widget. Centred by `align-items`, they would spill out of both
     ends and over the widget header; placed by auto margins instead, they keep Align Vertically
     while they fit and overflow at the bottom only, where the body scrolls to them. */
  const chipsContainerAlign: CSSProperties = {
    ...containerAlign,
    alignItems: 'flex-start',
    overflowY: 'auto',
  };
  const chipsVerticalMargins: CSSProperties = {
    marginTop: tokens.alignVertical === 'top' ? 0 : 'auto',
    marginBottom: tokens.alignVertical === 'bottom' ? 0 : 'auto',
  };

  if (hasNoDimension) {
    const showSetup = emptyState === 'setupButton' || typeof onSetup === 'function';
    if (showSetup) {
      return (
        <FilterWidgetSetup
          onSetup={onSetup}
          controlStyleOptions={controlStyleOptions}
          attributeValueType={attributeValueType}
        />
      );
    }
    const empty = filterWidgetDesign.noDimPlaceholder;
    return (
      <div
        data-testid="filter-widget-no-dimension"
        data-filter-attribute-value-type={attributeValueType ?? 'unsupported'}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          padding: 24,
          boxSizing: BORDER_BOX,
          textAlign: 'center',
          color: empty.color,
        }}
      >
        <div
          style={{
            ...empty.title,
            marginBottom: empty.gapTitleToSubtitle,
          }}
        >
          {t('filterWidget.setupTitle', 'Set up a filter widget')}
        </div>
        <div
          style={{
            ...empty.subtitle,
            marginBottom: empty.gapSubtitleToImage,
          }}
        >
          {t('filterWidget.setupSubtitle', 'Set a dimension and configure how the filter works')}
        </div>
        <img
          src={filterWidgetSetupImage}
          alt=""
          style={{
            width: '100%',
            maxWidth: empty.imageMaxWidth,
            height: 'auto',
            display: 'block',
          }}
        />
      </div>
    );
  }

  /**
   * The padded frame every single-control type (Condition, Rank) renders inside, tagged with
   * the test id and type its verification reads.
   * @param testId - The frame's test id.
   * @param type - The filter type the frame is showing.
   * @param body - The control, or its unsupported note.
   * @returns The framed control.
   */
  const renderControlFrame = (testId: string, type: string, body: ReactNode) => (
    <div
      data-testid={testId}
      data-filter-type={type}
      data-filter-attribute-value-type={attributeValueType ?? 'unsupported'}
      style={containerAlign}
    >
      <div
        ref={contentRef}
        style={{
          padding: `${layout.padding.top}px ${layout.padding.right}px ${layout.padding.bottom}px ${layout.padding.left}px`,
          width: '100%',
          minWidth: layout.minWidth,
          maxWidth: layout.maxWidth,
          boxSizing: BORDER_BOX,
        }}
      >
        {body}
      </div>
    </div>
  );

  // Condition mode: text / numeric / date ConditionFilter; other types show unsupported.
  if (isConditionMode) {
    const isTextCondition = attributeValueType === 'text';
    const isNumericCondition = attributeValueType === 'numeric';
    const isDateCondition = attributeValueType === 'datetime';
    const attributeUnsupported =
      isTextCondition || isNumericCondition || isDateCondition
        ? null
        : attributeValueType ?? 'unsupported';
    const conditionKind = isNumericCondition ? 'numeric' : isDateCondition ? 'date' : 'text';
    /*
     * Linked filter after create / List→Condition / blank Apply is often a MembersFilter
     * (include-all `{ all: true }`, empty members, or leftover List members). Members are
     * never a Condition expression — treat any MembersFilter as an empty Condition seed.
     * Keep the stub only for real expressions this control cannot round-trip
     * (nested AND/OR, exclude, …).
     */
    const blankBackground =
      filterFromProps == null ||
      isIncludeAllMembersFilter(filterFromProps) ||
      isMembersFilter(filterFromProps);
    const conditionFilter = blankBackground
      ? null
      : isEditableTextConditionFilter(filterFromProps)
      ? filterFromProps
      : isEditableNumericConditionFilter(filterFromProps)
      ? filterFromProps
      : isEditableDateConditionFilter(filterFromProps)
      ? filterFromProps
      : null;
    const filterUnsupported = !blankBackground && conditionFilter == null;

    return renderControlFrame(
      'filter-widget-condition',
      'condition',
      <>
        {attributeUnsupported || filterUnsupported ? (
          <div data-testid="filter-widget-condition-unsupported" style={UNSUPPORTED_NOTE_STYLE}>
            {attributeUnsupported
              ? t(
                  'filterWidget.conditionUnsupported',
                  'Condition is available for text, numeric, and date fields',
                )
              : t('filterWidget.conditionNotRepresentable', 'This condition cannot be edited here')}
          </div>
        ) : (
          <ConditionFilter
            attribute={effectiveAttribute}
            conditionKind={conditionKind}
            /* The date Condition keys its unfinished draft by the linked filter's guid, so it
                 gets the blank background as is (read as an empty seed) instead of null —
                 the guid then survives a clear. Text / numeric keep the null seed. */
            filter={isDateCondition && blankBackground ? filterFromProps : conditionFilter}
            onFilterUpdate={publishConditionFilter}
            dataSource={dataSource}
            parentFilters={parentFilters}
            earliestData={dayStats?.min ? new Date(dayStats.min) : undefined}
            latestData={dayStats?.max ? new Date(dayStats.max) : undefined}
            excludedDateLevels={excludedDateLevels}
            placeholder={placeholder}
            width="100%"
            size={tokens.size}
            radius={tokens.cornerRadius}
            controlStyle={controlStyleOptions}
            disabled={disabled}
          />
        )}
      </>,
    );
  }

  // Rank mode: Top / Bottom N by the designer's measure. A foreign filter on the dimension
  // (a members selection left over from a List widget, or include-all) is a blank seed; a
  // real expression this control cannot read gets the stub rather than an empty panel that
  // looks like include-all over a filtered dashboard.
  if (isRankMode) {
    const rankBlankBackground =
      filterFromProps == null ||
      isIncludeAllMembersFilter(filterFromProps) ||
      isMembersFilter(filterFromProps);
    const rankingFilter =
      !rankBlankBackground && isRankingFilter(filterFromProps) ? filterFromProps : null;
    const rankFilterUnsupported = !rankBlankBackground && rankingFilter == null;

    return renderControlFrame(
      'filter-widget-rank',
      'rank',
      rankFilterUnsupported ? (
        <div data-testid="filter-widget-rank-unsupported" style={UNSUPPORTED_NOTE_STYLE}>
          {t('filterWidget.conditionNotRepresentable', 'This condition cannot be edited here')}
        </div>
      ) : (
        <RankFilter
          attribute={effectiveAttribute}
          rankBy={rankBy}
          filter={rankingFilter}
          onFilterUpdate={publishConditionFilter}
          excludedDateLevels={excludedDateLevels}
          width="100%"
          size={tokens.size}
          radius={tokens.cornerRadius}
          controlStyle={controlStyleOptions}
          disabled={disabled}
        />
      ),
    );
  }

  // All rows (label, list selector, date selectors) sit inside the SAME padded
  // container, so every dimension variant shares identical outer box metrics.
  // Dropdowns use width 100% / flex and follow the container as it resizes
  // between minWidth and maxWidth — no per-control pixel widths.
  return (
    <div
      data-testid="filter-widget-dropdown"
      data-filter-type={filterType ?? 'members'}
      data-filter-attribute-value-type={attributeValueType ?? 'unsupported'}
      /* The control's resolved selection mode. Exposed because it is a function of the
         widget's own setting and the member count, so which shape rendered — and why — is
         otherwise invisible from outside. */
      data-multiselect={String(effectiveMultiselect)}
      style={isChips ? chipsContainerAlign : containerAlign}
    >
      <div
        ref={contentRef}
        style={{
          padding: `${layout.padding.top}px ${layout.padding.right}px ${layout.padding.bottom}px ${layout.padding.left}px`,
          width: '100%',
          minWidth: layout.minWidth,
          maxWidth: isChips ? undefined : layout.maxWidth,
          boxSizing: BORDER_BOX,
          ...(isChips ? chipsVerticalMargins : {}),
        }}
      >
        {isCalendarMode ? (
          <div data-testid="filter-widget-date-picker">
            <DatePickerFilter
              /* The committed members, not a draft: the calendar holds its own draft and
                 only reports on Apply, so there is nothing of its own to read back. */
              /* Active members only. A deactivated member is one the host is holding
                 aside, so showing it as chosen would be wrong on its own — and worse, the
                 next Apply would republish it as active, since the calendar reports the
                 whole selection and `withMembersFilterSelection` re-splits what it is
                 given. The member count reads them the same way. */
              value={asDateTexts(
                dateMask,
                selectedMembers.filter((member) => !member.inactive).map((member) => member.key),
              )}
              onChange={handleDatePickerChange}
              multiselect={effectiveMultiselect}
              earliestData={dayStats?.min ? new Date(dayStats.min) : undefined}
              latestData={dayStats?.max ? new Date(dayStats.max) : undefined}
              width="100%"
              size={tokens.size}
              radius={tokens.cornerRadius}
              controlStyle={controlStyleOptions}
              disabled={disabled}
            />
          </div>
        ) : isRangeMode ? (
          <div data-testid="filter-widget-date-range-picker">
            {rangeFilterUnsupported ? (
              <div data-testid="filter-widget-range-unsupported" style={UNSUPPORTED_NOTE_STYLE}>
                {t('filterWidget.rangeNotRepresentable', 'This range cannot be edited here')}
              </div>
            ) : (
              <DateRangePickerFilter
                attribute={effectiveAttribute}
                filter={rangeBlankBackground ? null : filterFromProps}
                onFilterUpdate={publishRangeFilter}
                earliestData={dayStats?.min ? new Date(dayStats.min) : undefined}
                latestData={dayStats?.max ? new Date(dayStats.max) : undefined}
                width="100%"
                size={tokens.size}
                radius={tokens.cornerRadius}
                controlStyle={controlStyleOptions}
                disabled={disabled}
              />
            )}
          </div>
        ) : isNumberRangeMode ? (
          <div data-testid="filter-widget-number-range-picker">
            {numberRangeFilterUnsupported ? (
              <div data-testid="filter-widget-range-unsupported" style={UNSUPPORTED_NOTE_STYLE}>
                {t('filterWidget.rangeNotRepresentable', 'This range cannot be edited here')}
              </div>
            ) : (
              <NumberRangeFilter
                attribute={attribute}
                filter={rangeBlankBackground ? null : filterFromProps}
                onFilterUpdate={updateFilterFromProps}
                dataMin={numberStats?.min}
                dataMax={numberStats?.max}
                dataCount={numberStats?.count}
                /* One line from a 400px widget up: inside the container's padding that is the
                   content width the control gets. Stacked below it. */
                stackBelow={layout.maxWidth - layout.padding.left - layout.padding.right}
                width="100%"
                size={tokens.size}
                radius={tokens.cornerRadius}
                controlStyle={controlStyleOptions}
                disabled={disabled}
              />
            )}
          </div>
        ) : isTimeFrameChips ? (
          <div data-testid="filter-widget-time-frame">
            <TimeFrameChips
              offered={timeFrameOffered}
              selectedKey={timeFrameSelectedKey}
              onPick={publishTimeFrameFilter}
              earliestData={dayStats?.min ? new Date(dayStats.min) : undefined}
              latestData={dayStats?.max ? new Date(dayStats.max) : undefined}
              align={tokens.alignHorizontal}
              size={tokens.size}
              radius={tokens.cornerRadius}
              controlStyle={controlStyleOptions}
              disabled={disabled}
            />
          </div>
        ) : showsValueChips ? (
          <div data-testid="filter-widget-value-chips-control">
            <ValueChips
              members={allMembers}
              selectedMembers={selectedMembers}
              excludeMembers={excludeMembers}
              filterMembers={filter.members}
              onPick={handleChipPick}
              align={tokens.alignHorizontal}
              size={tokens.size}
              radius={tokens.cornerRadius}
              controlStyle={controlStyleOptions}
              disabled={disabled}
            />
          </div>
        ) : isTimeFrameMode ? (
          <div data-testid="filter-widget-time-frame">
            <TimeFrameFilter
              offered={timeFrameOffered}
              // Switched off, or every offered frame sits on a level another filter owns.
              disabled={disabled || timeFrameOffered.length === 0}
              selectedKey={timeFrameSelectedKey}
              onPick={publishTimeFrameFilter}
              earliestData={dayStats?.min ? new Date(dayStats.min) : undefined}
              latestData={dayStats?.max ? new Date(dayStats.max) : undefined}
              placeholder={placeholder}
              width="100%"
              size={tokens.size}
              radius={tokens.cornerRadius}
              controlStyle={controlStyleOptions}
            />
          </div>
        ) : isDateAttribute ? (
          <div data-testid="filter-widget-date-select">
            <PeriodFilter
              levelItems={levelItems}
              level={draftLevel ?? resolvedGranularity}
              levelLabel={draftLevelLabel}
              onLevelChange={handleDraftLevelChange}
              members={dateMembers.allMembers}
              /* Cast rationale: `MembersFilterSelection` holds them readonly; the control takes
                 a mutable array and never writes to it. */
              selectedMembers={dateSelection.selectedMembers as SelectedMember[]}
              excludeMembers={dateSelection.excludeMembers}
              enableMultiSelection={effectiveMultiselect}
              isMembersLoading={dateMembers.isLoading}
              searchValue={searchValue}
              onSearchValueChange={onSearchValueChange}
              onSelectMember={handleDraftSelectMember}
              onSelectAll={handleDraftSelectAll}
              onClearAll={handleDraftClearAll}
              onClearFilter={handleDateClearFilter}
              onListScroll={handleDateListScroll}
              totalMembersCount={
                searchValue.length === 0 ? dateMembers.totalMembersCount : undefined
              }
              onApply={handleDateApply}
              onCancel={handleDateCancel}
              placeholder={placeholder}
              width="100%"
              size={tokens.size}
              radius={tokens.cornerRadius}
              controlStyle={controlStyleOptions}
              disabled={disabled}
            />
          </div>
        ) : (
          <div data-testid="filter-widget-members-select">{membersSelect}</div>
        )}
      </div>
    </div>
  );
};
