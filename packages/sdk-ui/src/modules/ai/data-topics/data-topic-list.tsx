import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';

import DataTopicItem from './data-topic-item.js';

/** A data topic the user can chat about. */
export interface DataTopic {
  /** Title of the topic; also the default label and the list key. */
  title: string;
  /** User-visible label; defaults to `title`. */
  label?: string;
  /** Called when the topic is selected. */
  onClick?: () => void;
}

/** Props for {@link DataTopicList}. */
export interface Props {
  /** Data topics to list. */
  dataTopics: DataTopic[];
}

const FlexContainer = styled.div`
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  overflow: auto;
`;

const Title = styled.div<Themable>`
  font-size: 24px;
  line-height: 32px;
  font-weight: 600;
  text-align: center;
  padding-bottom: 4px;

  color: ${({ theme }) => theme.aiChat.primaryTextColor};
`;

const Subtitle = styled.div<Themable>`
  font-size: 15px;
  line-height: 22px;

  color: ${({ theme }) => theme.aiChat.primaryTextColor};
`;

/**
 * Data topic selection screen: a title, the chatbot description and a card for each data topic.
 *
 * @param props - The data topics to list.
 * @returns The data topic list element.
 */
export default function DataTopicList(props: Props) {
  const { dataTopics } = props;

  const { themeSettings } = useThemeContext();

  const { t } = useTranslation();

  return (
    <FlexContainer>
      <Title theme={themeSettings}>{t('ai.dataTopics')}</Title>
      <Subtitle theme={themeSettings}>
        {t('ai.chatbotDescription')}
        <br />
        <br />
        {t('ai.topicSelectPrompt')}
      </Subtitle>
      {dataTopics.map((dataTopic) => {
        return <DataTopicItem {...dataTopic} key={dataTopic.title} />;
      })}
    </FlexContainer>
  );
}
