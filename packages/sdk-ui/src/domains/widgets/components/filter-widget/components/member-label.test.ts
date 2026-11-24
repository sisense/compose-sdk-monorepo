import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';

import { memberLabel, withMemberLabels } from './member-label';

const t = ((key: string) => key) as unknown as TFunction;

describe('memberLabel', () => {
  it('labels an empty-string value "(blank)"', () => {
    expect(memberLabel('', t)).toBe('filterWidget.blankValue');
  });

  it('keeps every other title, the `N\\A` of a null value included', () => {
    expect(memberLabel('Books', t)).toBe('Books');
    expect(memberLabel('N\\A', t)).toBe('N\\A');
    expect(memberLabel(' ', t)).toBe(' ');
  });
});

describe('withMemberLabels', () => {
  it('relabels only the blank members and keeps their keys', () => {
    expect(
      withMemberLabels(
        [
          { key: '', title: '' },
          { key: 'Books', title: 'Books' },
        ],
        t,
      ),
    ).toEqual([
      { key: '', title: 'filterWidget.blankValue' },
      { key: 'Books', title: 'Books' },
    ]);
  });

  it('returns the same list when no title is blank', () => {
    const members = [{ key: 'Books', title: 'Books' }];
    expect(withMemberLabels(members, t)).toBe(members);
  });
});
