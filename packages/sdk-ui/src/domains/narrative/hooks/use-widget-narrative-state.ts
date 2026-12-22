import { useCallback, useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import type { NarrativeRequest } from '@/infra/api/narrative/narrative-api-types.js';
import { getNarrative } from '@/infra/api/narrative/narrative-endpoints.js';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import type { UseGetNlgInsightsState } from '@/modules/ai/use-get-nlg-insights.js';
import type { HookEnableParam } from '@/shared/hooks/types';

import type { WidgetNarrative } from '../components/widget-narrative.js';
import {
  type NarrativeQueryParams,
  prepareNarrativeRequest,
} from '../core/build-narrative-request.js';
import { buildWidgetNarrativeRequests } from '../core/widget-props-to-narrative-params.js';
import type { useGetWidgetNarrative } from './use-get-widget-narrative.js';

/**
 * Hook state aligned with legacy {@link UseGetNlgInsightsState}; used by {@link useGetWidgetNarrative}.
 */
export type WidgetNarrativeQueryState = {
  isLoading: boolean;
  isError: boolean;
  isSuccess: boolean;
  data: string | undefined;
  error: unknown;
  refetch: () => void;
};

const INACTIVE_NARRATIVE_PARAMS: NarrativeQueryParams = {
  dataSource: '__WidgetNarrativeInactive__',
  dimensions: [],
  measures: [],
  filters: [],
};

/**
 * Parameters of {@link useWidgetNarrativeState}.
 */
export type UseWidgetNarrativeStateParams = {
  widgetProps: WidgetProps;
} & HookEnableParam;

/**
 * Result of {@link useWidgetNarrativeState}.
 */
export type UseWidgetNarrativeStateResult = WidgetNarrativeQueryState & {
  supported: boolean;
  /**
   * Effective value after applying {@link HookEnableParam} defaults (always `true` or `false`).
   * When `false`, narrative is opted out: `data` is cleared (no cached fallback), `narrativeRequest`
   * is undefined, and loading/error flags reflect a disabled query rather than "no insights.".
   */
  enabled: boolean;
  /** Present when `supported` and `enabled`; used by {@link WidgetNarrative} for feedback payload only. */
  narrativeRequest: NarrativeRequest | undefined;
};

/**
 * Resolves chart or pivot widget props to a narrative request and runs `getNarrative` via TanStack Query.
 * Depends on {@link useSisenseContext} (`httpClient`, narrative settings) and a `QueryClientProvider`.
 * Not exported from `@sisenseInternal` public API.
 *
 * @param params - The widget props to build the narrative request from, and whether the narrative
 *   is enabled (defaults to `true`).
 * @returns The narrative query state, whether the widget is supported, the effective `enabled`
 *   value and the narrative request used for feedback.
 */
export function useWidgetNarrativeState(
  params: UseWidgetNarrativeStateParams,
): UseWidgetNarrativeStateResult {
  const { widgetProps, enabled = true } = params;
  const { app } = useSisenseContext();
  const httpClient = app?.httpClient;
  const narrativeOptions = useMemo(
    () => ({
      canGenerateNarrativeViaAI: app?.settings?.narrative?.canGenerateNarrativeViaAI,
    }),
    [app?.settings?.narrative?.canGenerateNarrativeViaAI],
  );

  const { supported, narrativeRequest, narrativeFallbackRequest } = useMemo(
    () => buildWidgetNarrativeRequests(widgetProps, app?.defaultDataSource),
    [widgetProps, app?.defaultDataSource],
  );

  const payload = useMemo(() => {
    if (supported && narrativeRequest) {
      return narrativeRequest;
    }
    return prepareNarrativeRequest(INACTIVE_NARRATIVE_PARAMS);
  }, [supported, narrativeRequest]);

  const queryEnabled = supported && enabled && !!httpClient;

  /** Stable connection identity for the query cache (`HttpClient` is not JSON-serializable). */
  const clientId = httpClient ? httpClient.url : null;
  const payloadKey = useMemo(() => JSON.stringify(payload), [payload]);

  const { data, error, isError, isLoading, isSuccess, refetch } = useQuery({
    queryKey: ['narrative', payloadKey, clientId, narrativeOptions.canGenerateNarrativeViaAI],
    queryFn: () => {
      if (!httpClient) {
        return Promise.reject(new Error('HttpClient is required for narrative requests'));
      }
      return getNarrative(httpClient, payload, {
        ...narrativeOptions,
        fallbackRequestOn400: narrativeFallbackRequest,
      });
    },
    select: (response) => response?.data?.answer,
    enabled: queryEnabled,
  });

  const refetchNarrative = useCallback(() => {
    void refetch();
  }, [refetch]);

  if (!enabled) {
    return {
      isLoading: false,
      isError: false,
      isSuccess: false,
      data: undefined,
      error: undefined,
      refetch: refetchNarrative,
      supported,
      enabled: false,
      narrativeRequest: undefined,
    };
  }

  return {
    isLoading,
    isError,
    isSuccess,
    data,
    error,
    refetch: refetchNarrative,
    supported,
    enabled: true,
    narrativeRequest: supported ? narrativeRequest : undefined,
  };
}
