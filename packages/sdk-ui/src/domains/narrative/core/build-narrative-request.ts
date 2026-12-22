import type {
  Attribute,
  DataSource,
  Filter,
  FilterRelations,
  JaqlDataSource,
  Measure,
} from '@sisense/sdk-data';
import { convertJaqlDataSource, getFilterListAndRelationsJaql } from '@sisense/sdk-data';
import { getJaqlQueryPayload } from '@sisense/sdk-query-client';

import type { NarrativeRequest } from '@/infra/api/narrative/narrative-api-types.js';
import { NARRATIVE_BY_CSDK } from '@/infra/api/narrative/narrative-constants.js';
import type { useGetNlgInsights } from '@/modules/ai/use-get-nlg-insights.js';

/**
 * Parameters for {@link useGetNlgInsights} hook.
 *
 * @public
 */
export interface UseGetNlgInsightsParams {
  /** The data source that the query targets - e.g. `Sample ECommerce`. */
  dataSource: DataSource;

  /** Dimensions of the query. */
  dimensions?: Attribute[];

  /** Measures of the query. */
  measures?: Measure[];

  /** Filters of the query. */
  filters?: Filter[] | FilterRelations;

  /**
   * Boolean flag to enable/disable API call by default.
   *
   * If not specified, the default value is `true`.
   */
  enabled?: boolean;

  /** The verbosity of the NLG summarization. */
  verbosity?: 'Low' | 'High';

  /**
   * Free-text guidance for the narrative summary — context the model can't infer from the data
   * alone, e.g. `"amounts are in USD"` or `"ignore the March spike, known data issue"`. Forwarded
   * to the narrative endpoint.
   */
  aiContext?: string;
}

/**
 * Parameters for building a narrative request (before JAQL payload expansion).
 *
 * @sisenseInternal
 */
export interface NarrativeQueryParams extends UseGetNlgInsightsParams {}

/**
 * Prepares the narrative request from query params or an existing request.
 *
 * @param params - The narrative query params, or an existing narrative request.
 * @returns The narrative request: an existing request is copied with its JAQL marked as sent by
 *   Compose SDK; query params are expanded into a JAQL payload, with the verbosity and the trimmed
 *   AI context added when set.
 */
export function prepareNarrativeRequest(
  params: NarrativeQueryParams | NarrativeRequest,
): NarrativeRequest {
  if ('jaql' in params) {
    return {
      ...params,
      jaql: { ...params.jaql, by: NARRATIVE_BY_CSDK },
    };
  }

  const dataSource: JaqlDataSource = convertJaqlDataSource(params.dataSource);

  const { filters = [], relations } = getFilterListAndRelationsJaql(params.filters);
  const { metadata, filterRelations } = getJaqlQueryPayload(
    {
      dataSource: params.dataSource,
      attributes: params.dimensions ?? [],
      measures: params.measures ?? [],
      filters,
      filterRelations: relations,
      highlights: [],
    },
    true,
  );

  const parameters: NarrativeRequest = {
    jaql: {
      datasource: dataSource,
      metadata,
      filterRelations,
      by: NARRATIVE_BY_CSDK,
    },
  };

  if (params.verbosity) {
    parameters.verbosity = params.verbosity;
  }

  if (params.aiContext?.trim()) {
    parameters.aiContext = params.aiContext.trim();
  }

  return parameters;
}

/**
 * @deprecated Use {@link prepareNarrativeRequest}. Same function; kept for legacy `modules/ai` and framework wrappers.
 * @internal
 */
export const prepareGetNlgInsightsPayload = prepareNarrativeRequest;
