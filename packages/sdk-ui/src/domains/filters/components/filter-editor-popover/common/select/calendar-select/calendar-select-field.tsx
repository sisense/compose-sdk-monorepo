import { type ComponentPropsWithoutRef, forwardRef } from 'react';

import styled from '@emotion/styled';

import { useThemeContext } from '@/infra/contexts/theme-provider';

import { DateIcon } from '../../../../icons';
import { useDatetimeFormatter } from '../../../hooks/use-datetime-formatter';
import { SelectField, SelectValueLabel } from '../base';
import { getCalendarSelectedItemsDisplayValue } from './utils';

const CalendarIcon = styled(DateIcon)`
  margin-right: 3px;
`;

type CalendarSelectFieldProps = {
  values: Date[];
  placeholder?: string;
  focus: boolean;
} & Omit<ComponentPropsWithoutRef<'div'>, 'children'>;

export const CalendarSelectField = forwardRef<HTMLDivElement, CalendarSelectFieldProps>(
  function CalendarSelectField({ values, placeholder, focus, ...rest }, ref) {
    const formatter = useDatetimeFormatter();
    const { themeSettings } = useThemeContext();

    return (
      <SelectField ref={ref} focus={focus} theme={themeSettings} {...rest}>
        <SelectValueLabel theme={themeSettings} isPlaceholder={!values.length} aria-label="Value">
          <>{getCalendarSelectedItemsDisplayValue(values, formatter) ?? placeholder}</>
        </SelectValueLabel>
        <CalendarIcon
          iconColor={themeSettings.general.popover.input.textColor}
          aria-label="Calendar icon"
        />
      </SelectField>
    );
  },
);
