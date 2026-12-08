import { Inject, Injectable, InjectionToken, Optional } from '@angular/core';
import { SisenseContextService, TrackableService, type WidgetProps } from '@sisense/sdk-ui-angular';
import type { QueryService, SdkUiModule, SisenseContextConfig } from '@sisense/sdk-ui-angular';
import type {
  AiContextProviderProps,
  GetNlgInsightsResponse,
  GetNlqResultParams,
  GetQueryRecommendationsParams,
  QueryRecommendation as QueryRecommendationPreact,
  UseGetNlgInsightsParams,
} from '@sisense/sdk-ui-preact/ai';
import {
  ChatRestApi,
  DEFAULT_RECOMMENDATIONS_COUNT,
  type GetNarrativeOptions,
  prepareGetNlgInsightsPayload,
  prepareGetNlqResultPayload,
  widgetComposer,
} from '@sisense/sdk-ui-preact/ai';

import type { SdkAiModule } from '../sdk-ai.module';

/** @public */
export interface AiContextConfig extends Omit<AiContextProviderProps, 'children'> {}
/** @public */
export interface GetNlgInsightsParams extends Omit<UseGetNlgInsightsParams, 'enabled'> {}

/**
 * {@inheritDoc @sisense/sdk-ui!QueryRecommendation}
 *
 * @public
 */
export interface QueryRecommendation extends Omit<QueryRecommendationPreact, 'widgetProps'> {
  /**
   * {@inheritDoc @sisense/sdk-ui!QueryRecommendation.widgetProps}
   */
  widgetProps?: WidgetProps;
}

/**
 * Token used to inject {@link AiContextConfig} into your application.
 *
 * @example
 * Example of importing {@link SdkAiModule} and injecting {@link AiContextConfig} into your application,
 * along with importing dependency {@link SdkUiModule} and injecting {@link SisenseContextConfig} to connect to a Sisense instance:
 *
 * ```ts
 * import { SdkUiModule, SisenseContextConfig } from '@sisense/sdk-ui-angular';
 * import { SdkAiModule, AI_CONTEXT_CONFIG_TOKEN, AiContextConfig } from '@sisense/sdk-ui-angular/ai';
 *
 * const AI_CONTEXT_CONFIG: AiContextConfig = {
 *   volatile: true,
 * };
 * const SISENSE_CONTEXT_CONFIG: SisenseContextConfig = {
 *   url: "<instance url>", // replace with the URL of your Sisense instance
 *   token: "<api token>", // replace with the API token of your user account
 *   defaultDataSource: DM.DataSource,
 * };
 *
 * @NgModule({
 *   imports: [
 *     BrowserModule,
 *     SdkUiModule,
 *     SdkAiModule,
 *   ],
 *   declarations: [AppComponent],
 *   providers: [
 *     { provide: AI_CONTEXT_CONFIG_TOKEN, useValue: AI_CONTEXT_CONFIG },
 *     { provide: SISENSE_CONTEXT_CONFIG_TOKEN, useValue: SISENSE_CONTEXT_CONFIG },
 *   ],
 *   bootstrap: [AppComponent],
 * })
 * ```
 * @group Generative AI
 * @public
 */
export const AI_CONTEXT_CONFIG_TOKEN = new InjectionToken<AiContextConfig>('AI Context Config');

/**
 * Service for working with Sisense Fusion Generative AI.
 *
 * @group Generative AI
 * @public
 */
@Injectable({
  providedIn: 'root',
})
@TrackableService<AiService>(['getNlgInsights', 'getQueryRecommendations'])
export class AiService {
  constructor(
    private sisenseContextService: SisenseContextService,
    @Optional() @Inject(AI_CONTEXT_CONFIG_TOKEN) private aiContextConfig?: AiContextConfig,
  ) {}

  /**
   * Creates a client for the Sisense AI chat REST API, bound to the current Sisense app.
   *
   * @returns A promise of the API client, resolved once the Sisense app is ready.
   * @internal
   */
  getApi(): Promise<ChatRestApi> {
    return this.sisenseContextService
      .getApp()
      .then((app) => new ChatRestApi(app.httpClient, this.aiContextConfig?.volatile));
  }

  /**
   * Fetches an analysis of the provided query using natural language generation (NLG).
   * Specifying NLG parameters is similar to providing parameters to the {@link QueryService.executeQuery} service method, using dimensions, measures, and filters.
   *
   * @param params - Parameters for getting NLG insights.
   * @returns NLG insights text summary.
   */
  async getNlgInsights(params: GetNlgInsightsParams): Promise<string | undefined> {
    const app = await this.sisenseContextService.getApp();
    const api = new ChatRestApi(app.httpClient, this.aiContextConfig?.volatile);
    const payload = prepareGetNlgInsightsPayload(params);
    const narrative = app.settings?.narrative;
    const narrativeOptions: GetNarrativeOptions = {
      canGenerateNarrativeViaAI: narrative?.canGenerateNarrativeViaAI,
    };
    return api.ai
      .getNlgInsights(payload, narrativeOptions)
      .then((response?: GetNlgInsightsResponse) => response?.data?.answer);
  }

  /**
   * Fetches recommended questions for a data model or perspective.
   *
   * @param params - Parameters for recommendations.
   * @returns An array of objects, each containing recommended question text and its corresponding `widgetProps`.
   * @beta
   */
  async getQueryRecommendations(
    params: GetQueryRecommendationsParams,
  ): Promise<QueryRecommendation[]> {
    const api = await this.getApi();
    const { contextTitle, count, enableAxisTitlesInWidgetProps, customPrompt } = params;
    const recCount = count ?? DEFAULT_RECOMMENDATIONS_COUNT;

    const rawRecommendations =
      (await api.ai.getQueryRecommendations(contextTitle, {
        numOfRecommendations: recCount,
        ...(customPrompt ? { userPrompt: customPrompt } : undefined),
      })) || [];

    return rawRecommendations.map(
      (recommendation: QueryRecommendationPreact) =>
        ({
          ...recommendation,
          widgetProps: recommendation.jaql
            ? widgetComposer.toWidgetProps(recommendation, {
                useCustomizedStyleOptions: enableAxisTitlesInWidgetProps,
              })
            : undefined,
        } as QueryRecommendation),
    );
  }

  /**
   * Executes a natural language query (NLQ) against a data model or perspective.
   *
   * @param params - NLQ query parameters.
   * @returns The result as WidgetProps.
   * @beta
   */
  async getNlqResult(params: GetNlqResultParams): Promise<WidgetProps | undefined> {
    const { contextTitle, request } = prepareGetNlqResultPayload(params);
    const api = await this.getApi();

    const data = await api?.ai.getNlqResult(contextTitle, request);

    return data
      ? (widgetComposer.toWidgetProps(data, {
          useCustomizedStyleOptions: params.enableAxisTitlesInWidgetProps || false,
        }) as WidgetProps)
      : undefined;
  }
}
