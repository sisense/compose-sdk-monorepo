import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';
import Tooltip from '@mui/material/Tooltip';
import type { Attribute, Filter } from '@sisense/sdk-data';
import uniqueId from 'lodash-es/uniqueId';

import { SisenseSwitchButton } from '@/domains/filters/components/common';
import { useThemeContext } from '@/infra/contexts/theme-provider';
import { useElementHeight } from '@/shared/hooks/use-element-height';

import { useFieldPalette } from './components/field-palette';
import { LockIcon } from './components/icons';
import { resolveFilterWidgetControlStyle } from './filter-widget-design';
import {
  type FilterWidgetRowItemKind,
  getFilterWidgetRowItemKind,
} from './filter-widget-dimensions';
import { FilterWidgetDropdown } from './filter-widget-dropdown';
import type {
  FilterWidgetControlAlignHorizontal,
  FilterWidgetControlStyleOptions,
  FilterWidgetDimension,
  FilterWidgetProps,
} from './types';

/** Between two filters, side by side and between lines. */
export const FILTER_WIDGET_ROW_GAP = 24;
/** From the filters to the widget's edge. */
export const FILTER_WIDGET_ROW_PADDING = 16;
/** A dropdown's width, and the least any filter takes. */
export const FILTER_WIDGET_ROW_FIELD_WIDTH = 200;
/** A date or number range's width while the widget has room for it. */
export const FILTER_WIDGET_ROW_RANGE_WIDTH = 400;

/** Between a filter's label and its control. */
const LABEL_GAP = 8;
/** The label line's height: the label's line, which the switch sits in without growing it. */
const LABEL_LINE_HEIGHT = 20;
/** The room the switch takes at the end of the label line, kept clear of the label's text. */
const SWITCH_ROOM = 36;
/** The switch's smallest hit area, each way. */
const SWITCH_HIT_SIZE = 24;
/** Between a locked filter's label and its lock. */
const LOCK_GAP = 4;

/* A filter's switch shows while the filter is hovered or holds the focus — and always while the
   filter is off. Hidden by opacity, not visibility, so it stays in the tab order and shows once
   the keyboard reaches it. */
/* eslint-disable rulesdir/opacity-zero-needs-focus-visible -- shown on the filter's hover and :focus-within, which the switch's keyboard focus reaches */
const RowItem = styled.div`
  & [data-switch-visibility='on-hover'] {
    opacity: 0;
  }
  &:hover [data-switch-visibility='on-hover'],
  &:focus-within [data-switch-visibility='on-hover'] {
    opacity: 1;
  }
`;
/* eslint-enable rulesdir/opacity-zero-needs-focus-visible */
const BORDER_BOX = 'border-box';
const FLEX_START = 'flex-start';

/** Align Horizontally, for the row's lines. */
const ROW_JUSTIFY: Record<FilterWidgetControlAlignHorizontal, CSSProperties['justifyContent']> = {
  left: FLEX_START,
  center: 'center',
  right: 'flex-end',
};

/**
 * Each filter's room in the row: a dropdown is 200px at every
 * width; a range 400px, the widget's width when that is less; chips as wide as their values,
 * never under 200px (or the widget), and never wider, so no empty space follows them.
 *
 * @param kind - How the filter takes room.
 * @returns The filter's box style.
 */
function rowItemStyle(kind: FilterWidgetRowItemKind): CSSProperties {
  const base: CSSProperties = { boxSizing: BORDER_BOX, maxWidth: '100%', minWidth: 0 };
  if (kind === 'range') {
    return { ...base, flex: `0 1 ${FILTER_WIDGET_ROW_RANGE_WIDTH}px` };
  }
  if (kind === 'chips') {
    return { ...base, flex: '0 1 auto', minWidth: `min(${FILTER_WIDGET_ROW_FIELD_WIDTH}px, 100%)` };
  }
  return { ...base, flex: `0 0 ${FILTER_WIDGET_ROW_FIELD_WIDTH}px` };
}

type FilterWidgetRowProps = Pick<
  FilterWidgetProps,
  | 'dataSource'
  | 'parentFilters'
  | 'dimensionFilters'
  | 'emptyState'
  | 'onSetup'
  | 'onContentHeightChange'
  | 'onValuesCountChange'
  | 'onReady'
  | 'toggleVisible'
