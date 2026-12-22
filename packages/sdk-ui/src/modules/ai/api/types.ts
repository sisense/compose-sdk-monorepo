import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import type {
  GetNlgInsightsResponse as GetNlgInsightsResponseInfra,
  SendAiFeedbackRequest,
} from '@/infra/api/narrative/narrative-api-types.js';
import type { ExpandedQueryModel } from '@/modules/analytics-composer';

/** The data model a chat is about. */
export interface ChatContext {
  /** Identity name of the data model, used for chats and queries. */
  title: string;
  live: boolean;
  /** User-visible label of the data model. Absent on Sisense versions without renaming. */
  displayName?: string | null;
}

/** Extra context of a chat, such as the dashboard it was opened from. */
export interface ChatContextDetails {
  dashboardId?: string;
}
/** An assistant message with a text answer. */
export interface TextMessage {
  role: 'assistant';
  content: string; // stringified json { answer: string }
  type: 'text';
}
/** An assistant message with an NLQ result. */
export interface NlqMessage {
  role: 'assistant';
  content: string; // stringified json
  type: 'nlq';
}
interface RegularMessage {
  role: 'user' | 'assistant';
  content: string;
}
/** A message in a chat history. */
export type ChatMessage = RegularMessage | NlqMessage | TextMessage;

/** A chat session and its history. */
export interface Chat {
  chatId: string;
  contextId: string;
  contextTitle: string;
  contextDetails?: ChatContextDetails;
  expireAt: string;
  tenantId: string;
  userId: string;
  chatHistory: ChatMessage[];
}
/** A chat session without its history. */
export type ChatWithoutHistory = Omit<Chat, 'chatHistory'>;

/** The body of a request that sends a message to a chat. */
export interface ChatRequest {
  text?: string;
  timezone?: string;
  options?: {
    enableFollowup?: boolean;
  };
}

interface TextResponse {
  chatHistory: ChatMessage[];
  data: {
    answer: string;
  };
  chatId: string;
  responseType: 'text';
}

interface ErrorResponse {
  data: {
    message: string;
    code: string;
    answer: string;
  };
  responseType: 'error';
}

/**
 * Response data for NLQ request.
 *
 * @public
 */
export interface NlqResponseData extends ExpandedQueryModel {
  /** Detailed description of the response. */
  detailedDescription: string;
  /** An array of suggested followup questions. */
  followupQuestions?: string[];
  /** NLQ prompt used in the request. */
  nlqPrompt: string;
  /** Suggested widget props. */
  widgetProps?: WidgetProps | undefined;
  /** The response message for the chat. */
  userMsg: string;
  /** @internal */
  clarification?: string;
  /**
   * Unique timestamp identifier for the response, used for memoization.
   *
   * @internal
   */
  timestamp?: string;
}
/** A chat response that carries an NLQ result. */
export interface NlqResponse {
  data: NlqResponseData;
  timestamp: string;
  responseType: 'nlq';
}
/** A chat response: an NLQ result, a text answer or an error. */
export type ChatResponse = NlqResponse | TextResponse | ErrorResponse;

/** Options of a query recommendations request. */
export interface QueryRecommendationConfig {
  numOfRecommendations: number;
  userPrompt?: string;
}

/** @public */
export type NlqResult = Omit<NlqResponseData, 'followupQuestions'>;

/**
 * AI-generated recommended query you can run on your data model.
 *
 * @public
 */
export interface QueryRecommendation extends Omit<NlqResponseData, 'followupQuestions'> {}
/** @public */
export type QueryRecommendationResponse = QueryRecommendation[];

export type { GetNlgInsightsRequest } from '@/infra/api/narrative/narrative-api-types.js';

/** @internal */
export type GetNlgInsightsResponse = GetNlgInsightsResponseInfra;

/** @internal */
export const NLQ_RESULT_CHART_TYPES = [
  'indicator',
  'column',
  'line',
  'table',
  'pie',
  'bar',
] as const;
/**
 * NLQ result chart types.
 *
 * @expandType
 * @public
 */
export type NlqResultChartType = (typeof NLQ_RESULT_CHART_TYPES)[number];
/** The body of a request that gets an NLQ result. */
export interface GetNlqResultRequest {
  text: string;
  timezone?: string;
  chartTypes: NlqResultChartType[];
}

/** The body of a request that sends feedback on an AI response. */
export type SendFeedbackRequest = SendAiFeedbackRequest;

/**
 * The chat mode to use for a chat session.
 *
 * - `analyze`: business users uncover data insights.
 * - `develop`: developers build queries and charts for embedded analytics.
 */
export type ChatMode = 'analyze' | 'develop';
