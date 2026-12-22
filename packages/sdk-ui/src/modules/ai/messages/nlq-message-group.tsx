import { useCallback, useState } from 'react';

import styled from '@emotion/styled';
import lowerFirst from 'lodash-es/lowerFirst';

import { useThemeContext } from '@/infra/contexts/theme-provider';

import type { GetNlgInsightsRequest, NlqResponseData } from '../api/types.js';
import InsightsButton from '../buttons/insights-button.js';
import { useChatConfig } from '../chat-config.js';
import ChartMessage from './chart-message.js';
import FeedbackWrapper from './feedback-wrapper.js';
import InsightsMessage from './insights-message.js';
import { MessageContainer } from './text-message.js';

const FlexRow = styled.div`
  display: flex;
  align-items: center;
  column-gap: 10px;
`;

const startsWithVowel = (s: string | null | undefined): boolean => !!s && 'aeiou'.includes(s[0]);

interface NlqMessageGroupProps {
  data: NlqResponseData;
  alwaysShowFeedback?: boolean;
}

/**
 * Renders a NLQ response as a series of chat messages/buttons.
 *
 * @param props - The NLQ response, and whether its feedback buttons always show rather than only
 *   on hover.
 * @returns The NLQ message group element.
 */
export default function NlqMessageGroup(props: NlqMessageGroupProps) {
  const { data, alwaysShowFeedback } = props;
  const { chatMode = 'analyze', enableInsights } = useChatConfig();
  const { themeSettings } = useThemeContext();

  const { queryTitle, chartRecommendations, jaql, userMsg, clarification = '' } = data;
  console.debug(`JAQL for ${queryTitle}`, jaql);
  console.debug(`chart recommendations for ${queryTitle}`, chartRecommendations);

  const chartType = 'chartType' in chartRecommendations ? chartRecommendations.chartType : 'table';
  let chartTypeSegment: string;
  if (startsWithVowel(chartType)) {
    chartTypeSegment = `an ${chartType}`;
  } else {
    chartTypeSegment = `a ${chartType}`;
  }
  if (chartType !== 'table') {
    chartTypeSegment += ' chart';
  }

  const dataSourceTitle = jaql.datasource.title;

  const [showInsights, setShowInsights] = useState(false);

  const onInsightsButtonClick = useCallback(() => {
    setShowInsights((prev) => !prev);
  }, []);

  const nlgRequest: GetNlgInsightsRequest = {
    jaql: {
      datasource: jaql.datasource,
      metadata: jaql.metadata,
    },
  };

  const isAnalyzeMode = chatMode === 'analyze';

  const answer = `${userMsg}${userMsg && clarification ? '\n' : ''}${clarification}`;

  return (
    <>
      <FeedbackWrapper
        sourceId={dataSourceTitle}
        data={data}
        type="chats/nlq"
        buttonVisibility={alwaysShowFeedback ? 'always' : 'onHover'}
        renderContent={(buttonRow) => (
          <>
            <FlexRow>
              <MessageContainer align="left" theme={themeSettings}>
                {answer || `Here's ${chartTypeSegment} showing ${lowerFirst(queryTitle)}.`}
              </MessageContainer>
              {buttonRow}
            </FlexRow>
            {isAnalyzeMode && <ChartMessage content={data} />}
          </>
        )}
      />
      {enableInsights && (
        <FeedbackWrapper
          sourceId={dataSourceTitle}
          data={nlgRequest}
          type="nlg/queryResult"
          buttonVisibility={showInsights ? 'onHover' : 'never'}
          renderContent={(buttonRow) => (
            <>
              <FlexRow>
                <InsightsButton onClick={onInsightsButtonClick} />
                {buttonRow}
              </FlexRow>
              {showInsights && <InsightsMessage nlgRequest={nlgRequest} />}
            </>
          )}
        />
      )}
    </>
  );
}
