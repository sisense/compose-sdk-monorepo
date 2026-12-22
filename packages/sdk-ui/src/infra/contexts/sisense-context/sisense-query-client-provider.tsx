import type { PropsWithChildren } from 'react';
import { type FunctionComponent } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

/**
 * The query client shared by every Sisense context provider of the page.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      refetchOnMount: false,
    },
  },
});

/**
 * Provides the shared TanStack Query client to the component tree.
 *
 * @param props - The children.
 * @returns The children, inside the query client provider.
 */
export const SisenseQueryClientProvider: FunctionComponent<PropsWithChildren> = (props) => {
  const { children } = props;
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};
