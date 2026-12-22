import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { DateRangeFilter } from '@sisense/sdk-data';

import { FilterContentDisplay } from '@/domains/filters/components/common/filter-content-display';

type DateRangeFilterDisplayProps = {
  filter: DateRangeFilter;
};

type DisplayVariant = 'from-to' | 'only-from' | 'only-to';

/**
 * Static, uneditable text of a date range filter, to be shown when vertically aligned filter
 * tiles are collapsed.
 *
 * @param props - Date range filter to display.
 * @returns The rendered display.
 */
export const DateRangeFilterDisplay: React.FC<DateRangeFilterDisplayProps> = (props) => {
  const { filter } = props;
  const { t } = useTranslation();
  const { from, to } = filter;

  const displayVariant: DisplayVariant = from && to ? 'from-to' : from ? 'only-from' : 'only-to';

  const textContent = useMemo(() => {
    switch (displayVariant) {
      case 'from-to':
        return t('dateFilter.dateRange.fromTo', { from, to });
      case 'only-from':
        return t('dateFilter.dateRange.from', { val: from });
      case 'only-to':
        return t('dateFilter.dateRange.to', { val: to });
      default:
        return '';
    }
  }, [displayVariant, from, to, t]);

  return <FilterContentDisplay>{textContent}</FilterContentDisplay>;
};
