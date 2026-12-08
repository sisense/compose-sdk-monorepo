import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';
import type { BaseMeasure, DataSource, Measure } from '@sisense/sdk-data';
import { isDimensionalCalculatedMeasure } from '@sisense/sdk-data';

import { AddMeasurePopover } from '@/domains/data-browser/add-measure-popover/add-measure-popover';
import { getRankingMeasureDisplayName } from '@/domains/data-browser/add-measure-popover/measure-ranking-title';
import { MenuIcon } from '@/domains/filters/components/icons/menu-icon.js';
import { FormulaMark } from '@/domains/formulas/formula-editor/components/formula-mark';
import { tokens as formulaTokens } from '@/domains/formulas/formula-editor/tokens';
import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';

import { Input } from '../../common/input.js';
import { SingleSelect } from '../../common/select/single-select.js';
import { useFilterEditorContext } from '../../filter-editor-context.js';
import { dateLevelGranularities } from '../common/granularities.js';

const CountInput = styled(Input)<Themable>`
  width: 64px;
  margin-left: 6px;
  margin-right: 4px;
  background-color: ${({ theme }) => theme.general.popover.input.backgroundColor};
  color: ${({ theme }) => theme.general.popover.input.textColor};
`;

const DateLevelSelect = styled(SingleSelect<string>)`
  width: 112px;
  margin-left: 5px;
`;

const RankedByLabel = styled.span<Themable>`
  margin-left: 5px;
  margin-right: 8px;
  font-size: 13px;
  line-height: 28px;
  white-space: nowrap;
  color: ${({ theme }) => theme.general.popover.input.textColor};
`;

const RankedByField = styled.button<Themable & { disabled?: boolean; $wide?: boolean }>`
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  position: relative;
  width: ${({ $wide }) => ($wide ? 232 : 160)}px;
  height: 28px;
  background: ${({ theme }) => theme.general.popover.input.backgroundColor};
  border-radius: 4px;
  border: none;
  padding: 0 28px 0 12px;
  cursor: pointer;
  font-family: inherit;
  text-align: left;

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
    pointer-events: none;
  }
`;

const RankedByFieldText = styled.span<Themable & { isPlaceholder: boolean }>`
  flex: 1;
  min-width: 0;
  font-size: 13px;
  line-height: 28px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: ${({ theme }) => theme.general.popover.input.textColor};
  opacity: ${({ isPlaceholder }) => (isPlaceholder ? 0.6 : 1)};
`;

const RankedByFieldIcon = styled(MenuIcon)`
  position: absolute;
  right: 4px;
  top: 50%;
  transform: translateY(-50%) rotate(90deg);
  width: 16px;
  height: 16px;
  flex-shrink: 0;
`;

// The field opens a level of the host's own, not a popover: it ends in a chevron.
const RankedByFieldChevron = styled.svg<Themable>`
  position: absolute;
  right: 2px;
  top: 50%;
  transform: translateY(-50%);
  width: 20px;
  height: 20px;
  flex-shrink: 0;

  path {
    fill: ${({ theme }) => theme.general.popover.input.textColor};
  }
`;

// A formula the ranking ranks by: its mark, then the formula, in the field's text colour.
const RankedByMark = styled(FormulaMark)<Themable>`
  margin-right: 5px;
  color: ${({ theme }) => theme.general.popover.input.textColor};
`;

const FormulaText = styled.span<Themable>`
  font-family: ${formulaTokens.fontCode};
  font-size: 12px;
  color: ${({ theme }) => theme.general.popover.input.textColor};
`;

/**
 * Props for the ranking count, date level, and ranked-by measure controls.
 */
export type RankingConditionControlsProps = {
  /** Current ranking count (minimum 1). */
  count: number;
  /** Selected measure used to rank members, or null when unset. */
  measure: Measure | null;
  /** Called when the user changes the ranking count. */
  onCountChange: (count: number) => void;
  /** Called when the user selects a measure from the popover, or from the ranking host. */
  onMeasureChange: (measure: Measure) => void;
  /** Whether to render the ranked-by measure selector (default true). */
  showRankedBy?: boolean;
  /** Whether to render the date level selector (default false). */
  showDateLevel?: boolean;
  /** Current date granularity when `showDateLevel` is true. */
  dateLevel?: string;
  /** Called when the user changes the date level. */
  onDateLevelChange?: (granularity: string) => void;
  /** Disables count input and ranked-by selector when true. */
  disabled?: boolean;
  /**
   * Whether the controls' section is the selected one; a ranking host is told while it waits for a
   * measure.
   */
  active?: boolean;
};

