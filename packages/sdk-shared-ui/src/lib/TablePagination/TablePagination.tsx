import type { ForwardedRef } from 'react';
import React from 'react';
import { useMeasure } from 'react-use';

import ThemeProvider from '@mui/material/styles/ThemeProvider';
import MuiTablePagination, {
  type TablePaginationProps as MuiTablePaginationProps,
} from '@mui/material/TablePagination';
import type { UsePaginationProps } from '@mui/material/usePagination/usePagination';

import { EmotionCacheProvider } from '../common/emotion-cache-provider';
import { Icon, type IconProps } from '../Icon';
import { siColors } from '../themes';
import { Typography } from '../Typography';
import { PaginationActionsComponent } from './PaginationActionsComponent';
import { TablePaginationContext } from './TablePaginationContext';
import { type TablePaginationTheme, tablePaginationTheme } from './themes';
import {
  getCurrentBreakpoint,
  RESPONSIVE_TABLE_PAGINATION_CLASS,
  tablePaginationResponsiveWidth,
} from './themes/tablePaginationResponsiveDesign';

type MuiSelectDisplayProps = React.HTMLAttributes<HTMLDivElement> & {
  'data-testid'?: string;
};

const SELECT_DISPLAY_PROPS: MuiSelectDisplayProps = {
  'data-testid': 'TablePaginationSelect',
};

/**
 * Props of `TablePagination`: the 1-based `page`, the total `count` and `rowsPerPage`, handlers
 * that receive the new 1-based page and the new rows-per-page number, and the labels.
 * `labelRowsPerPageShort` replaces `labelRowsPerPage` in narrow containers. Other MUI
 * `TablePagination` props are accepted by the type but ignored, except `style.fontFamily`, which
 * is applied to the rows-per-page menu.
 */
export type TablePaginationProps = Omit<
  MuiTablePaginationProps,
  'onPageChange' | 'ActionsComponent' | 'labelRowsPerPage' | 'onRowsPerPageChange'
> & {
  displayedLabelRows: { conjunction: string; result: string };
  onRowsPerPageChange: (rowsPerPage: number) => void;
  onPageChange: (page: number) => void;
  theme?: TablePaginationTheme;
  labelRowsPerPage: string;
  labelRowsPerPageShort?: string;
  dataTestId?: string;
};

const PAGE_START_ZERO_BASE_INDEX = 1;

const TablePagination = React.forwardRef(
  (
    {
      count,
      page,
      rowsPerPage,
      onRowsPerPageChange,
      displayedLabelRows,
      onPageChange,
      labelRowsPerPage,
      labelRowsPerPageShort = 'Rows',
      rowsPerPageOptions = [10, 25, 50, 75],
      theme = tablePaginationTheme,
      dataTestId,
      style,
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      ...rest
    }: TablePaginationProps,
    ref: ForwardedRef<HTMLDivElement>,
  ) => {
    // React sensor hook that tracks dimensions of an HTML element using the Resize Observer API
    const [measureRef, { width }] = useMeasure<HTMLDivElement>();
    const breakpointIsLessThanLg = width < tablePaginationResponsiveWidth.lg;

    const handleLabelDisplayedRows = ({
      from,
      to,
      count,
    }: {
      from: number;
      to: number;
      count: number;
    }) => {
      const msg = breakpointIsLessThanLg
        ? `${from}-${to} / ${count}`
        : `${from}-${to} ${displayedLabelRows.conjunction} ${count} ${displayedLabelRows.result}`;

      return (
        <Typography variant={'bodyParagraph'} sx={{ color: siColors.StTextColors.secondary }}>
          {msg}
        </Typography>
      );
    };

    const handleOnPageChange = (event: React.MouseEvent<HTMLButtonElement> | null, page: number) =>
      onPageChange(page);

    const handleOnRowsPerPage = (
      event: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>,
    ) => onRowsPerPageChange(Number(event.target.value));

    const breakpoint = getCurrentBreakpoint(width);
    const paginationProps: UsePaginationProps = {
      siblingCount: breakpointIsLessThanLg ? 0 : 1,
    };

    return (
      <EmotionCacheProvider>
        <ThemeProvider theme={theme}>
          <TablePaginationContext.Provider value={paginationProps}>
            <div className={`${RESPONSIVE_TABLE_PAGINATION_CLASS} ${breakpoint}`} ref={measureRef}>
              <MuiTablePagination
                ref={ref}
                component={'div'}
                count={count}
                page={page - PAGE_START_ZERO_BASE_INDEX}
                ActionsComponent={PaginationActionsComponent}
                onPageChange={handleOnPageChange}
                onRowsPerPageChange={handleOnRowsPerPage}
                rowsPerPage={rowsPerPage}
                rowsPerPageOptions={rowsPerPageOptions}
                labelDisplayedRows={handleLabelDisplayedRows}
                slotProps={{
                  select: {
                    SelectDisplayProps: SELECT_DISPLAY_PROPS,
                    IconComponent: (props: IconProps) => (
                      <Icon {...props} name="general-arrow-big-down" />
                    ),
                    renderValue: (value: unknown) => (
                      <Typography variant={'bodyParagraph'}>{String(value)}</Typography>
                    ),
                    MenuProps: {
                      sx: {
                        '.MuiPaper-root': {
                          fontFamily: style?.fontFamily,
                        },
                      },
                    },
                  },
                }}
                labelRowsPerPage={
                  <Typography variant={'bodyParagraph'}>
                    {breakpointIsLessThanLg ? labelRowsPerPageShort : labelRowsPerPage}
                  </Typography>
                }
                data-testid={dataTestId}
              />
            </div>
          </TablePaginationContext.Provider>
        </ThemeProvider>
      </EmotionCacheProvider>
    );
  },
);

export default TablePagination;
export { TablePagination };
