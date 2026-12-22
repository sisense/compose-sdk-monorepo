/**
 * Chips — a text or numeric column's values laid out as a row of chips, one value at a time. A thin
 * adapter over the generic `Chips`: each value of the members query's first page becomes a chip
 * keyed by its member key and labelled exactly as the List labels it (see `member-label.ts`).
 *
 * Same values and the same publish as a single-select List — `filter-widget-dropdown.tsx` feeds both
 * from one query. The differences are the chips' own: a click on the selected chip clears the
 * filter, there is no paging and no server search, and the `+N` menu's search filters the values
 * already loaded.
 */
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type {
  Member,
  SelectedMember,
} from '@/domains/filters/components/member-filter-tile/members-reducer';

import { Chips } from './components/chips';
import type { ChipItem } from './components/chips';
import type { FieldOwnProps } from './components/field';
import { memberLabel } from './components/member-label';
import type { FilterWidgetControlAlignHorizontal } from './types';

/** Props of the value chips control. */
export type ValueChipsProps = Pick<
  FieldOwnProps,
  'size' | 'radius' | 'controlStyle' | 'className'
> & {
  /** The values on offer — the members query's first page. */
  members: readonly Member[];
  /** The linked filter's selected members, as the members query reads them. */
  selectedMembers: readonly SelectedMember[];
  /** Whether the linked filter is an exclude. */
  excludeMembers: boolean;
  /**
   * The linked filter's own member keys, in the order they were saved — what "the first selected
   * value" means when the filter holds several. `selectedMembers` cannot tell: it follows the
   * chips' order.
   */
  filterMembers?: readonly unknown[];
  /** Commits a picked value's key, or `null` to clear the filter. */
  onPick: (key: string | null) => void;
  /** Filter Style's Align Horizontally — where the chips sit in the widget's width. */
  align?: FilterWidgetControlAlignHorizontal;
  /** Draws the chips disabled and inert, the selection still readable (see `Chips`). */
  disabled?: boolean;
};

/** The prefix of every value chips test id, such as `filter-widget-value-chips`. */
const TEST_ID_PREFIX = 'filter-widget-value';

/**
 * The value the chips show as selected. Chips are single select, but the linked filter can reach
 * them holding several values — a chart's cross-filter, the filters panel, an adopted filter — and
 * then the first of them, in the order the filter saved them, is the selected chip; nothing is
 * published until the reader picks. An exclude names what is left out, not a value, so nothing is
 * selected.
 *
 * @param selectedMembers - The linked filter's selected members.
 * @param excludeMembers - Whether the linked filter is an exclude.
 * @param filterMembers - The filter's members in saved order — numbers stay numbers in a saved
 *   numeric filter, so they are matched as strings; without them, the first active selected
 *   member is taken.
 * @returns The selected value's key, or `null`.
 */
export function selectedChipKey(
  selectedMembers: readonly SelectedMember[],
  excludeMembers: boolean,
  filterMembers: readonly unknown[] = [],
): string | null {
  if (excludeMembers) {
    return null;
  }
  const active = new Set(
    selectedMembers.filter((member) => !member.inactive).map((member) => member.key),
  );
  const firstSaved = filterMembers.map(String).find((key) => active.has(key));
  return firstSaved ?? selectedMembers.find((member) => !member.inactive)?.key ?? null;
}

/**
 * The value chips control.
 * @param props - The values, the selection and the pick callback; see {@link ValueChipsProps}.
 * @returns The chips row.
 */
export function ValueChips(props: ValueChipsProps) {
  const {
    members,
    selectedMembers,
    excludeMembers,
    filterMembers,
    onPick,
    align,
    size,
    radius,
    controlStyle,
    className,
    disabled,
  } = props;
  const { t } = useTranslation();

  /* Labelled as the List labels them — an empty-string value reads `(blank)`, which is also what
     it is named and searched by. A label cut off at the chip's width shows the full value on
     hover and focus. */
  const items = useMemo<ChipItem[]>(
    () =>
      members.map((member) => {
        const label = memberLabel(member.title, t);
        return { id: member.key, label, title: label };
      }),
    [members, t],
  );

  return (
    <Chips
      items={items}
      value={selectedChipKey(selectedMembers, excludeMembers, filterMembers)}
      onChange={onPick}
      ariaLabel={t('filterWidget.chips.listboxLabel')}
      moreLabel={(count) => t('filterWidget.chips.moreValues', { count })}
      testIdPrefix={TEST_ID_PREFIX}
      searchable
      titleOnlyWhenCut
      align={align}
      size={size}
      radius={radius}
      controlStyle={controlStyle}
      className={className}
      disabled={disabled}
    />
  );
}
