import type { ComponentProps } from 'react';

import { parseISOWithTimezoneCheck } from '@/shared/utils/parseISOWithTimezoneCheck';
import type { DistributivePick } from '@/shared/utils/utility-types';

import type { CalendarSelect } from '../../common/select/calendar-select';
import { CalendarSelectTypes } from '../../common/select/calendar-select';
import { convertDateToMemberString } from '../../utils';

type DaysCalendarModeProps = DistributivePick<
  ComponentProps<typeof CalendarSelect>,
  'type' | 'value' | 'onChange'
>;

type DaysCalendarPropsOptions = {
  members: string[];
  multiSelectEnabled: boolean;
  onChange: (members: string[] | string) => void;
};

/**
 * Builds the `type`, `value` and `onChange` props of a days-level calendar select from date
 * members.
 *
 * @param options - The selected date members, whether multi-selection is enabled, and
 *   `onChange`, called with the picked dates as member strings: an array in multi-select mode,
 *   a single string otherwise.
 * @returns Multi-select calendar props with every member, or single-select props with the
 *   first one.
 */
export function getDaysCalendarProps(options: DaysCalendarPropsOptions): DaysCalendarModeProps {
  const { members, multiSelectEnabled, onChange } = options;
  const selectedDates = members.map((member) => parseISOWithTimezoneCheck(member));

  return multiSelectEnabled
    ? {
        type: CalendarSelectTypes.MULTI_SELECT,
        value: selectedDates,
        onChange: (dates) => onChange(dates.map((date) => convertDateToMemberString(date))),
      }
    : {
        type: CalendarSelectTypes.SINGLE_SELECT,
        value: selectedDates[0],
        onChange: (date) => onChange(convertDateToMemberString(date)),
      };
}
