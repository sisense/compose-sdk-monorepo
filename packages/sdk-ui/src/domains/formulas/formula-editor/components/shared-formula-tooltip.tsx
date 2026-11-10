/* eslint-disable i18next/no-literal-string -- design impl: user-facing strings pending i18n wiring */
import styled from '@emotion/styled';

import { tokens as T } from '../tokens';
import type { SharedFormula } from '../types';
import { FormulaText } from './formula-text';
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

/**
 * "Sep 12 2026" — a date the tooltip can show without a locale dependency.
 *
 * @param iso - Timestamp of the formula's last change, as the instance reports it.
 * @returns The date as a short month, day and year, or `null` when there is no timestamp or it
 *   cannot be parsed.
 */
function formatModified(iso: string | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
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
}

/**
 * The shared-formula row's details card — the same hover card the Functions list uses, in the same
 * place beside the row. It shows what the formula is FOR: its description and its definition. The
 * AI context is guidance written for a model, not for the person hovering a row, so it stays in the
 * save dialog where it is edited.
 *
 * @param props - Component props.
 * @returns The hover card for the formula.
 */
export function SharedFormulaTooltip(props: SharedFormulaTooltipProps) {
  const { formula, anchor } = props;
  const modified = formatModified(formula.lastUpdated);
  const meta = [modified && `Modified ${modified}`, formula.ownerName && `By ${formula.ownerName}`]
    .filter(Boolean)
    .join(' · ');
  // The definition closes the card unless the who-and-when line follows it.
  const Definition = meta ? HoverCardSection : HoverCardFooter;

  return (
    <HoverCard anchor={anchor}>
      <HoverCardHeader>
        <HoverCardTitle>{formula.name}</HoverCardTitle>
        {formula.description && <HoverCardDescription>{formula.description}</HoverCardDescription>}
      </HoverCardHeader>

      <Definition>
        <HoverCardOverline>Formula</HoverCardOverline>
        <HoverCardCode>
          <FormulaText text={formula.expression} />
        </HoverCardCode>
      </Definition>

      {meta && (
        <HoverCardFooter>
          <MetaLine>{meta}</MetaLine>
        </HoverCardFooter>
      )}
    </HoverCard>
  );
}

SharedFormulaTooltip.displayName = 'SharedFormulaTooltip';

const MetaLine = styled.div`
  font-family: ${T.fontUi};
  font-size: 11px;
  color: ${T.textSecondary};
`;
