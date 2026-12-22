import { useMemo, useState } from 'react';

import styled from '@emotion/styled';
import dayjs from 'dayjs';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';

import { CalendarHeader } from './calendar-header.js';
import { calculateNewDateRange } from './date-range-calculator.js';
import type { ButtonId } from './quick-date-selection-buttons.js';
import { QuickDateSelectionButtons } from './quick-date-selection-buttons.js';
import { StyledDatePicker } from './styled-date-picker.js';

const Container = styled.div<Themable>`
  background-color: ${({ theme }) => theme.general.popover.input.datepicker.backgroundColor};
  border-radius: ${({ theme }) => theme.general.popover.input.datepicker.cornerRadius};
  box-shadow: ${({ theme }) => theme.general.popover.input.datepicker.shadow};
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: stretch;
`;

/**
 * What a click on a calendar day selects: the start or the end of a range, a single date, or one
 * more of several dates.
 */
export type SelectorMode = 'fromSelector' | 'toSelector' | 'pointSelector' | 'multiPointsSelector';

/** Selector mode that edits one end of a date range. */
export type RangeSelectorMode = Extract<SelectorMode, 'fromSelector' | 'toSelector'>;

/**
 * Checks whether a selector mode edits one end of a date range.
 *
 * @param mode - Selector mode.
 * @returns Whether the mode is `fromSelector` or `toSelector`.
 */
export function isRangeSelectorMode(mode: SelectorMode): mode is RangeSelectorMode {
  return mode === 'fromSelector' || mode === 'toSelector';
}

/** Earliest and latest dates that can be selected. */
export type DateRangeLimits = {
  maxDate?: dayjs.Dayjs;
  minDate?: dayjs.Dayjs;
};

/** Date range with Day.js start and end dates. */
export type DayjsDateRange = {
  from: dayjs.Dayjs;
  to: dayjs.Dayjs;
};

function getEarliestDate(dates: dayjs.Dayjs[] | undefined): Date | undefined {
  if (!dates?.length) {
    return undefined;
  }

  return dates.reduce((earliest, date) => (date.isBefore(earliest) ? date : earliest)).toDate();
}

/** Props of {@link CalendarDateSelector}. */
export type CalendarDateSelectorProps = {
  selectorMode: SelectorMode;
  limit?: DateRangeLimits;
  selectedDate?: dayjs.Dayjs;
  selectedDates?: dayjs.Dayjs[];
  selectedDateRange?: Partial<DayjsDateRange>;
  onDateChanged?: (selectedDate: dayjs.Dayjs) => void;
  onDatesChanged?: (selectedDates: dayjs.Dayjs[]) => void;
  onDateRangeChanged?: (dateRange: Partial<DayjsDateRange>) => void;
  onSelectorModeChanged?: (newSelectorMode: SelectorMode) => void;
};

/**
 * Inline calendar for picking a single date, several dates, or either end of a date range,
 * with quick selection buttons when limits are given. Picking one end of a range switches the
 * selector mode to the other end.
 *
 * @param props - Selector mode, limits, current selection and change callbacks.
 * @returns The rendered calendar.
 */
export function CalendarDateSelector(props: CalendarDateSelectorProps) {
  const {
    selectorMode,
    limit,
    selectedDate,
    selectedDates,
    selectedDateRange,
    onDateChanged,
    onDatesChanged,
    onDateRangeChanged,
    onSelectorModeChanged,
  } = props;
  const onDateSelected = (selectedDate: dayjs.Dayjs) => {
    if (selectorMode === 'pointSelector' && onDateChanged) {
      onDateChanged(selectedDate);
    } else if (isRangeSelectorMode(selectorMode) && onDateRangeChanged) {
      onDateRangeChanged(
        calculateNewDateRange(selectedDateRange ?? {}, selectedDate, selectorMode),
      );
      onSelectorModeChanged?.(selectorMode === 'fromSelector' ? 'toSelector' : 'fromSelector');
    } else if (selectorMode === 'multiPointsSelector' && onDatesChanged) {
      const existingSelectedDates = selectedDates || [];
      const isDateAlreadySelected = existingSelectedDates.some((existingDate) =>
        existingDate.isSame(selectedDate),
      );
      const updatedSelectedDates = isDateAlreadySelected
        ? existingSelectedDates.filter((existingDate) => !existingDate.isSame(selectedDate))
        : [...existingSelectedDates, selectedDate];
      onDatesChanged(updatedSelectedDates);
    }
  };

  const [openToDate, setOpenToDate] = useState<Date | undefined>(() =>
    selectorMode === 'multiPointsSelector' ? getEarliestDate(selectedDates) : undefined,
  );

  const { themeSettings } = useThemeContext();
  const startDate = selectedDateRange?.from?.toDate();
  const endDate = selectedDateRange?.to?.toDate();
  const minDate = limit?.minDate?.toDate();
  const maxDate = limit?.maxDate?.toDate();
  const buttons = [minDate && 'earliest', 'today', maxDate && 'latest'].filter(
    (elt) => elt !== undefined,
  ) as ButtonId[];

  const highlightDates = useMemo(() => {
    return selectorMode === 'multiPointsSelector' && selectedDates
      ? selectedDates.map((date) => date.toDate())
      : undefined;
  }, [selectorMode, selectedDates]);

  return (
    <Container theme={themeSettings} aria-label="date range filter calendar container">
      {limit && (
        <QuickDateSelectionButtons
          enabledButtons={buttons}
          limit={limit}
          onDateSelected={(selectedDate) => {
            setOpenToDate(selectedDate.toDate());
            onDateSelected(dayjs(selectedDate));
          }}
        />
      )}
      <StyledDatePicker
        // The picker picks its month once, when it mounts. Opened before its limits load, it kept
        // today's month: one past the latest date, every day disabled. Their arrival mounts it anew,
        // on a month within them.
        key={`${minDate?.getTime()}-${maxDate?.getTime()}`}
        theme={themeSettings}
        openToDate={openToDate}
        selected={
          selectorMode === 'pointSelector'
            ? selectedDate?.toDate()
            : selectorMode === 'fromSelector'
            ? startDate
            : selectorMode === 'toSelector'
            ? endDate
            : null
        }
        highlightDates={highlightDates}
        onChange={(selectedDate) => {
          if (selectedDate instanceof Date) {
            onDateSelected(dayjs(selectedDate));
          }
        }}
        startDate={startDate}
        endDate={endDate}
        minDate={minDate}
        maxDate={maxDate}
        selectsStart={selectorMode === 'fromSelector'}
        selectsEnd={selectorMode === 'toSelector'}
        renderCustomHeader={(headerProps) => <CalendarHeader {...headerProps} />}
        inline
        fixedHeight
        disabledKeyboardNavigation
      />
    </Container>
  );
}
