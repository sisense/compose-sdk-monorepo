import styled from '@emotion/styled';

import { useEditorTranslation } from '../hooks/use-editor-translation';
import { useFormulaUsage } from '../hooks/use-formula-usage';
import { useHeldLoading } from '../hooks/use-held-loading';
import { tokens as T } from '../tokens';
import type { SharedFormula } from '../types';
import { scrollArea } from './common-styles';
import { FormulaText, WRAP_LONG_RUNS } from './formula-text';
import {
  HoverCard,
  HoverCardCode,
  HoverCardDescription,
  HoverCardFooter,
  HoverCardHeader,
  HoverCardOverline,
  HoverCardSection,
  HoverCardTitle,
} from './hover-card';
import { FxIcon, ManageIcon } from './icons';
import { SharedFormulaUsageList } from './shared-formula-popovers';

/** Places the card shows before its Used in list scrolls. */
const USED_IN_ROWS = 5;

/**
 * "Sep 12 2026" — a formula's last change as the row tooltip and Manage show it.
 *
 * @param iso - Timestamp of the formula's last change, as the instance reports it.
 * @param locale - The editor's language, so the date reads as the sentence around it does.
 * @returns The date as a short month, day and year, or `null` when there is no timestamp or it
 *   cannot be parsed.
 */
export function formatModified(iso: string | undefined, locale: string): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' });
}

/**
 * Props for {@link SharedFormulaTooltip}.
 */
export interface SharedFormulaTooltipProps {
  /**
   * The shared formula to describe: its name, description and definition, plus who changed it last
   * and when, if the instance reports them.
   */
  formula: SharedFormula;
  /** Viewport rect of the row the tooltip belongs to. */
  anchor: DOMRect;
  /** Builds a dashboard URL, so a place in Used in opens in a new tab. */
  dashboardHref?: (oid: string) => string;
  /** The pointer entered the card: it holds itself open, so Used in can be used. */
  onMouseEnter?: () => void;
  /** The pointer left the card. */
  onMouseLeave?: () => void;
  /** Opens Manage for the formula, from the card's head; none, no button. */
  onManage?: () => void;
}

/**
 * The shared-formula row's details card — the same hover card the Functions list uses, in the same
 * place beside the row. It shows what the formula is FOR: its description and its definition, then
 * where it is used, as Manage lists it, scrolling past five places. The AI context is
 * guidance written for a model, not for the person hovering a row, so it stays in the save dialog
 * where it is edited.
 *
 * @param props - Component props.
 * @returns The hover card for the formula.
 */
export function SharedFormulaTooltip(props: SharedFormulaTooltipProps) {
  const { formula, anchor, dashboardHref, onMouseEnter, onMouseLeave, onManage } = props;
  const { t, i18n } = useEditorTranslation();
  // Only a formula the instance stores has places to look up. The loader holds for a beat, so a
  // quick answer does not flash it.
  const { usage, isLoading: usageLoading } = useFormulaUsage(formula.oid);
  const isLoading = useHeldLoading(usageLoading);
  const counted = !isLoading && !usage.unknown && usage.total > 0;
  const modified = formatModified(formula.lastUpdated, i18n.language);
  const meta = modified
    ? t('formulaEditor.sharedFormulas.modified.on', {
        date: modified,
        interpolation: { escapeValue: false },
      })
    : '';

  return (
    <HoverCard
      anchor={anchor}
      label={formula.name}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <HoverCardHeader>
        <TitleRow>
          <CardTitle>
            <FxIcon size={16} color={T.textPrimary} />
            <HoverCardTitle title={formula.name}>{formula.name}</HoverCardTitle>
          </CardTitle>
        </TitleRow>
        {formula.description && <HoverCardDescription>{formula.description}</HoverCardDescription>}
      </HoverCardHeader>

      {/* The definition in a framed box, as Manage shows a formula. */}
      <Definition $last={!meta && !onManage && !formula.oid}>
        <DefinitionCode>
          <FormulaText text={formula.expression} />
        </DefinitionCode>
      </Definition>

      {formula.oid && (
        <UsedIn $last={!meta && !onManage}>
          <UsedInHead>
            <HoverCardOverline>
              {counted
                ? t('formulaEditor.sharedFormulas.usedIn.titleWithTotal', { total: usage.total })
                : t('formulaEditor.sharedFormulas.usedIn.title')}
            </HoverCardOverline>
          </UsedInHead>
          <SharedFormulaUsageList
            // Another formula's card starts with its first places again.
            key={formula.oid}
            usage={usage}
            isLoading={isLoading}
            dashboardHref={dashboardHref}
            maxRows={USED_IN_ROWS}
          />
        </UsedIn>
      )}

      {(meta || onManage) && (
        // Who changed it last and when, and Manage at the end.
        <Footer>
          <MetaLine>{meta}</MetaLine>
          {onManage && (
            <ManageButton type="button" onClick={onManage}>
              <ManageIcon size={16} color={T.textPrimary} weight={1.6} />
              {t('formulaEditor.common.manage')}
            </ManageButton>
          )}
        </Footer>
      )}
    </HoverCard>
  );
}

SharedFormulaTooltip.displayName = 'SharedFormulaTooltip';

// The name, and Manage at the head's end.
const TitleRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 20px;
  margin-right: -6px;
`;
const CardTitle = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  & > svg {
    flex: none;
  }
`;
const Footer = styled(HoverCardFooter)`
  display: flex;
  align-items: center;
  gap: 8px;
`;
// Manage at the footer's end, framed.
const ManageButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  flex: none;
  margin-left: auto;
  padding: 0 10px;
  border: 1px solid ${T.borderDefault};
  border-radius: ${T.radiusS};
  background: ${T.bgPrimary};
  font-family: ${T.fontUi};
  font-size: 13px;
  line-height: 1;
  color: ${T.textPrimary};
  cursor: pointer;
  &:hover {
    background: ${T.hover};
  }
`;

const Definition = styled(HoverCardSection)<{ $last: boolean }>`
  ${({ $last }) => ($last ? 'border-bottom: none;' : '')}
`;
/** Lines of a long definition the card shows before it scrolls. */
const DEFINITION_LINES = 3;
const DEFINITION_LINE_HEIGHT = 24;
// A long definition wraps, its own line breaks kept, and never scrolls sideways; past three lines
// the box scrolls down, so the card keeps its size whatever the formula's length.
const DefinitionCode = styled(HoverCardCode)`
  margin-top: 0;
  padding: 6px 12px;
  border: 1px solid ${T.borderSubtle};
  border-radius: ${T.radiusM};
  background: ${T.bgSubtle};
  box-sizing: border-box;
  line-height: ${DEFINITION_LINE_HEIGHT}px;
  max-height: ${DEFINITION_LINES * DEFINITION_LINE_HEIGHT + 14}px;
  white-space: pre-wrap;
  overflow-x: hidden;
  overflow-y: auto;
  ${scrollArea}
  ${WRAP_LONG_RUNS}
`;

// Its rows run edge to edge, as in Manage; the heading keeps the card's sides.
// The list ends 8px above the line under it, so a hovered last row does not run into it.
const UsedIn = styled.div<{ $last: boolean }>`
  padding-bottom: 8px;
  ${({ $last }) => !$last && `border-bottom: 1px solid ${T.borderSubtle};`}
`;
const UsedInHead = styled.div`
  padding: 10px 16px 6px;
`;
const MetaLine = styled.div`
  font-family: ${T.fontUi};
  font-size: 11px;
  color: ${T.textSecondary};
`;
