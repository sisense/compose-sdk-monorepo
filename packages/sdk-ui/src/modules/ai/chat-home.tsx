import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';
import { getDarkFactor, toColor } from '@/shared/utils/color';

import LoadingSpinner from '../../shared/components/loading-spinner';
import { useChatConfig } from './chat-config';
import Toolbar from './common/toolbar';
import { DataTopicList } from './data-topics';
import SisenseLogo from './icons/sisense-logo';

const LogoContainer = styled.div`
  margin-left: 14px;
  margin-top: 3px;
`;

const DataTopicsContainer = styled.div<Themable>`
  display: flex;
  flex-direction: column;
  justify-content: top;
  overflow: hidden;
  height: 100%;

  background-color: ${({ theme }) => theme.aiChat.dataTopics.backgroundColor};
`;

/** Props of {@link ChatHome}. */
type ChatHomeProps = {
  dataTopicsList: string[];
  onDataTopicClick: (title: string) => void;
  /** Resolves the user-visible label of a data topic by its title; defaults to the title. */
  getDataTopicLabel?: (title: string) => string;
};

/**
 * Chat home screen that lists the data topics to chat about.
 *
 * @param props - The data topics, their labels and the click handler.
 * @returns The home screen.
 */
export default function ChatHome(props: ChatHomeProps) {
  const { dataTopicsList, onDataTopicClick, getDataTopicLabel } = props;
  const { enableHeader } = useChatConfig();
  const { themeSettings } = useThemeContext();
  const { t } = useTranslation();

  const dataTopics = useMemo(() => {
    return dataTopicsList?.map((title) => ({
      title,
      label: getDataTopicLabel?.(title),
      onClick: () => onDataTopicClick(title),
    }));
  }, [dataTopicsList, onDataTopicClick, getDataTopicLabel]);

  const isDarkBackground =
    getDarkFactor(toColor(themeSettings.aiChat.header.backgroundColor)) > 0.5;
  return (
    <>
      {enableHeader ? (
        <Toolbar
          title={t('ai.analyticsChatbot')}
          leftNav={
            <LogoContainer>
              <SisenseLogo isDarkBackground={isDarkBackground} />
            </LogoContainer>
          }
          style={themeSettings.aiChat.header}
        />
      ) : null}
      <DataTopicsContainer theme={themeSettings}>
        {!dataTopics && <LoadingSpinner />}
        {dataTopics && <DataTopicList dataTopics={dataTopics} />}
      </DataTopicsContainer>
    </>
  );
}
