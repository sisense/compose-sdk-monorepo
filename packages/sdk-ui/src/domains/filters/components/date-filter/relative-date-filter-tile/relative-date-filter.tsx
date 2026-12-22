import type { FunctionComponent } from 'react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type {
  BaseFilterConfig,
  LevelAttribute,
  RelativeDateFilter as RelativeDateFilterType,
} from '@sisense/sdk-data';
import {
  asCalculatedLevelAttribute,
  DateLevels,
  DateOperators,
  DimensionalLevelAttribute,
  filterFactory,
  isDimensionalCalculatedLevelAttribute,
} from '@sisense/sdk-data';
import dayjs from 'dayjs';
import isToday from 'dayjs/plugin/isToday';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import { TranslatableError } from '@/infra/translation/translatable-error.js';
import { Popover } from '@/shared/components/popover.js';

import { isVertical } from '../../common/filter-utils.js';
import type { FilterVariant } from '../../common/index.js';
import { BasicInput, DateRangeFieldButton, Dropdown } from '../../common/index.js';
import { DEFAULT_FORMAT } from '../consts.js';
import { CalendarDateSelector } from '../date-filter/calendar-date-selector.js';
import { createAnchorDateFromRelativeDateFilter } from './helpers.js';

dayjs.extend(isToday);

/** Props for the relative date filter component. */
export interface RelativeDateFilterProps {
  filter: RelativeDateFilterType;
  arrangement?: FilterVariant;
  onUpdate: (filter: RelativeDateFilterType) => void;
  disabled: boolean;
  limit?: {
    maxDate: string;
    minDate: string;
  };
}

/**
 * Editor for a relative date filter.
 *
 * @param props - Filter, arrangement, update callback, disabled flag and date limits.
 * @returns The rendered editor.
 */