> & {
  /** The widget's dimensions, in order. */
  dimensions: FilterWidgetDimension[];
  /** The control's own styling, one for every filter in the row. */
  controlStyleOptions?: FilterWidgetControlStyleOptions;
  /** A dimension's new filter. */
  onFilterUpdate: (index: number, filter: Filter | null) => void;
  /** A dimension's new date level. */
  onDateLevelChange: (index: number, attribute: Attribute) => void;
  /** A dimension's filter turned off (`true`) or on with the switch on its label line. */
  onToggleDisabled?: (index: number, disabled: boolean) => void;
};

/**
 * A multi-dimension filter widget's body: its dimensions' filters in their order,
 * each under a label with the dimension's name, wrapping to the widget's width — 24px apart,
 * 16px from the widget's edge. Each filter is the one-dimension control, with its own type,
 * options and selection; a label is the accessible name of its filter's group.
 *
 * @param props - See {@link FilterWidgetRowProps}.
 * @returns The row.
 */
export function FilterWidgetRow(props: FilterWidgetRowProps) {
  const {
    dimensions,
    dataSource,
    parentFilters,
    dimensionFilters,
    controlStyleOptions,
    onFilterUpdate,
    onDateLevelChange,
    onContentHeightChange,
    onValuesCountChange,
    onReady,
    toggleVisible = false,
    onToggleDisabled,
  } = props;

  const { t } = useTranslation();
  const { themeSettings } = useThemeContext();
  const palette = useFieldPalette(controlStyleOptions);
  /* Filter Style's Align places the whole row in the widget, as it places the one control of a
     widget with one dimension. */
  const { tokens } = resolveFilterWidgetControlStyle(controlStyleOptions);
  /* One id prefix per mounted row; a label's id is its place in it. */
  const [idPrefix] = useState(() => uniqueId('csdk-fw-row-'));

  /* The height the whole row needs — every line and the padding — for a host that fits the
     widget to it (the height fit after the editor's Apply). One control's own height means
     nothing on its own here. */
  const { ref: contentRef, height: contentHeight } = useElementHeight<HTMLDivElement>();

  /* Each filter's key: what React mounts it under, and what its readiness is counted by. */
  const itemKeys = dimensions.map(
    (dimension, index) =>
      dimension.renderKey ??
      `${dimension.attribute.expression}|${
        'granularity' in dimension.attribute ? String(dimension.attribute.granularity) : ''
      }|${index}`,
  );

  /* The row reports its height only once every filter has reported its own: value chips report
     only when they are on screen, never the List shown while their values load, and a host fits
     the widget once (`fitHeight`) from the first report — a row that reported early would be
     fitted to a loading List and leave the chips to scroll. A filter remounted under a new key
     reports again, and so does one removed and added back under its old key: a key that left the
     row is dropped in the render that changes the row, before any filter of the new row reports. */
  const [heightReportedKeys, setHeightReportedKeys] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const heightKeysSignature = JSON.stringify(itemKeys);
  const [heightKeysSeen, setHeightKeysSeen] = useState(heightKeysSignature);
  if (heightKeysSeen !== heightKeysSignature) {
    setHeightKeysSeen(heightKeysSignature);
    const departed = [...heightReportedKeys].filter((key) => !itemKeys.includes(key));
    if (departed.length) {
      setHeightReportedKeys(
        new Set([...heightReportedKeys].filter((key) => itemKeys.includes(key))),
      );
    }
  }
  const handleItemContentHeight = (key: string) =>
    setHeightReportedKeys((current) => (current.has(key) ? current : new Set(current).add(key)));
  const isRowHeightSettled = itemKeys.every((key) => heightReportedKeys.has(key));
  useEffect(() => {
    if (isRowHeightSettled && contentHeight > 0) onContentHeightChange?.(contentHeight);
  }, [isRowHeightSettled, contentHeight, onContentHeightChange]);

  /* Ready once every filter is: a host waiting for the widget's content waits for all of it.
     Counted by the filters' keys, never reset from an effect: a filter ready on mount (Condition,
     Range) reports from its own effect, which runs before this row's, so a reset there threw its
     report away and the row never became ready. A filter remounted under a new key must report
     again; a key no longer in the row is dropped. */
  const readyKeysRef = useRef(new Set<string>());
  /* Whether the row has told the host it is ready since its filters last changed. */
  const hasReportedReadyRef = useRef(false);
  const onReadyRef = useRef(onReady);
  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);
  /* Drop the keys that left the row as soon as the row changes, not at the next report: a filter
     removed and later added back under the same key must report again before it counts. Only
     departed keys go, so a report a filter just made on mount survives. A row the change left
     with every filter ready — the one still loading was removed — is ready now, as no filter
     will report again; it tells the host once, as a report becoming ready does. */
  const itemKeysSignature = JSON.stringify(itemKeys);
  useEffect(() => {
    const current: string[] = JSON.parse(itemKeysSignature);
    const ready = readyKeysRef.current;
    [...ready].filter((k) => !current.includes(k)).forEach((k) => ready.delete(k));
    const isAllReady = current.every((k) => ready.has(k));
    if (isAllReady && !hasReportedReadyRef.current) onReadyRef.current?.();
    hasReportedReadyRef.current = isAllReady;
  }, [itemKeysSignature]);
  /* Made afresh each render, so it counts against this render's keys: a filter calls the
     \`onReady\` of the props it was last given. */
  const handleReady = (key: string) => {
    const ready = readyKeysRef.current;
    ready.add(key);
    [...ready].filter((k) => !itemKeys.includes(k)).forEach((k) => ready.delete(k));
    if (itemKeys.every((k) => ready.has(k))) {
      hasReportedReadyRef.current = true;
      onReady?.();
    }
  };

  /* Inside its own box each filter sits at the top left: the row, not the filter, is what Align
     places. */
  const rowControlStyle = {
    ...controlStyleOptions,
    alignHorizontal: 'left' as const,
    alignVertical: 'top' as const,
  };

  /* The label line: the name, and a locked filter's lock right after it. */
  const labelLineStyle: CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: LOCK_GAP,
    marginBottom: LABEL_GAP,
    boxSizing: BORDER_BOX,
    /* No width of its own to offer: the filter's box is as wide as its control needs, never as
       wide as a long name, which ends with an ellipsis at the control's width — the lock still
       shown after it. */
    width: 0,
    minWidth: '100%',
  };

  const labelStyle: CSSProperties = {
    /* The label takes the control's own ink and font, so Filter Style and the
       Look & Feel theme reach it as they reach the control. */
    fontFamily: palette.fontFamily,
    fontSize: 13,
    fontWeight: 600,
    lineHeight: `${LABEL_LINE_HEIGHT}px`,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    minWidth: 0,
  };

  const items: ReactNode[] = dimensions.map((dimension, index) => {
    const labelId = `${idPrefix}-label-${index}`;
    const label = dimension.label ?? dimension.attribute.name;
    const key = itemKeys[index];
    /* Off and on are the dimension's filter's own: the widget only shows them and reports a
       change. */
    /* A placeholder stands in for a filter the host does not have: it shows the control's empty
       state and has nothing to switch or lock. */
    const filter = dimension.isFilterPlaceholder ? null : dimension.filter ?? null;
    const isOff = filter?.config.disabled === true;
    /* A locked filter is read-only for every user: the lock after its label, and its control
       disabled through the off state's own path. Never passed on as a control's `locked`, which
       is another, focusable look. */
    const isLocked = filter?.config.locked === true;
    /* A dimension without a filter has nothing to switch, and a locked filter cannot be switched.
       A locked filter that is off still shows its OFF switch, inert, so it reads apart from one
       that applies — where the host shows switches at all. */
    const canToggle = toggleVisible && !!filter && !isLocked;
    const hasInertSwitch = toggleVisible && !!filter && isLocked && isOff;
    const hasSwitch = canToggle || hasInertSwitch;
    const labelColor = isOff ? palette.textSecondary : palette.textLabel;

    const switchButton = (
      <SisenseSwitchButton
        checked={!isOff}
        disabled={!canToggle}
        size="small"
        theme={themeSettings}
        sx={{
          /* ON in the widget's accent — the brand colour unless Filter Style sets
             another — and OFF in its secondary ink; one class more specific than the
             panel switch's own colours, which they replace. */
          '&.MuiSwitch-root .MuiSwitch-track': { backgroundColor: palette.textSecondary },
          '&.MuiSwitch-root .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
            backgroundColor: palette.accent,
          },
          /* The inert switch of a locked filter keeps the OFF look, not a faded one. */
          '&.MuiSwitch-root .MuiSwitch-switchBase.Mui-disabled + .MuiSwitch-track': { opacity: 1 },
          '&.MuiSwitch-root:hover .MuiSwitch-switchBase.Mui-disabled .MuiSwitch-thumb': {
            transform: 'none',
          },
          /* A hit area of at least 24×24: the root one pixel taller than the panel's
             switch, and its input stretched over it — by default the input only
             covers the thumb's 19px base. */
          '&.MuiSwitch-root': { height: SWITCH_HIT_SIZE },
          '& .MuiSwitch-input': { top: -2, height: SWITCH_HIT_SIZE },
        }}
        slotProps={{
          input: {
            role: 'switch',
            'aria-label': t('filterTile.toggleSwitch'),
            'aria-checked': !isOff,
            // The input carries the switch's test id and state, as the reader's one control.
            ...{
              'data-testid': `filter-widget-row-switch-${index}`,
              'data-state': isOff ? 'off' : 'on',
            },
          },
        }}
        onChange={() => {
          if (canToggle) onToggleDisabled?.(index, !isOff);
        }}
        onKeyDown={(event) => {
          /* Space toggles a switch natively; Enter does too, as the spec asks. */
          if (canToggle && event.key === 'Enter') {
            event.preventDefault();
            onToggleDisabled?.(index, !isOff);
          }
        }}
      />
    );

    return (
      <RowItem
        key={key}
        role="group"
        aria-labelledby={labelId}
        data-testid={`filter-widget-row-item-${index}`}
        data-filter-row-kind={getFilterWidgetRowItemKind(dimension)}
        data-locked={String(isLocked)}
        style={rowItemStyle(getFilterWidgetRowItemKind(dimension))}
      >
        <div style={{ position: 'relative' }}>
          <div
            style={{
              ...labelLineStyle,
              ...(hasSwitch ? { paddingRight: SWITCH_ROOM } : {}),
            }}
          >
            <span
              id={labelId}
              data-testid={`filter-widget-row-label-${index}`}
              style={{ ...labelStyle, color: labelColor }}
              title={label}
            >
              {label}
            </span>
            {isLocked && (
              <LockIcon
                label={t('filterWidget.lock.locked')}
                data-testid={`filter-widget-row-lock-${index}`}
                style={{ color: labelColor }}
              />
            )}
          </div>
          {hasSwitch && (
            <span
              data-switch-visibility={isOff ? 'always' : 'on-hover'}
              style={{
                position: 'absolute',
                top: 0,
                right: 0,
                height: LABEL_LINE_HEIGHT,
                display: 'flex',
                alignItems: 'center',
              }}
            >
              {canToggle ? (
                <Tooltip
                  title={t(isOff ? 'filterWidget.switch.enable' : 'filterWidget.switch.disable')}
                  describeChild
                  placement="top"
                >
                  {switchButton}
                </Tooltip>
              ) : (
                switchButton
              )}
            </span>
          )}
        </div>
        <FilterWidgetDropdown
          inRow
          disabled={isOff || isLocked}
          attribute={dimension.attribute}
          dataSource={dataSource}
          filter={dimension.filter ?? null}
          filterType={dimension.filterType}
          isMultiselect={dimension.isMultiselect}
          timeFrames={dimension.timeFrames}
          showAsChips={dimension.showAsChips}
          rankBy={dimension.rankBy}
          excludedDateLevels={dimension.excludedDateLevels}
          parentFilters={parentFilters}
          dimensionFilters={dimensionFilters}
          controlStyleOptions={rowControlStyle}
          onFilterUpdate={(filter) => onFilterUpdate(index, filter)}
          onDateLevelChange={(attribute) => onDateLevelChange(index, attribute)}
          onValuesCountChange={
            onValuesCountChange ? (count) => onValuesCountChange(count, index) : undefined
          }
          onReady={() => handleReady(key)}
          onContentHeightChange={() => handleItemContentHeight(key)}
        />
      </RowItem>
    );
  });

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        width: '100%',
        overflowY: 'auto',
        boxSizing: BORDER_BOX,
      }}
    >
      <div
        ref={contentRef}
        data-testid="filter-widget-row"
        data-align-horizontal={tokens.alignHorizontal}
        data-align-vertical={tokens.alignVertical}
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: FLEX_START,
          alignContent: FLEX_START,
          justifyContent: ROW_JUSTIFY[tokens.alignHorizontal],
          /* Auto margins rather than centring: a row taller than the widget keeps Align while it
             fits and overflows at the bottom only, where the body scrolls to it. */
          marginTop: tokens.alignVertical === 'top' ? 0 : 'auto',
          marginBottom: tokens.alignVertical === 'bottom' ? 0 : 'auto',
          flexShrink: 0,
          gap: FILTER_WIDGET_ROW_GAP,
          padding: FILTER_WIDGET_ROW_PADDING,
          boxSizing: BORDER_BOX,
          width: '100%',
        }}
      >
        {items}
      </div>
    </div>
  );
}
