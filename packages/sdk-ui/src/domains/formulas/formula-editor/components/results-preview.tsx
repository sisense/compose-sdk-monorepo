import { useEffect, useRef, useState } from 'react';

import styled from '@emotion/styled';
import type { TFunction } from '@sisense/sdk-common';
import type { Attribute, CalculatedMeasure, DataSource } from '@sisense/sdk-data';

import { instanceReason } from '../core/failure-message';
import { useEditorTranslation } from '../hooks/use-editor-translation';
import { useFormulaResult } from '../hooks/use-formula-result';
import { useFormulaValues } from '../hooks/use-formula-values';
import { tokens as T } from '../tokens';
import { ChevronLeftIcon, ChevronRightIcon } from './icons';

/** The preview's smallest height, in px: its header and one line of result. */
const MIN_HEIGHT = 80;

/** What the preview reads whenever it has no result of the formula on screen to show: its key. */
const PLACEHOLDER = 'formulaEditor.preview.placeholder';

/** A listed value's row, in px. */
const ROW_HEIGHT = 28;

/** The rows a page takes where the card cannot be measured. */
const DEFAULT_PAGE_SIZE = 3;

/** The query's failure, said in the card: its key. */
const QUERY_ERROR = 'formulaEditor.preview.queryError';

/** The query's failure with the instance's reason for it: its key. */
const QUERY_ERROR_REASON = 'formulaEditor.preview.queryErrorReason';

/**
 * What the card says of a failed query: why, in the instance's own words, when it gives a reason —
 * a function its query engine does not run, say — else only that the formula could not run. The
 * client's own words, such as a bare HTTP status, are no reason.
 *
 * @param error - The query's failure.
 * @param t - Translates the message.
 * @returns The message, as text.
 */
function queryErrorText(error: Error | undefined, t: TFunction): string {
  const reason = instanceReason(error)?.trim();
  return reason
    ? t(QUERY_ERROR_REASON, { reason, interpolation: { escapeValue: false } })
    : t(QUERY_ERROR);
}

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
  /**
   * A calculated dimension built from the formula, or `null` when there is none to run: given, the
   * card lists its values, a page at a time, instead of one value.
   */
  attribute?: Attribute | null;
  /** Whether the formula has errors; skips the query and shows the placeholder (the formula card shows the error). */
  hasErrors: boolean;
  /** Whether the formula is empty; skips the query and shows the placeholder. */
  isEmpty: boolean;
  /**
   * Whether the formula on screen has settled (see `usePreviewSettled`). Only a settled formula is
   * queried; until then the preview shows its placeholder. Defaults to `true`, for a formula that
   * cannot change.
   */
  settled?: boolean;
  /** Dim + block interaction (AI decide read-only). */
  dimmed?: boolean;
  /**
   * Height in px, set with the splitter above the card. Without it the card shares the column with
   * the formula card; with it the card keeps that height, shrinking only when the column is shorter.
   */
  height?: number;
}

/**
 * Live KPI preview of the current calculated measure, as a card: the result of the formula on
 * screen once it is in, otherwise the placeholder — with no formula, a broken one, one still being
 * typed, or while its query runs — and an error only when that query fails.
 *
 * @param props - The data source and measure to query, the formula's state, whether the preview is
 * dimmed, and its height when the splitter set one.
 * @returns The preview card.
 */
export function ResultsPreview(props: ResultsPreviewProps) {
  const {
    dataSource,
    measure,
    attribute,
    hasErrors,
    isEmpty,
    settled = true,
    dimmed,
    height,
  } = props;
  const { t } = useEditorTranslation();
  // A broken formula's error is the formula card's to show; the preview just has no result for it.
  const ready = !hasErrors && !isEmpty && settled;
  const queried = ready ? measure : null;
  const style = height === undefined ? undefined : { flex: `0 1 ${height}px` };

  if (attribute !== undefined) {
    return (
      <Card style={style}>
        {ready && attribute ? (
          <ValuesList dataSource={dataSource} attribute={attribute} />
        ) : (
          <CardBody>
            <Muted>{t(PLACEHOLDER)}</Muted>
          </CardBody>
        )}
        {dimmed && <DimVeil />}
      </Card>
    );
  }

  return (
    // No visible heading: the value says what it is. The label is for assistive technology.
    <Card role="region" aria-label={t('formulaEditor.preview.title')} style={style}>
      <CardBody>
        {queried ? (
          <PreviewAnswer dataSource={dataSource} measure={queried} />
        ) : (
          <Muted>{t(PLACEHOLDER)}</Muted>
        )}
      </CardBody>
      {dimmed && <DimVeil />}
    </Card>
  );
}

