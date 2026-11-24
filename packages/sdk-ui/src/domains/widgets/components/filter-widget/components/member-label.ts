/**
 * How the filter widget's value controls — the List and the Chips — label a member, so the two
 * show a value the way Fusion's own filter list does.
 *
 * Only the empty string needs a mask: its title is blank, which would leave a row, a chip or a
 * name in the closed box with nothing to read, see or search for. A null member already comes
 * back from the query titled `N\A`, the text Fusion shows for it too, so it is left as it is.
 */
import type { TFunction } from 'i18next';

import type { Member } from '@/domains/filters/components/member-filter-tile/members-reducer';

/**
 * A member's label: its title, or `(blank)` for an empty-string value.
 * @param title - The member's title, as the members query returns it.
 * @param t - The translation function.
 * @returns The text to show for the member.
 */
export function memberLabel(title: string, t: TFunction): string {
  return title === '' ? t('filterWidget.blankValue') : title;
}

/**
 * The members with their titles replaced by {@link memberLabel} — the same objects when no title
 * is blank, so a memoised list keeps its identity.
 * @param members - The members, or the selected members, to label.
 * @param t - The translation function.
 * @returns The members as the controls show them.
 */
export function withMemberLabels<T extends Pick<Member, 'title'>>(
  members: readonly T[],
  t: TFunction,
): readonly T[] {
  if (!members.some((member) => member.title === '')) {
    return members;
  }
  return members.map((member) =>
    member.title === '' ? { ...member, title: memberLabel(member.title, t) } : member,
  );
}
