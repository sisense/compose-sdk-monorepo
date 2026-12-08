import { createTheme } from '@mui/material/styles';
import type { Components } from '@mui/material/styles/components';

export const breadcrumbsTheme = createTheme({
  components: {
    MuiBreadcrumbs: {
      styleOverrides: {
        separator: {
          height: '24px',
        },
      },
    },
  },
});
/**
 * Component-level MUI overrides for `MuiBreadcrumbs`, which `Breadcrumbs` deep-merges over
 * `breadcrumbsTheme`.
 */
export type BreadcrumbsTheme = Components['MuiBreadcrumbs'];
