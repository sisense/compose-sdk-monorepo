import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Trans } from 'react-i18next';

import styled from '@emotion/styled';
import type { DataSource, Filter } from '@sisense/sdk-data';

import { FilterEditor } from '@/domains/filters/components/filter-editor-popover/filter-editor';
import type {
  RankingMeasureHost,
  RankingMeasureRequest,
} from '@/domains/filters/components/filter-editor-popover/types';

import { useEditorTranslation } from '../hooks/use-editor-translation';
import { tokens as T } from '../tokens';
import type { FormulaColumn } from '../types';
import { TypeBadge } from './catalog-content';
import { DataSourceIcon, FilterIcon, TableIcon } from './icons';
import {
  STEP_COLUMN_SIDE,
  STEP_COLUMN_WIDTH,
  StepActionButton,
  StepBackButton,
  StepBand,
  StepBody,
  StepFooter,
  StepNote,
} from './step-styles';

/** Where a token's values come from, for the step's Source label. */
export interface FilterSource {
  /** The data source's title, when it is known. */
  dataSource?: string;
  /** The column's table, when it is known. */
  table?: string;
  /** The column's own name, which the token may rename. */
  column: string;
  /** The column's type, for its badge. */
  type: FormulaColumn['type'];
}

/** Props of {@link FilterStep}. */
interface FilterStepProps {
  /** The token being filtered, as it reads in the formula. */
  name: string;
  /** Where the token's values come from. */
  source: FilterSource;
  /** The filter to start from: the token's current one, or an empty members filter. */
  filter: Filter;
  /** Data source the filter's members are fetched from. */
  dataSource?: DataSource;
  /** Opens Ranked by — a level over this one — for what a Top or Bottom condition ranks by. */
  onOpenRankedBy: (request: RankingMeasureRequest) => void;
  /** While a level over it is open: hidden, and kept as it is, half-made ranking included. */
  hidden?: boolean;
  /** Called with the edited filter when Apply is pressed. */
  onApply: (filter: Filter) => void;
  /** Called on Back, or Escape inside the step. */
  onBack: () => void;
}

/**
 * A token's filter as a step in the editor's own frame: a label saying where the values come from,
 * then CSDK's full filter editor — members, conditions, ranking, ranges, dates — on the editor's
 * grid, with Back and Apply. The editor's title bar shows the path; this fills the body and the
 * footer. A ranking's Ranked by opens a level over the step, which stays as it is underneath.
 *
 * @param props - The token, its source and filter, the data source and the step's handlers.
 * @returns The step's body and footer, for the editor's frame.
 */
export function FilterStep(props: FilterStepProps) {
  const {
    name,
    source,
    filter,
    dataSource,
    onOpenRankedBy,
    hidden = false,
    onApply,
    onBack,
  } = props;
  const { t, i18n } = useEditorTranslation();
  const [edited, setEdited] = useState<Filter | null>(filter);
  // A Top or Bottom with nothing to rank by yet: the reason Apply is off.
  const [waiting, setWaiting] = useState(false);
  const stepRef = useRef<HTMLDivElement | null>(null);
  const dataSourceTitle =
    source.dataSource ?? (typeof dataSource === 'string' ? dataSource : dataSource?.title);

  // One host for the editor's life: its controls report to it from an effect, which a new object
  // each render would re-run.
  const openRankedByRef = useRef(onOpenRankedBy);
  useLayoutEffect(() => {
    openRankedByRef.current = onOpenRankedBy;
  });
  // The control that opened Ranked by: the keyboard goes back to it when the step shows again.
  const openerRef = useRef<HTMLElement | null>(null);
  const rankingHost = useMemo<RankingMeasureHost>(
    () => ({
      pick: (request) => {
        const active = document.activeElement;
        openerRef.current =
          active instanceof HTMLElement && stepRef.current?.contains(active) ? active : null;
        openRankedByRef.current(request);
      },
      onWaitingChange: setWaiting,
    }),
    [],
  );
  const wasHidden = useRef(hidden);
  useEffect(() => {
    if (wasHidden.current && !hidden && openerRef.current?.isConnected) openerRef.current.focus();
    wasHidden.current = hidden;
  }, [hidden]);

  return (
    <StepView $hidden={hidden} data-testid="csdk-formula-editor-filter-view">
      <FilterBody
        ref={stepRef}
        onKeyDown={(event) => {
          // Only from inside the step: Escape in a member list or menu closes that, not the step.
          if (event.key === 'Escape' && stepRef.current?.contains(event.target as Node)) {
            // Handled: the dialog must not take the same press as a second step back.
            event.preventDefault();
            onBack();
          }
        }}
      >
        <StepBand>
          <SourceColumn>
            <SourceCard>
              <SourcePath>
                {dataSourceTitle && (
                  <>
                    <DataSourceIcon size={18} color={T.textPrimary} />
                    <span>{dataSourceTitle}</span>
                    <PathSlash aria-hidden="true">/</PathSlash>
                  </>
                )}
                {source.table && (
                  <>
                    <TableIcon size={18} color={T.textPrimary} />
                    <span>{source.table}</span>
                    <PathSlash aria-hidden="true">/</PathSlash>
                  </>
                )}
                <TypeBadge type={source.type} />
                <ColumnName>{source.column}</ColumnName>
              </SourcePath>
              <Scope>
                {/* Escaped for Trans's parse, unescaped back: a name with `<` or `&` stays text. */}
                <Trans
                  t={t}
                  i18n={i18n}
                  i18nKey="formulaEditor.filter.scope"
                  values={{ name }}
                  components={{ name: <ScopeName /> }}
                  shouldUnescape
                />
              </Scope>
            </SourceCard>
          </SourceColumn>
        </StepBand>
        <EditorColumn>
          <EditorSlot>
            <FilterEditor
              filter={filter}
              onChange={setEdited}
              defaultDataSource={dataSource}
              rankingMeasureHost={rankingHost}
            />
          </EditorSlot>
          {waiting && !edited && (
            <WaitingLine>
              <InfoIcon />
              {t('formulaEditor.filter.waitingForRanking', {
                name,
                interpolation: { escapeValue: false },
              })}
            </WaitingLine>
          )}
        </EditorColumn>
      </FilterBody>
      <StepFooter>
        <StepNote>
          <FilterIcon size={14} color={T.textSecondary} />
          {t('formulaEditor.filter.appliesToTokenOnly')}
        </StepNote>
        <StepBackButton
          type="button"
          onClick={onBack}
          data-testid="csdk-formula-editor-back-button"
        >
          {t('formulaEditor.common.back')}
        </StepBackButton>
        <StepActionButton
          type="button"
          disabled={!edited}
          onClick={() => edited && onApply(edited)}
          data-testid="csdk-formula-editor-apply-button"
        >
          {t('formulaEditor.common.apply')}
        </StepActionButton>
      </StepFooter>
    </StepView>
  );
}

