import { useTranslation } from 'react-i18next';

import type { GetNlgInsightsRequest } from '../api/types.js';
import Collapsible from '../common/collapsible.js';
import LoadingDotsIcon from '../icons/loading-dots-icon.js';
import { useGetNlgInsightsInternal } from '../use-get-nlg-insights.js';
import TextMessage from './text-message.js';

type InsightsMessageProps = {
  nlgRequest: GetNlgInsightsRequest;
};

/**
 * Fetches NLG insights for a query and shows them in a collapsible text message, with a loading
 * indicator while they load and an error message if the request fails.
 *
 * @param props - The NLG insights request.
 * @returns The insights message element.
 */
export default function InsightsMessage(props: InsightsMessageProps) {
  const { nlgRequest } = props;
  const { data, isLoading, isError } = useGetNlgInsightsInternal(nlgRequest);
  const { t } = useTranslation();

  if (isLoading) {
    return <LoadingDotsIcon />;
  }

  if (isError) {
    return <TextMessage align="left">{t('ai.errors.unexpected')}</TextMessage>;
  }

  return (
    <TextMessage align="full">
      <Collapsible text={data ?? t('ai.errors.insightsNotAvailable')} />
    </TextMessage>
  );
}
