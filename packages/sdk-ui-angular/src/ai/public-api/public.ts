/**
 * Public API exports of `@sisense/sdk-ui-angular/ai`.
 *
 * Public APIs are stable and safe to use in production.
 */

export {
  ChatbotComponent,
  type ChatbotProps,
  GetNlgInsightsComponent,
  type GetNlgInsightsProps,
} from '../lib/components';

export { SdkAiModule } from '../lib/sdk-ai.module';

export {
  type ChatConfig,
  type GetNlqResultParams,
  type GetQueryRecommendationsParams,
} from '../lib/sdk-ui-core-exports';

export {
  AI_CONTEXT_CONFIG_TOKEN,
  type AiContextConfig,
  AiService,
  type GetNlgInsightsParams,
  type QueryRecommendation,
} from '../lib/services';
