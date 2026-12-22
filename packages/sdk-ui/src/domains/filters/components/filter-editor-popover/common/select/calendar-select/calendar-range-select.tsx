import { useCallback, useMemo, useState } from 'react';

import styled from '@emotion/styled';
import ClickAwayListener from '@mui/material/ClickAwayListener';

import type {
  DayjsDateRange,
  RangeSelectorMode,
  SelectorMode,
} from '@/domains/filters/components/date-filter/date-filter/calendar-date-selector';
import {
  CalendarDateSelector,
  isRangeSelectorMode,
} from '@/domains/filters/components/date-filter/date-filter/calendar-date-selector';
import { Popper } from '@/shared/components/popper';

import { SelectRoot } from '../base';
import { CalendarSelectField } from './calendar-select-field';
import type { CalendarRangeValue, CalendarSelectLimits } from './types';
import { toLocalCalendarDate, toUtcCalendarDate } from './utils';

const RangeContainer = styled.div`
  display: flex;
  align-items: center;
`;

const FromLabel = styled.span`
  margin: 0 8px 0 0;
`;

const ToLabel = styled.span`
  margin: 0 8px;
`;

type CalendarRangeSelectProps = {
  value?: CalendarRangeValue;
  limits?: CalendarSelectLimits;
  placeholder?: string;
  /** Width of each of the two trigger fields. */
  fieldWidth?: number | string;
  fromLabel: string;
  toLabel: string;
  onChange?: (value: CalendarRangeValue) => void;
};

/**
 * Pair of labelled "from" and "to" date fields that share one calendar popper.
 *
 * Dates in `value` and `limits` are UTC midnight of the day they name; picked days are reported
 * the same way.
 *
 * @param props - The range value, date limits, field labels, placeholder and field width, and
 *   `onChange`, called with the whole range whenever either end changes.
 * @returns The two fields and their calendar popper.
 */
export function CalendarRangeSelect(props: CalendarRangeSelectProps) {
  const { value, limits, placeholder, fieldWidth, fromLabel, toLabel, onChange } = props;
  const [open, setOpen] = useState(false);
  const [activeMode, setActiveMode] = useState<RangeSelectorMode>('fromSelector');
  const [container, setContainer] = useState<HTMLDivElement | null>(null);

  const openFor = useCallback((mode: RangeSelectorMode) => {
    setActiveMode(mode);
    setOpen(true);
  }, []);

  const handleRangeChange = useCallback(
    (range: Partial<DayjsDateRange>) => {
      onChange?.({
        from: range.from ? toUtcCalendarDate(range.from) : undefined,
        to: range.to ? toUtcCalendarDate(range.to) : undefined,
      });
    },
    [onChange],
  );

  const handleSelectorModeChange = useCallback((mode: SelectorMode) => {
    if (isRangeSelectorMode(mode)) {
      setActiveMode(mode);
    }
  }, []);

  const selectedDateRange = useMemo(
    () => ({
      ...(value?.from && { from: toLocalCalendarDate(value.from) }),
      ...(value?.to && { to: toLocalCalendarDate(value.to) }),
    }),
    [value],
  );

  const normalizedLimits = useMemo(() => {
    return limits
      ? {
          minDate: limits.minDate ? toLocalCalendarDate(limits.minDate) : undefined,
          maxDate: limits.maxDate ? toLocalCalendarDate(limits.maxDate) : undefined,
        }
      : undefined;
  }, [limits]);

  const fromValues = useMemo(() => (value?.from ? [value.from] : []), [value]);
  const toValues = useMemo(() => (value?.to ? [value.to] : []), [value]);

  return (
    <ClickAwayListener onClickAway={() => setOpen(false)}>
      <RangeContainer ref={setContainer}>
        <FromLabel>{fromLabel}</FromLabel>
        <SelectRoot width={fieldWidth}>
          <CalendarSelectField
            values={fromValues}
            placeholder={placeholder}
            focus={open && activeMode === 'fromSelector'}
            aria-label={fromLabel}
            onClick={() => openFor('fromSelector')}
          />
        </SelectRoot>
        <ToLabel>{toLabel}</ToLabel>
        <SelectRoot width={fieldWidth}>
          <CalendarSelectField
            values={toValues}
            placeholder={placeholder}
            focus={open && activeMode === 'toSelector'}
            aria-label={toLabel}
            onClick={() => openFor('toSelector')}
          />
        </SelectRoot>
        <Popper
          open={open}
          anchorEl={container}
          onClose={() => setOpen(false)}
          preventClickPropagation={true}
        >
          <CalendarDateSelector
            selectorMode={activeMode}
            limit={normalizedLimits}
            selectedDateRange={selectedDateRange}
            onDateRangeChanged={handleRangeChange}
            onSelectorModeChanged={handleSelectorModeChange}
          />
        </Popper>
      </RangeContainer>
    </ClickAwayListener>
  );
}
