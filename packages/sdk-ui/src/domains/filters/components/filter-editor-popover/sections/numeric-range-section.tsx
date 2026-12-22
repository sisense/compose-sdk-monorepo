import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';
import type { TFunction } from '@sisense/sdk-common';
import type { Filter, NumericFilter } from '@sisense/sdk-data';
import { filterFactory } from '@sisense/sdk-data';
import isNumber from 'lodash-es/isNumber';

import { useWasModified } from '@/shared/hooks/use-was-modified';
import { isNumericString } from '@/shared/utils/is-numeric-string';

import { Input, SelectableSection } from '../common/index.js';
import { isNumericBetweenFilter } from '../utils.js';

const FromLabel = styled.span`
  margin: 0 8px 0 0;
`;

const ToLabel = styled.span`
  margin: 0 8px;
`;

const RangeInput = styled(Input)`
  width: 136px;
`;

function validateFromValue(from: string, to: string, t: TFunction) {
  if (!isNumericString(from)) {
    return t('filterEditor.validationErrors.invalidNumber');
  }

  if (isNumericString(to) && parseFloat(from) > parseFloat(to)) {
    return t('filterEditor.validationErrors.invalidNumericRange');
  }

  return undefined;
}

function validateToValue(to: string, t: TFunction) {
  if (!isNumericString(to)) {
    return t('filterEditor.validationErrors.invalidNumber');
  }

  return undefined;
}

/**
 * Returns the text of one bound of a numeric between filter, for the range inputs.
 *
 * @param filter - The edited filter.
 * @param bound - The bound to read: `valueA` ("from") or `valueB` ("to").
 * @returns The bound as a string, or an empty string when the filter is not a numeric between filter.
 */
function getBetweenFilterBoundText(filter: Filter, bound: 'valueA' | 'valueB'): string {
  if (!isNumericBetweenFilter(filter)) {
    return '';
  }
  const value = (filter as NumericFilter)[bound];
  if (value === undefined || value === null) {
    throw new Error(`Numeric between filter has no ${bound}`);
  }
  return value.toString();
}

/**
 * Returns the text of a range input, filled with its default while it is empty.
 *
 * @param text - The current text of the input.
 * @param defaultValue - The default bound, if known.
 * @returns The default as text when the input is empty and a numeric default is given, else `text`.
 */
function withDefaultBound(text: string, defaultValue: number | undefined): string {
  return text === '' && isNumber(defaultValue) ? defaultValue.toString() : text;
}

type NumericRangeSectionProps = {
  filter: Filter;
  selected: boolean;
  defaultFrom?: number;
  defaultTo?: number;
  onChange: (filter: Filter | null) => void;
};

/**
 * Filter editor section for a numeric range.
 *
 * @param props - The edited `filter`, whether the section is `selected`, the `defaultFrom` and
 *   `defaultTo` values that fill an empty input, and `onChange`, called with the new between
 *   filter, or `null` while either bound is not a valid number.
 * @returns The selectable section with the "from" and "to" inputs.
 */
export const NumericRangeSection = (props: NumericRangeSectionProps) => {
  const { filter, selected, defaultFrom, defaultTo, onChange } = props;
  const { t } = useTranslation();
  const [from, setFrom] = useState(() =>
    withDefaultBound(getBetweenFilterBoundText(filter, 'valueA'), defaultFrom),
  );
  const [to, setTo] = useState(() =>
    withDefaultBound(getBetweenFilterBoundText(filter, 'valueB'), defaultTo),
  );
  const isFromValueWasModified = useWasModified(from, '');
  const isToValueWasModified = useWasModified(to, '');

  // The defaults can arrive after the section opens: each one fills its input if that is empty.
  // `Object.is` keeps a `NaN` default from counting as a change on every render.
  const [prevDefaultFrom, setPrevDefaultFrom] = useState(defaultFrom);
  if (!Object.is(prevDefaultFrom, defaultFrom)) {
    setPrevDefaultFrom(defaultFrom);
    setFrom(withDefaultBound(from, defaultFrom));
  }
  const [prevDefaultTo, setPrevDefaultTo] = useState(defaultTo);
  if (!Object.is(prevDefaultTo, defaultTo)) {
    setPrevDefaultTo(defaultTo);
    setTo(withDefaultBound(to, defaultTo));
  }

  const prepareAndChangeFilter = useCallback(
    (from: string, to: string) => {
      const isValidRange = !validateFromValue(from, to, t) && !validateToValue(to, t);
      const newFilter = isValidRange
        ? filterFactory.between(filter.attribute, parseFloat(from), parseFloat(to), filter.config)
        : null;
      onChange(newFilter);
    },
    [filter, t, onChange],
  );

  const handleSectionSelect = useCallback(() => {
    prepareAndChangeFilter(from, to);
  }, [from, to, prepareAndChangeFilter]);

  const handleFromValueChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const from = e.target.value;
      setFrom(from);
      prepareAndChangeFilter(from, to);
    },
    [to, prepareAndChangeFilter],
  );

  const handleToValueChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const to = e.target.value;
      setTo(to);
      prepareAndChangeFilter(from, to);
    },
    [from, prepareAndChangeFilter],
  );

  return (
    <SelectableSection
      selected={selected}
      onSelect={handleSectionSelect}
      aria-label="Numeric range section"
    >
      <FromLabel id="numeric-range-from">{t('filterEditor.labels.from')}</FromLabel>
      <RangeInput
        placeholder={t('filterEditor.placeholders.enterValue')}
        value={from}
        onChange={handleFromValueChange}
        aria-labelledby="numeric-range-from"
        error={isFromValueWasModified && validateFromValue(from, to, t)}
      />
      <ToLabel id="numeric-range-to">{t('filterEditor.labels.to')}</ToLabel>
      <RangeInput
        placeholder={t('filterEditor.placeholders.enterValue')}
        value={to}
        onChange={handleToValueChange}
        aria-labelledby="numeric-range-to"
        error={isToValueWasModified && validateToValue(to, t)}
      />
    </SelectableSection>
  );
};
