import { useTranslation } from 'react-i18next';

import type { useExecuteQuery } from '@/domains/query-execution/hooks/use-execute-query/use-execute-query';
import { asSisenseComponent } from '@/infra/decorators/component-decorators/as-sisense-component';

import Collapsible from './common/collapsible.js';
import type { GetNlgInsights } from './index.js';
import type { UseGetNlgInsightsParams } from './use-get-nlg-insights.js';
import { useGetNlgInsightsInternal } from './use-get-nlg-insights.js';

/**
 * Props for {@link GetNlgInsights} component.
 *
 * @public
 */
export interface GetNlgInsightsProps extends Omit<UseGetNlgInsightsParams, 'enabled'> {}

/**
 * React component that fetches and displays a collapsible analysis of the provided query using natural language generation (NLG).
 * Specifying a query is similar to providing parameters to a {@link useExecuteQuery} hook, using dimensions, measures, and filters.
 *
 * @example
 * ```tsx
 * <GetNlgInsights
 *   dataSource="Sample ECommerce"
 *   dimensions={[DM.Commerce.Date.Years]}
 *   measures={[measureFactory.sum(DM.Commerce.Revenue)]}
 * />
 * ```
 * @param props - {@link GetNlgInsightsProps}.
 * @returns Collapsible container wrapping a text summary.
 * @group Generative AI
 * @public
 */
export default asSisenseComponent({
  componentName: 'GetNlgInsights',
})(function GetNlgInsights(props: GetNlgInsightsProps) {
  const { data, isLoading, isError } = useGetNlgInsightsInternal(props);
  const { t } = useTranslation();

  if (isError) {
    return <>{t('ai.errors.unexpected')}</>;
  }

  const summary = data ?? t('ai.errors.insightsNotAvailable');

  return <Collapsible text={isLoading ? 'Loading...' : summary} />;
});