/** Props for {@link PreviewAnswer}. */
interface PreviewAnswerProps {
  /** Data source the measure is queried against. */
  dataSource: DataSource | undefined;
  /** The settled formula, as a measure. */
  measure: CalculatedMeasure;
}

/**
 * Runs a settled formula's query and shows its answer: the placeholder until it is in, then the
 * value, or an error when the query fails. A change to the formula unsettles it first, which
 * unmounts this, so an earlier formula's answer never shows for a later one.
 *
 * @param props - The data source to query and the settled formula's measure.
 * @returns The answer, or nothing for a query that returned no value.
 */
function PreviewAnswer(props: PreviewAnswerProps) {
  const { dataSource, measure } = props;
  const { t, i18n } = useEditorTranslation();
  const { value, isLoading, isError, error } = useFormulaResult(dataSource, measure, true);

  if (isLoading)
    return <Muted data-testid="csdk-formula-editor-preview-loading">{t(PLACEHOLDER)}</Muted>;
  if (isError)
    return (
      <Muted $tone="error" data-testid="csdk-formula-editor-preview-error">
        {queryErrorText(error, t)}
      </Muted>
    );
  return value === null ? null : (
    <Value data-testid="csdk-formula-editor-preview-value">
      {formatValue(value, i18n.language)}
    </Value>
  );
}

/**
 * How many rows of {@link ROW_HEIGHT} the element has room for, following its size as the splitter
 * moves; {@link DEFAULT_PAGE_SIZE} where it cannot be measured.
 *
 * @param ref - The element the rows fill.
 * @returns The rows that fit, at least one.
 */
