import type { DateRangeFilter } from '@sisense/sdk-data';
import { filterFactory } from '@sisense/sdk-data';

import { DateFilter } from '../date-filter/index.js';
import type { DateRangeFilterTileProps } from './date-range-filter-tile.js';
import type { DateLimits } from './use-date-limits.js';

type EditableDateRangeFilterProps = DateRangeFilterTileProps & {
  filter: DateRangeFilter;
  dateLimits: Required<DateLimits>;
  isOldDateRangeFilterTile?: boolean;
  disabled?: boolean;
};

/**
 * Editable Date Range Filter component for filtering data by date range.
 *
 * @param props - Filter, its attribute and change callback, parent filters, date limits, tile
 *   variant flag and disabled flag.
 * @returns The rendered date range editor.
 */
export const EditableDateRangeFilter = (props: EditableDateRangeFilterProps) => {
  const {
    filter,
    attribute,
    onChange,
    parentFilters: rawParentFilters,
    dateLimits,
    isOldDateRangeFilterTile,
    disabled,
  } = props;
  const parentFilters =
    rawParentFilters && rawParentFilters?.filter((filter) => filter && filter !== null);

  const fromDate = filter.from || dateLimits?.minDate;
  const toDate = filter.to || dateLimits?.maxDate;

  return (
    <DateFilter
      onChange={(dateFilter) => {
        const newFilter = filterFactory.dateRange(
          attribute,
          dateFilter.filter.from,
          dateFilter.filter.to,
          filter.config,
        );
        onChange(newFilter);
      }}
      value={{
        from: fromDate,
        to: toDate,
      }}
      limit={dateLimits}
      isDependent={parentFilters && parentFilters.length > 0}
      variant={isOldDateRangeFilterTile ? 'grey' : 'white'}
      disabled={disabled}
    />
  );
};
