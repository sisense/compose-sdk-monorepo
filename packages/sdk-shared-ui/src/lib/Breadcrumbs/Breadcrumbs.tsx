import type { ForwardedRef } from 'react';
import React from 'react';

import type { BreadcrumbsProps as MuiBreadcrumbsProps } from '@mui/material/Breadcrumbs';
import MuiBreadcrumbs from '@mui/material/Breadcrumbs';
import { ThemeProvider } from '@mui/material/styles';
import { deepmerge } from '@mui/utils';

import { EmotionCacheProvider } from '../common/emotion-cache-provider';
import { Icon } from '../Icon';
import { Typography } from '../Typography';
import type { BreadcrumbsTheme } from './themes';
import { breadcrumbsTheme } from './themes';

export type BreadcrumbItem = {
  label: string;
  isActive?: boolean;
  onClick?: (event: React.MouseEvent<HTMLSpanElement>) => void;
};

export type BreadcrumbsProps = {
  breadcrumbItems: BreadcrumbItem[];
  theme?: BreadcrumbsTheme;
} & MuiBreadcrumbsProps &
  React.HTMLAttributes<HTMLDivElement>;

const BreadcrumbSeparator = React.memo(() => <Icon name="general-double-arrow-front" />);

const Breadcrumbs = React.forwardRef(
  (
    { theme, breadcrumbItems, separator = <BreadcrumbSeparator />, ...rest }: BreadcrumbsProps,
    ref: ForwardedRef<HTMLDivElement>,
  ) => {
    const appliedBreadcrumbsTheme = theme
      ? deepmerge(breadcrumbsTheme, { components: { MuiBreadcrumbs: theme } })
      : breadcrumbsTheme;

    return (
      <EmotionCacheProvider>
        <ThemeProvider theme={appliedBreadcrumbsTheme}>
          <MuiBreadcrumbs aria-label="breadcrumb" ref={ref} {...rest} separator={separator}>
            {breadcrumbItems.map(({ label, isActive, onClick }, index) => (
              <Typography
                key={`${label}-${index}`}
                variant={isActive ? 'laccent' : 'bodyUI'}
                onClick={onClick}
                sx={onClick ? { cursor: 'pointer' } : {}}
              >
                {label}
              </Typography>
            ))}
          </MuiBreadcrumbs>
        </ThemeProvider>
      </EmotionCacheProvider>
    );
  },
);

export default Breadcrumbs;
export { Breadcrumbs };