export const RelativeDateFilter: FunctionComponent<RelativeDateFilterProps> = (props) => {
  const { filter, arrangement = 'horizontal', onUpdate, disabled, limit } = props;
  const operator = filter.operator;
  const count = filter.count;
  const levelAttr = filter.attribute as LevelAttribute;
  const anchor = useMemo(() => createAnchorDateFromRelativeDateFilter(filter), [filter]);
  const dateLimits = {
    maxDate: limit ? dayjs(limit.maxDate) : undefined,
    minDate: limit ? dayjs(limit?.minDate) : undefined,
  };

  const { t } = useTranslation();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<HTMLDivElement | null>(null);
  const { themeSettings } = useThemeContext();

  const onAnyValueChange = (
    maybeOperator?: string,
    maybeCount?: number,
    maybeLevel?: string,
    maybeAnchor?: dayjs.Dayjs,
    maybeConfig?: BaseFilterConfig,
  ) => {
    if (!(maybeOperator || maybeCount || maybeLevel || maybeAnchor)) return;
    const newOperator = maybeOperator ?? operator;
    const newCount = maybeCount ?? count;
    const newLevel = maybeLevel ?? levelAttr.granularity;
    if (maybeAnchor !== undefined) {
      maybeAnchor = dayjs(maybeAnchor);
    }
    const newAnchor = maybeAnchor ?? anchor;
    // A calculated dimension has a formula, not a column: it keeps its formula at the new level,
    // with no format, as a column does here
    const newLevelAttr: LevelAttribute = isDimensionalCalculatedLevelAttribute(levelAttr)
      ? asCalculatedLevelAttribute(levelAttr, newLevel)
      : new DimensionalLevelAttribute(newLevel, levelAttr.expression, newLevel);
    let newFilter: RelativeDateFilterType;
    switch (newOperator) {
      case DateOperators.Last:
        newFilter = filterFactory.dateRelativeTo(
          newLevelAttr,
          0,
          newCount,
          newAnchor.isToday() ? undefined : newAnchor.toDate(),
          maybeConfig,
        ) as RelativeDateFilterType;
        break;
      case DateOperators.Next:
        newFilter = filterFactory.dateRelativeFrom(
          newLevelAttr,
          0,
          newCount,
          newAnchor.isToday() ? undefined : newAnchor.toDate(),
          maybeConfig,
        ) as RelativeDateFilterType;
        break;
      default:
        throw new TranslatableError('errors.dateFilterIncorrectOperator', {
          operator: newOperator,
        });
    }
    onUpdate(newFilter);
  };

  return (
    <div
      className={`csdk-flex ${
        isVertical(arrangement) ? 'csdk-flex-col' : 'csdk-flex-row'
      } csdk-mb-px`}
    >
      <div className="csdk-flex csdk-justify-between csdk-items-center csdk-h-6 csdk-my-1">
        <div className="csdk-h-6">
          <Dropdown
            selectedIdx={Object.keys(DATE_OPS_MAP).indexOf(operator)}
            elements={Object.keys(DATE_OPS_MAP).map((op) => {
              return (
                <div
                  key={op}
                  onClick={() => {
                    if (operator !== op) {
                      onAnyValueChange(op, undefined, undefined, undefined, filter.config);
                    }
                  }}
                >
                  {t(DATE_OPS_MAP[op as keyof typeof DATE_OPS_MAP])}
                </div>
              );
            })}
            disabled={disabled}
          />
        </div>
        <BasicInput
          className={'csdk-w-[60px]'}
          inputStyle={{ minWidth: 60 }}
          type={'number'}
          placeholder={t('dateFilter.count')}
          value={count?.toString() ?? ''}
          callback={(newCount: string) => {
            if (newCount !== '') {
              onAnyValueChange(undefined, Number(newCount), undefined, undefined, filter.config);
            }
          }}
          required={true}
          disabled={disabled}
        />
        <div className="csdk-h-6">
          <Dropdown
            selectedIdx={Object.keys(DATE_LEVELS_MAP).indexOf(levelAttr.granularity)}
            elements={Object.keys(DATE_LEVELS_MAP).map((level) => {
              return (
                <div
                  key={level}
                  onClick={() => {
                    if (levelAttr.granularity !== level) {
                      onAnyValueChange(undefined, undefined, level, undefined, filter.config);
                    }
                  }}
                >
                  {t(DATE_LEVELS_MAP[level as keyof typeof DATE_LEVELS_MAP])}
                </div>
              );
            })}
            disabled={disabled}
          />
        </div>
      </div>
      <div
        ref={setAnchorEl}
        className="csdk-flex csdk-justify-end csdk-items-center csdk-h-6 csdk-my-1"
      >
        <div className="csdk-text-[13px] csdk-ml-[5px] csdk-mr-2">{t('dateFilter.from')}</div>
        <DateRangeFieldButton
          onClick={() => setCalendarOpen(true)}
          value={anchor ? anchor.format(DEFAULT_FORMAT) : t('dateFilter.today')}
          isActive={calendarOpen}
          theme={themeSettings}
          variant={'white'}
          disabled={disabled}
        />
        <Popover
          id={'simple-popover'}
          open={calendarOpen}
          position={
            anchorEl
              ? {
                  anchorEl,
                  anchorOrigin: {
                    vertical: 'bottom',
                    horizontal: 'center',
                  },
                  contentOrigin: {
                    vertical: 'top',
                    horizontal: 'center',
                  },
                }
              : undefined
          }
          onClose={() => setCalendarOpen(false)}
        >
          <CalendarDateSelector
            selectorMode={'pointSelector'}
            limit={dateLimits}
            onDateChanged={(selectedDate: dayjs.Dayjs) => {
              if (selectedDate !== anchor) {
                onAnyValueChange(undefined, undefined, undefined, selectedDate, filter.config);
                setCalendarOpen(false);
              }
            }}
            selectedDate={anchor}
          />
        </Popover>
      </div>
    </div>
  );
};

export const DATE_OPS_MAP = {
  [DateOperators.Last]: 'dateFilter.last',
  [DateOperators.Next]: 'dateFilter.next',
} as const;
export const DATE_LEVELS_MAP = {
  [DateLevels.Days]: 'dateFilter.days',
  [DateLevels.Weeks]: 'dateFilter.weeks',
  [DateLevels.Months]: 'dateFilter.months',
  [DateLevels.Quarters]: 'dateFilter.quarters',
  [DateLevels.Years]: 'dateFilter.years',
} as const;
