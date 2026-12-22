import type { JaqlQueryPayload } from '@sisense/sdk-query-client';

/** @public */
export interface GetNlgInsightsRequest {
  /**
   * @privateRemarks
   * JAQL sent with narrative requests. Chart narratives omit pivot-only fields; pivot narratives
   * include full `JaqlQueryPayload` fields (`format`, `grandTotals`, `queryGuid`, etc.).
   * The SDK sets the payload `by` field to `ComposeSDK` when calling the narrative API.
   *
   */
  jaql: Partial<JaqlQueryPayload> & Pick<JaqlQueryPayload, 'datasource' | 'metadata'>;
  verbosity?: 'Low' | 'High';
  /**
   * Free-text guidance for the narrative summary — context the model can't infer from the data
   * alone, e.g. `"amounts are in USD"` or `"ignore the March spike, known data issue"`.
   */
  aiContext?: string;
}

/** Request payload of the narrative (NLG insights) endpoints. */
export type NarrativeRequest = GetNlgInsightsRequest;

/** Response of the narrative (NLG insights) endpoints; `data.answer` holds the narrative text. */
export interface NarrativeResponse {
  data?: {
    answer: string;
  };
  responseType: 'Text';
}

/**
 * Payload for `api/v2/ai/feedback`.
 */
export interface SendAiFeedbackRequest {
  type: string;
  data: object;
  sourceId: string;
  rating: -1 | 1;
}

/** Response of the NLG insights request; same shape as {@link NarrativeResponse}. */
export type GetNlgInsightsResponse = NarrativeResponse;
