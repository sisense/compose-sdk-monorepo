import type { CustomAiContextProviderProps } from '@sisense/sdk-ui-preact/ai';
import { CustomAiContextProvider } from '@sisense/sdk-ui-preact/ai';
import type { ContextConnector } from '@sisense/sdk-ui-preact/internal';
import { DataObserver } from '@sisense/sdk-ui-preact/internal';

import type { AiService } from '../services/ai.service';

/**
 * Creates AI context connector.
 *
 * @param aiService - The AI service.
 * @returns A connector whose props observer receives the AI chat API once it is resolved, or the
 *   error if resolving it fails.
 */
export const createAiContextConnector = (
  aiService: AiService,
): ContextConnector<CustomAiContextProviderProps> => {
  const propsObserver = new DataObserver<CustomAiContextProviderProps>();

  aiService
    .getApi()
    .then((api) =>
      propsObserver.setValue({
        context: {
          api,
        },
      }),
    )
    .catch((error) =>
      propsObserver.setValue({
        error,
      }),
    );

  return {
    propsObserver,
    providerComponent: CustomAiContextProvider,
  };
};
