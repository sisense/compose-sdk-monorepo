import styled from '@emotion/styled';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';
import type { GetNlgInsightsRequest } from '@/modules/ai';
import Collapsible from '@/modules/ai/common/collapsible';
import AiIcon from '@/modules/ai/icons/ai-icon';
import FeedbackWrapper from '@/modules/ai/messages/feedback-wrapper';

/** Props for {@link ChartInsights}. */
export interface ChartInsightsProps {
  /** Insights text to display. */
  summary: string;
  /** NLG request the insights were generated from; sent along with user feedback. */
  nlgRequest: GetNlgInsightsRequest;
}

const FlexDiv = styled.div<Themable>`
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10px;
  margin: 24px 0;
  max-width: 640px;
  color: ${({ theme }) => theme.chart.textColor};
  background-color: ${({ theme }) => theme.chart.backgroundColor};
`;

const IconDiv = styled.div<Themable>`
  align-self: flex-start;
`;

/**
 * Chart insights summary with an AI icon, shown in a collapsible block with feedback buttons that
 * are always visible.
 *
 * @param props - The insights text and the NLG request it came from.
 * @returns The chart insights element.
 */
export const ChartInsights = (props: ChartInsightsProps) => {
  const { summary, nlgRequest } = props;
  const { themeSettings } = useThemeContext();

  return (
    <FeedbackWrapper
      sourceId={nlgRequest.jaql.datasource.title}
      data={nlgRequest}
      type="chart/insights"
      buttonVisibility="always"
      renderContent={(buttonRow) => (
        <FlexDiv theme={themeSettings}>
          <IconDiv theme={themeSettings}>
            <AiIcon theme={themeSettings}></AiIcon>
          </IconDiv>
          <Collapsible text={summary} />
          {buttonRow}
        </FlexDiv>
      )}
    />
  );
};
