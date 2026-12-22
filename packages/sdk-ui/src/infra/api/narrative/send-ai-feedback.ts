import type { HttpClient } from '@sisense/sdk-rest-client';

import type { SendAiFeedbackRequest } from './narrative-api-types.js';

const FEEDBACK_ENDPOINT = 'api/v2/ai/feedback';

/**
 * Posts AI / chart insight feedback (thumbs).
 *
 * @param httpClient - HttpClient instance.
 * @param request - Feedback payload.
 * @returns Promise that resolves with the response body of the feedback endpoint.
 */
export function sendAiFeedback(
  httpClient: HttpClient,
  request: SendAiFeedbackRequest,
): Promise<unknown> {
  return httpClient.post(FEEDBACK_ENDPOINT, request);
}