function useRowsThatFit(ref: React.RefObject<HTMLElement | null>): number {
  const [rows, setRows] = useState(DEFAULT_PAGE_SIZE);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === 'undefined') return undefined;
    // The observer reports the size once it starts observing, then on every change.
    const observer = new ResizeObserver(() => {
      const height = element.clientHeight;
      if (height > 0) setRows(Math.max(1, Math.floor(height / ROW_HEIGHT)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return rows;
}

/** Props for {@link ValuesList}. */
interface ValuesListProps {
  /** Data source the calculated dimension is queried against. */
  dataSource: DataSource | undefined;
  /** The settled formula, as a calculated dimension. */
  attribute: Attribute;
}

/**
 * A calculated dimension's values, A→Z, a page at a time: a page is the rows the card has room for,
 * and its header pages them — `1–3 of 5` — or counts them when they all fit. Values come
 * 50 a query, so pages inside them turn at once; a page past them keeps the one
 * on screen, dimmed, until its values are in. Mounted per settled formula, so it starts on the first
 * page.
 *
 * @param props - The data source to query and the calculated dimension.
 * @returns The card's header and its rows.
 */
function ValuesList(props: ValuesListProps) {
  const { dataSource, attribute } = props;
  const { t } = useEditorTranslation();
  const { values, total, complete, isLoading, isError, error, loadMore } = useFormulaValues(
    dataSource,
    attribute,
    true,
  );
  const bodyRef = useRef<HTMLDivElement>(null);
  const pageSize = useRowsThatFit(bodyRef);
  // The page asked for, and the one on screen when it was asked for: that one stays, dimmed, until
  // the asked page's values are in.
  const [page, setPage] = useState({ first: 0, previous: 0 });
  // With no total, a page past the last value is only known once it comes back empty: the last page.
  const first =
    complete && page.first > 0 && page.first >= values.length
      ? Math.max(0, values.length - pageSize)
      : page.first;
  const end = total === undefined ? first + pageSize : Math.min(first + pageSize, total);
  // The page is ready once its rows are in, or once there are no more to come.
  const ready = values.length >= end || complete;
  // A page past the values loaded asks for the next ones.
  useEffect(() => {
    if (!ready && !isLoading && !isError && values.length > 0) loadMore();
  }, [ready, isLoading, isError, values.length, loadMore]);

  const known = total ?? (complete ? values.length : undefined);
  const waiting = values.length === 0 && !complete && !isError;
  const empty = complete && values.length === 0;
  const allFit = known !== undefined && known <= pageSize;
  // All of them fit — the card grew, or there are few: the whole list, from the first.
  const start = allFit ? 0 : ready ? first : page.previous;
  const rows = values.slice(start, start + pageSize);
  const atEnd =
    known !== undefined
      ? start + rows.length >= known
      : complete && start + rows.length >= values.length;

  let headerEnd: React.ReactNode = null;
  if (!isError && !waiting && !empty) {
    headerEnd = allFit ? (
      <Count>{t('formulaEditor.preview.valueCount', { count: known })}</Count>
    ) : (
      <Pager>
        <PageLabel>
          {known === undefined
            ? t('formulaEditor.preview.pageRange', { from: start + 1, to: start + rows.length })
            : t('formulaEditor.preview.pageRangeOf', {
                from: start + 1,
                to: start + rows.length,
                total: known,
              })}
        </PageLabel>
        <PageButton
          type="button"
          aria-label={t('formulaEditor.preview.previousPage')}
          disabled={!ready || start === 0}
          onClick={() => setPage({ first: Math.max(0, start - pageSize), previous: start })}
        >
          <ChevronLeftIcon size={14} color={T.textSecondary} />
        </PageButton>
        <PageButton
          type="button"
          aria-label={t('formulaEditor.preview.nextPage')}
          disabled={!ready || atEnd}
          onClick={() => setPage({ first: start + rows.length, previous: start })}
        >
          <ChevronRightIcon size={14} color={T.textSecondary} />
        </PageButton>
      </Pager>
    );
  }

  let body: React.ReactNode;
  if (isError)
    body = (
      <Message $tone="error" data-testid="csdk-formula-editor-preview-error">
        {queryErrorText(error, t)}
      </Message>
    );
  else if (waiting)
    body = <Message data-testid="csdk-formula-editor-preview-loading">{t(PLACEHOLDER)}</Message>;
  else if (empty) body = <Message>{t('formulaEditor.preview.noValues')}</Message>;
  else {
    body = (
      <Rows $dim={!ready} data-testid="csdk-formula-editor-preview-values">
        {rows.map((value, index) => (
          <Row key={start + index}>{value}</Row>
        ))}
      </Rows>
    );
  }

  return (
    <>
      <CardHeader>
        <Overline>{t('formulaEditor.preview.title')}</Overline>
        {headerEnd}
      </CardHeader>
      <ValuesBody ref={bodyRef}>{body}</ValuesBody>
    </>
  );
}

const Muted = styled.div<{ $tone?: 'error' }>`
  /* The instance's reason for a failure can run longer than the card: it scrolls, never cut. */
  max-height: 100%;
  overflow-y: auto;
  overflow-wrap: anywhere;
  text-align: center;
  font-family: ${T.fontUi};
  font-size: 13px;
  color: ${({ $tone }) => ($tone === 'error' ? T.negative : T.textTertiary)};
`;

const DimVeil = styled.div`
  position: absolute;
  inset: 0;
  background: ${T.veil};
  cursor: not-allowed;
  z-index: 5;
`;

const Overline = styled.span`
  /* A panel's title in the regular body text style. */
  font-family: ${T.fontUi};
  font-size: 13px;
  font-weight: 400;
  color: ${T.textPrimary};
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
const Value = styled.div`
  font-family: ${T.fontDisplay};
  font-weight: 700;
  font-size: 32px;
  line-height: 40px;
  letter-spacing: -0.5px;
  color: ${T.textStrong};
`;
const ValuesBody = styled.div`
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;
const Rows = styled.div<{ $dim: boolean }>`
  display: flex;
  flex-direction: column;
  opacity: ${({ $dim }) => ($dim ? 0.4 : 1)};
`;
const Row = styled.div`
  flex: none;
  box-sizing: border-box;
  height: ${ROW_HEIGHT}px;
  display: flex;
  align-items: center;
  padding: 0 16px;
  border-bottom: 1px solid ${T.borderSubtle};
  font-family: ${T.fontUi};
  font-size: 13px;
  line-height: 18px;
  color: ${T.textPrimary};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
const Message = styled.div<{ $tone?: 'error' }>`
  flex: 1;
  min-height: 0;
  display: flex;
  /* Safe: a reason taller than the body starts at its top and scrolls, rather than losing its start. */
  align-items: safe center;
  justify-content: center;
  overflow-y: auto;
  overflow-wrap: anywhere;
  padding: 0 12px;
  text-align: center;
  font-family: ${T.fontUi};
  font-size: 13px;
  line-height: 16px;
  color: ${({ $tone }) => ($tone === 'error' ? T.negative : T.textTertiary)};
`;
const Pager = styled.span`
  margin-left: auto;
  margin-right: -8px;
  display: inline-flex;
  align-items: center;
  gap: 2px;
`;
const PageLabel = styled.span`
  margin-right: 6px;
  font-family: ${T.fontDisplay};
  font-size: 11px;
  line-height: 16px;
  color: ${T.textSecondary};
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
`;
const PageButton = styled.button`
  width: 24px;
  height: 24px;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  cursor: pointer;
  &:hover:not(:disabled) {
    background: ${T.hover};
  }
  &:disabled {
    opacity: 0.35;
    cursor: default;
  }
`;
const Count = styled.span`
  margin-left: auto;
  font-family: ${T.fontDisplay};
  font-size: 11px;
  line-height: 16px;
  color: ${T.textSecondary};
  white-space: nowrap;
`;
