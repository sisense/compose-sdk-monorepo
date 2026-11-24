import { createContext } from 'react';

import type { UsePaginationProps } from '@mui/material/usePagination/usePagination';

export const TablePaginationContext = createContext<UsePaginationProps>({});