/**
 * A circled `i`, for a line that explains.
 *
 * @returns The icon.
 */
function InfoIcon() {
  return (
    <svg width={14} height={14} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx={8} cy={8} r={6.5} stroke={T.textSecondary} />
      <path d="M8 7.2v4M8 4.8v.4" stroke={T.textSecondary} strokeLinecap="round" />
    </svg>
  );
}

// The step's body and footer as the frame's own rows, or hidden while a level is over it.
const StepView = styled.div<{ $hidden: boolean }>`
  display: ${({ $hidden }) => ($hidden ? 'none' : 'contents')};
`;
/** The Source band at the top, the filter right under it. */
const FilterBody = styled(StepBody)`
  flex-direction: column;
  justify-content: flex-start;
`;
/** The steps' column — the large editor's 720 px, the small one's whole width. */
const SourceColumn = styled.div`
  box-sizing: border-box;
  max-width: ${STEP_COLUMN_WIDTH}px;
  margin: 0 auto;
  padding: 40px ${STEP_COLUMN_SIDE}px 8px;
`;
// What is filtered, on the grey formulas and their sources sit on in the editor's cards.
const SourceCard = styled.div`
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 12px 16px;
  border-radius: ${T.radiusM};
  background: ${T.bgSubtle};
`;
const SourcePath = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  font-family: ${T.fontDisplay};
  font-size: 13px;
  line-height: 16px;
  color: ${T.textPrimary};

  & > svg {
    flex: none;
  }
`;
// Between the levels of the Source path: a slash, quieter than the names it parts.
const PathSlash = styled.span`
  color: ${T.textTertiary};
`;
const ColumnName = styled.span`
  font-weight: 500;
  color: ${T.textPrimary};
`;
// The token's name in the line, plain: a chip there drew the eye from the filter.
const ScopeName = styled.span`
  font-weight: 600;
`;
const Scope = styled.div`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ${T.fontDisplay};
  font-size: 13px;
  line-height: 22px;
  color: ${T.textSecondary};
`;
/** The filter in the steps' column, under the Source band. */
const EditorColumn = styled.div`
  box-sizing: border-box;
  width: 100%;
  max-width: ${STEP_COLUMN_WIDTH}px;
  align-self: center;
  /* Right under the Source: what is filtered, then how. */
  padding: 32px ${STEP_COLUMN_SIDE}px 24px;
`;
/** CSDK's Filter Editor brings the popover's 40 px inset; in the frame, the column is its inset. */
const EditorSlot = styled.div`
  & > div {
    padding: 0;
  }
  /* Its rows at one even step from the top, not spread over the room left: the Include all row's
     own 42 px under it brought down to the 24 px between the others. */
  & [aria-label^='Filter editor'] {
    justify-content: flex-start;
  }
  & [aria-label^='Filter editor'] > [data-row='include-all'] {
    margin-bottom: 24px;
  }
`;
/** Under the ranking row — the last section, with its 24 px margin — and level with its select. */
const WaitingLine = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  margin: -16px 0 0 34px;
  font-family: ${T.fontDisplay};
  font-size: 11px;
  line-height: 16px;
  color: ${T.textSecondary};
`;