/**
 * Renders shared Top/Bottom ranking controls: count input, optional date level, and ranked-by measure.
 *
 * @param props - Ranking control state and change handlers.
 * @returns Fragment containing ranking UI controls.
 */
export const RankingConditionControls = (props: RankingConditionControlsProps) => {
  const {
    count,
    measure,
    onCountChange,
    onMeasureChange,
    showRankedBy = true,
    showDateLevel = false,
    dateLevel,
    onDateLevelChange,
    disabled = false,
    active = false,
  } = props;
  const { t } = useTranslation();
  const { themeSettings } = useThemeContext();
  const { dataSources, rankingMeasureHost: host } = useFilterEditorContext();
  const [measurePopoverAnchor, setMeasurePopoverAnchor] = useState<HTMLElement | null>(null);
  const [measurePopoverOpen, setMeasurePopoverOpen] = useState(false);

  const resolvedDataSources = useMemo((): DataSource[] => dataSources, [dataSources]);

  const translatedDateLevels = useMemo(
    () =>
      dateLevelGranularities.map((item) => ({
        ...item,
        displayValue: t(item.displayValue),
      })),
    [t],
  );

  const rankedByDisplayName = useMemo(() => getRankingMeasureDisplayName(measure, t), [measure, t]);
  // A host that picks the measure itself says why Apply is off while the ranking has none.
  const waiting = active && !measure && showRankedBy;
  useEffect(() => {
    if (!host?.onWaitingChange) return;
    host.onWaitingChange(waiting);
    return () => host.onWaitingChange?.(false);
  }, [host, waiting]);
  const rankedByFormula = Boolean(host && measure && isDimensionalCalculatedMeasure(measure));

  const handleCountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const parsed = parseInt(e.target.value, 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      onCountChange(parsed);
    }
  };

  return (
    <>
      <CountInput
        theme={themeSettings}
        type="number"
        value={count}
        min={1}
        step={1}
        onChange={handleCountChange}
        disabled={disabled}
        aria-label="Ranking count input"
      />
      {showDateLevel && dateLevel !== undefined && onDateLevelChange && (
        <DateLevelSelect
          value={dateLevel}
          items={translatedDateLevels}
          onChange={onDateLevelChange}
          aria-label="Date level select"
        />
      )}
      {showRankedBy && (
        <>
          <RankedByLabel theme={themeSettings}>{t('filterEditor.labels.rankedBy')}</RankedByLabel>
          <RankedByField
            type="button"
            theme={themeSettings}
            $wide={rankedByFormula}
            disabled={disabled || resolvedDataSources.length === 0}
            onClick={(event) => {
              if (host) {
                host.pick({
                  current: measure,
                  dataSources: resolvedDataSources,
                  onPick: onMeasureChange,
                });
                return;
              }
              setMeasurePopoverAnchor(event.currentTarget);
              setMeasurePopoverOpen(true);
            }}
            aria-label="Select ranked by measure"
            title={rankedByFormula ? rankedByDisplayName : undefined}
          >
            {rankedByFormula && <RankedByMark theme={themeSettings} />}
            <RankedByFieldText theme={themeSettings} isPlaceholder={!measure}>
              {rankedByFormula ? (
                <FormulaText theme={themeSettings}>{rankedByDisplayName}</FormulaText>
              ) : (
                rankedByDisplayName || t('filterEditor.labels.selectField')
              )}
            </RankedByFieldText>
            {host ? (
              <RankedByFieldChevron aria-hidden="true" viewBox="0 0 24 24" theme={themeSettings}>
                <path d="M13.34 12.5l-2.72-3.175a.5.5 0 1 1 .76-.65l2.998 3.5a.5.5 0 0 1 0 .65l-2.998 3.5a.5.5 0 1 1-.76-.65l2.72-3.175z" />
              </RankedByFieldChevron>
            ) : (
              <RankedByFieldIcon aria-hidden="true" />
            )}
          </RankedByField>
          {!host && measurePopoverAnchor && resolvedDataSources.length > 0 && (
            <AddMeasurePopover
              anchorEl={measurePopoverAnchor}
              isOpen={measurePopoverOpen}
              onClose={() => setMeasurePopoverOpen(false)}
              dataSources={resolvedDataSources}
              initialDataSource={resolvedDataSources[0]}
              onMeasureCreated={(createdMeasure: BaseMeasure) => {
                onMeasureChange(createdMeasure);
                setMeasurePopoverOpen(false);
              }}
            />
          )}
        </>
      )}
    </>
  );
};
