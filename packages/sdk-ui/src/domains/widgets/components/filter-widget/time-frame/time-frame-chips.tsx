/**
 * Time Frame as chips — the same frames the Time Frame dropdown offers, laid out as a row of
 * chips. A thin adapter over the generic `Chips`: each frame becomes a chip keyed by
 * its `specKey`, labelled with its name, with the dates it resolves to today as its tooltip.
 *
 * Same frames, same selection and same publish as the dropdown — `filter-widget-dropdown.tsx`
 * feeds both from one place. One deliberate difference: a click on the selected chip clears the
 * filter, where the dropdown keeps a re-picked row selected. Chips have no `×`.
 */
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';

import { Chips } from '../components/chips';
import { typography } from '../components/design-tokens';
import type { FieldOwnProps } from '../components/field';
import { fieldPaletteVars, fwFallback, fwVar, useFieldPalette } from '../components/field-palette';
import type { FilterWidgetControlAlignHorizontal } from '../types';
import { resolveRelative } from './time-frame-arithmetic';
import { specKey } from './time-frame-catalogue';
import type { RelativeSpec } from './time-frame-catalogue';
import { PreviewBar, PreviewFoot } from './time-frame-filter';
import { timeFrameLabel, useTimeFrameRangeFormatter } from './time-frame-labels';

/** Props of the Time Frame chips control. */
export type TimeFrameChipsProps = Pick<
  FieldOwnProps,
  'size' | 'radius' | 'controlStyle' | 'className'
> & {
  /**
   * The frames on offer — the same list the dropdown gets: the curated or default set, read
   * through the catalogue guard and stripped of frames on levels another filter claims.
   */
  offered: readonly RelativeSpec[];
  /** The selected frame's `specKey`, or `undefined` for nothing selected. */
  selectedKey: string | undefined;
  /** Commits a picked frame, or `null` to clear the filter. */
  onPick: (spec: RelativeSpec | null) => void;
  /** The civil "now" the frames resolve against; defaults to `new Date()`. */
  today?: Date;
  /** Dimension `min`, for the `+N` menu's preview bar at rest. */
  earliestData?: Date;
  /** Dimension `max`, for the `+N` menu's preview bar at rest. */
  latestData?: Date;
  /** Filter Style's Align Horizontally — where the chips sit in the widget's width. */
  align?: FilterWidgetControlAlignHorizontal;
  /** Draws the chips disabled and inert, the selected frame still readable (see `Chips`). */
  disabled?: boolean;
};

/** The prefix of every chips test id, so the chips' hooks sit beside the dropdown's. */
const TEST_ID_PREFIX = 'filter-widget-time-frame';

/**
 * The Time Frame chips control.
 * @param props - The offered frames, the selection and the pick callback; see
 *   {@link TimeFrameChipsProps}.
 * @returns The chips row, or a note when no frame is left to offer.
 */
export function TimeFrameChips(props: TimeFrameChipsProps) {
  const {
    offered,
    selectedKey,
    onPick,
    today,
    earliestData,
    latestData,
    align,
    size,
    radius,
    controlStyle,
    className,
    disabled,
  } = props;
  const { t } = useTranslation();
  const formatRange = useTimeFrameRangeFormatter();
  const palette = useFieldPalette(controlStyle);

  const items = useMemo(
    () =>
      offered.map((spec) => ({
        id: specKey(spec),
        label: timeFrameLabel(t, spec),
        title: formatRange(resolveRelative(spec, today)),
      })),
    [offered, t, formatRange, today],
  );
  const bySpecKey = useMemo(() => new Map(offered.map((spec) => [specKey(spec), spec])), [offered]);
  const selectedSpec = selectedKey ? bySpecKey.get(selectedKey) : undefined;

  /* Every frame sits on a level another filter uses: a note in place of the chips, where the
     dropdown shows its disabled trigger. */
  if (offered.length === 0) {
    return (
      <NoFrames
        className={className}
        style={{ ...fieldPaletteVars(palette), textAlign: align ?? 'left' }}
        data-testid={`${TEST_ID_PREFIX}-chips-empty`}
      >
        {t('filterWidget.timeFrame.noFramesAvailable')}
      </NoFrames>
    );
  }

  return (
    <Chips
      disabled={disabled}
      items={items}
      value={selectedSpec ? (selectedKey as string) : null}
      onChange={(id) => onPick(id === null ? null : bySpecKey.get(id) ?? null)}
      ariaLabel={t('filterWidget.timeFrame.listboxLabel')}
      moreLabel={(count) => t('filterWidget.timeFrame.moreFrames', { count })}
      renderMenuFooter={(pointedId) => (
        <PreviewFoot>
          <PreviewBar
            hoveredSpec={pointedId ? bySpecKey.get(pointedId) : undefined}
            selectedSpec={selectedSpec}
            earliestData={earliestData}
            latestData={latestData}
            today={today}
          />
        </PreviewFoot>
      )}
      testIdPrefix={TEST_ID_PREFIX}
      align={align}
      size={size}
      radius={radius}
      controlStyle={controlStyle}
      className={className}
    />
  );
}

const NoFrames = styled.div`
  font-family: ${fwVar('fontFamily', fwFallback.fontFamily)};
  font-size: ${typography.label.size};
  line-height: ${typography.label.lineHeight};
  color: ${fwVar('textSecondary', fwFallback.textSecondary)};
`;
