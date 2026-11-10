/* eslint-disable i18next/no-literal-string -- design impl: user-facing strings pending i18n wiring */
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';
import type { CalculatedMeasure, DataSource } from '@sisense/sdk-data';

import { useFormulaResult } from '../hooks/use-formula-result';
import { tokens as T } from '../tokens';

/** The preview's smallest height, in px: its header and one line of result. */
const MIN_HEIGHT = 80;

/**
 * The preview's value as text, in the reader's locale.
 *
 * @param value - The query's single value.
 * @param locale - The UI language, which picks the separators (`1,234.5` or `1.234,5`).
 * @returns The value with no more than two decimals, and none at or above a thousand.
 */
function formatValue(value: number | string | null, locale: string | undefined): string {
  if (value === null || value === '') return '';
  const numeric = typeof value === 'number' ? value : Number(value);
  if (Number.isNaN(numeric)) return String(value);
  const digits = Math.abs(numeric) >= 1000 ? 0 : 2;
  return new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(numeric);
}

/**
 * Props for the results preview.
 */
export interface ResultsPreviewProps {
  /** Data source the measure is queried against; without one no query runs. */
  dataSource: DataSource | undefined;
  /** Calculated measure built from the formula, or `null` when there is none to run. */
  measure: CalculatedMeasure | null;
  /** Whether the formula has errors; skips the query and shows the error state. */
  hasErrors: boolean;
  /** Whether the formula is empty; skips the query and shows the placeholder. */
  isEmpty: boolean;
  /** Dim + block interaction (AI decide read-only). */
  dimmed?: boolean;
  /**
   * Height in px, set with the splitter above the card. Without it the card shares the column with
   * the formula card; with it the card keeps that height, shrinking only when the column is shorter.
   */
  height?: number;
}

/**
 * Live KPI preview of the current calculated measure, as a card.
 *
 * @param props - The data source and measure to query, the formula's state, whether the preview is
 * dimmed, and its height when the splitter set one.
 * @returns The preview card.
 */
export function ResultsPreview(props: ResultsPreviewProps) {
  const { dataSource, measure, hasErrors, isEmpty, dimmed, height } = props;
  const { i18n } = useTranslation();
  const { value, isLoading, isError } = useFormulaResult(
    dataSource,
    measure,
    !hasErrors && !isEmpty,
  );
  const resolvedText =
    !isEmpty && !hasErrors && !isLoading && !isError && value !== null
      ? formatValue(value, i18n.language)
      : null;

  return (
    <Card style={height === undefined ? undefined : { flex: `0 1 ${height}px` }}>
      <CardHeader>
        <Overline>Results preview</Overline>
      </CardHeader>
      <CardBody>
        {isEmpty && <Muted>The result appears here once the formula is valid</Muted>}
        {!isEmpty && hasErrors && (
          <ErrorState>
            <ErrorText>Can&apos;t preview — fix the error above</ErrorText>
          </ErrorState>
        )}
        {!isEmpty && !hasErrors && isLoading && <Muted>Recalculating…</Muted>}
        {!isEmpty && !hasErrors && isError && (
          <Muted $tone="error">Couldn&apos;t run the formula (check the data connection)</Muted>
        )}
        {resolvedText !== null && <Value>{resolvedText}</Value>}
      </CardBody>
      {dimmed && <DimVeil />}
    </Card>
  );
}

const Muted = styled.div<{ $tone?: 'error' }>`
  font-family: ${T.fontUi};
  font-size: 12px;
  color: ${({ $tone }) => ($tone === 'error' ? T.negative : T.textTertiary)};
`;

const DimVeil = styled.div`
  position: absolute;
  inset: 0;
  background: rgba(249, 249, 251, 0.68);
  cursor: not-allowed;
  z-index: 5;
`;

const Overline = styled.span`
  font-family: ${T.fontUi};
  font-size: 11px;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: ${T.textSecondary};
`;
const Card = styled.div`
  flex: 0.8;
  display: flex;
  flex-direction: column;
  min-height: ${MIN_HEIGHT}px;
  background: ${T.bgPrimary};
  border: 1px solid ${T.borderDefault};
  border-radius: ${T.radiusM};
  overflow: hidden;
  position: relative;
`;
const CardHeader = styled.div`
  flex: none;
  height: 38px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 16px;
  border-bottom: 1px solid ${T.borderSubtle};
`;
const CardBody = styled.div`
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  /* No vertical padding: at its smallest the card is its header and one line of result. */
  padding: 0 12px;
`;
const ErrorState = styled.div`
  text-align: center;
`;
const ErrorText = styled.div`
  color: ${T.negative};
  font-family: ${T.fontUi};
  font-size: 12px;
`;
const Value = styled.div`
  font-family: ${T.fontDisplay};
  font-weight: 700;
  font-size: 32px;
  line-height: 40px;
  letter-spacing: -0.5px;
  color: ${T.textStrong};
`;
