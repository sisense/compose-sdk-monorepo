import { type UseQueryResult as TanstackUseQueryResult, useQuery } from '@tanstack/react-query';

import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { withTracking } from '@/infra/decorators/hook-decorators';
import { TranslatableError } from '@/infra/translation/translatable-error';

/**
 * Additional request configuration options for the `useFetch` hook.
 *
 * @public
 */
export type RequestConfig = {
  /**
   * Indicates that the request body is not a JSON object.
   */
  nonJSONBody?: boolean;
  /**
   * Indicates that the response should be treated as a Blob.
   */
  returnBlob?: boolean;
};

/**
 * The result of the `useFetch` hook.
 * Return value of the `useQuery` hook from `@tanstack/react-query`.
 *
 * @see https://tanstack.com/query/v4/docs/framework/react/reference/useQuery
 * @template TData - The type of the data returned by the fetch request.
 * @template TError - The type of the error returned by the fetch request.
 * @public
 */
export type UseQueryResult<TData, TError> = TanstackUseQueryResult<TData, TError>;

/**
 * React hook that allows to make authorized fetch request to any Sisense API.
 *
 * @example
 * ```tsx
 * const { data, isLoading, error } = useFetch<unknown, Error>('api/v1/elasticubes/getElasticubes', {
 *   method: 'POST',
 * });
 * ```
 * @returns Query state that contains the status of the query execution, the result data, or the error if any occurred.
 * @group Fusion Assets
 * @public
 */
export const useFetch = withTracking('useFetch')(
  <TData = unknown, TError = unknown>(
    /**
     * The endpoint path to fetch data from. This should be a relative path like '/api/v1/endpoint'.
     */
    path: string,
    /**
     * The request init object.
     */
    init?: RequestInit,
    /**
     * The additional request options.
     */
    options?: {
      requestConfig?: RequestConfig;
      enabled?: boolean;
    },
  ): UseQueryResult<TData, TError> => {
    const { app } = useSisenseContext();
    const httpClient = app?.httpClient;

    const enabled = options?.enabled ?? true;

    return useQuery<TData, TError>({
      queryKey: ['fetch', path, init, options?.requestConfig],
      queryFn: (): Promise<TData> => {
        if (!httpClient) {
          return Promise.reject(new TranslatableError('errors.httpClientNotFound'));
        }
        return httpClient.call<TData>(httpClient.url + path, init ?? {}, {
          ...options?.requestConfig,
          skipTrackingParam: true,
        }) as Promise<TData>;
      },
      enabled: enabled && !!httpClient, // Ensure the query is enabled only when httpClient is available
    });
  },
);
