import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';

import { ChevronGlyph } from './browser-icons';
import { getBrowserPageList } from './paging/browser-paging';
import type { ResolvedBrowserTheme } from './resolve-browser-theme';

type BrowserPagerProps = {
  /** The range text, for example "1–12 of 40 items". */
  readonly rangeLabel: string;
  /** Zero-based index of the page shown. */
  readonly pageIndex: number;
  readonly pageCount: number;
  readonly pageSize: number;
  readonly pageSizeOptions: readonly number[];
  /** Called with the zero-based index of the page to show. */
  readonly onPageChange: (pageIndex: number) => void;
  readonly onPageSizeChange: (pageSize: number) => void;
  readonly theme: ResolvedBrowserTheme;
};

/**
 * The browser's pager, as a data table draws it: the range of items shown and Rows per page on the
 * left; Previous, the page numbers (with gaps past seven pages) and Next on the right.
 *
 * @param props - The page, the page size and their change handlers, the range text and the theme.
 * @returns The pager.
 */
export const BrowserPager = (props: BrowserPagerProps) => {
  const {
    rangeLabel,
    pageIndex,
    pageCount,
    pageSize,
    pageSizeOptions,
    onPageChange,
    onPageSizeChange,
    theme,
  } = props;
  const { t } = useTranslation();
  const pageNumber = pageIndex + 1;

  const handlePageSizeChange = useCallback(
    (event: React.ChangeEvent<HTMLSelectElement>) => onPageSizeChange(Number(event.target.value)),
    [onPageSizeChange],
  );
  const goToPreviousPage = useCallback(
    () => onPageChange(pageIndex - 1),
    [onPageChange, pageIndex],
  );
  const goToNextPage = useCallback(() => onPageChange(pageIndex + 1), [onPageChange, pageIndex]);

  const buttonColors = {
    textColor: theme.primaryTextColor,
    disabledTextColor: theme.secondaryTextColor,
    currentBackgroundColor: theme.backgroundColor,
    lineColor: theme.fieldBorderColor,
    hoverColor: theme.hoverSurfaceColor,
    focusColor: theme.brandColor,
  };

  return (
    <PagerRoot
      aria-label={t('browser.pager.label')}
      textColor={theme.primaryTextColor}
      fontFamily={theme.fontFamily}
    >
      <PagerGroup gap={12}>
        <span aria-live="polite">{rangeLabel}</span>
        <PagerGroup gap={8}>
          {/* The select carries the same words as its name; the visible ones are not read twice. */}
          <span aria-hidden>{t('browser.pager.rowsPerPage')}</span>
          <PageSizeSelect
            aria-label={t('browser.pager.rowsPerPage')}
            value={pageSize}
            lineColor={theme.fieldBorderColor}
            backgroundColor={theme.backgroundColor}
            focusColor={theme.brandColor}
            onChange={handlePageSizeChange}
          >
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </PageSizeSelect>
        </PagerGroup>
      </PagerGroup>
      <PagerGroup gap={4}>
        <PageButton
          type="button"
          disabled={pageNumber <= 1}
          onClick={goToPreviousPage}
          {...buttonColors}
        >
          <ChevronGlyph direction="left" />
          {t('browser.pager.previous')}
        </PageButton>
        {getBrowserPageList(pageNumber, pageCount).map((entry, index) =>
          entry === 'gap' ? (
            <Gap key={`gap-${index}`} aria-hidden textColor={theme.secondaryTextColor}>
              …
            </Gap>
          ) : (
            <PageButton
              key={entry}
              type="button"
              aria-label={t('browser.pager.goToPage', { page: entry })}
              aria-current={entry === pageNumber ? 'page' : undefined}
              isCurrent={entry === pageNumber}
              onClick={() => onPageChange(entry - 1)}
              {...buttonColors}
            >
              {entry}
            </PageButton>
          ),
        )}
        <PageButton
          type="button"
          disabled={pageNumber >= pageCount}
          onClick={goToNextPage}
          {...buttonColors}
        >
          {t('browser.pager.next')}
          <ChevronGlyph direction="right" />
        </PageButton>
      </PagerGroup>
    </PagerRoot>
  );
};

// The range and Rows per page at the start, the page buttons at the end, on one 36px line.
const PagerRoot = styled.nav<{ textColor: string; fontFamily: string }>`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 36px;
  padding: 4px 0;
  font-family: ${({ fontFamily }) => fontFamily};
  font-size: 13px;
  line-height: 16px;
  color: ${({ textColor }) => textColor};
`;

// Wraps onto more lines when the pager is too narrow for it, rather than running out of the body.
const PagerGroup = styled.div<{ gap: number }>`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({ gap }) => gap}px;
  min-width: 0;
`;

// A 72px single select in the field line, as the search box: no clear, always one size picked.
const PageSizeSelect = styled.select<{
  lineColor: string;
  backgroundColor: string;
  focusColor: string;
}>`
  box-sizing: border-box;
  width: 72px;
  height: 28px;
  padding: 0 4px;
  border: 1px solid ${({ lineColor }) => lineColor};
  border-radius: 4px;
  background-color: ${({ backgroundColor }) => backgroundColor};
  color: inherit;
  font: inherit;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid ${({ focusColor }) => focusColor};
    outline-offset: 1px;
  }
`;

// The page buttons: 28 high, at least 32 wide; the current page framed in the field line.
const PageButton = styled.button<{
  isCurrent?: boolean;
  textColor: string;
  disabledTextColor: string;
  currentBackgroundColor: string;
  lineColor: string;
  hoverColor: string;
  focusColor: string;
}>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  box-sizing: border-box;
  min-width: 32px;
  height: 28px;
  padding: 4px 8px;
  border: 0;
  border-radius: 4px;
  background: ${({ isCurrent, currentBackgroundColor }) =>
    isCurrent ? currentBackgroundColor : 'transparent'};
  box-shadow: ${({ isCurrent, lineColor }) =>
    isCurrent ? `inset 0 0 0 1px ${lineColor}` : 'none'};
  color: ${({ textColor }) => textColor};
  font: inherit;
  cursor: pointer;

  & > svg {
    flex: 0 0 auto;
    width: 16px;
    height: 16px;
  }

  &:disabled {
    color: ${({ disabledTextColor }) => disabledTextColor};
    cursor: default;
  }

  &:hover:not(:disabled) {
    background: ${({ hoverColor }) => hoverColor};
  }

  &:focus-visible {
    outline: 2px solid ${({ focusColor }) => focusColor};
    outline-offset: -2px;
  }
`;

const Gap = styled.span<{ textColor: string }>`
  min-width: 24px;
  text-align: center;
  color: ${({ textColor }) => textColor};
`;
