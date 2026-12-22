import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';

import type { Themable } from '@/infra/contexts/theme-provider/types';
import type { CompleteThemeSettingsInternal } from '@/types';

const AiDisclaimerContainer = styled.div<Themable>`
  text-align: center;
  font-size: 11px;
  line-height: 18px;
  white-space: pre-wrap;

  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;

  color: ${({ theme }) => theme.aiChat.secondaryTextColor};
`;

type AiDisclaimerProps = {
  /** Theme settings that color the disclaimer text. */
  theme: CompleteThemeSettingsInternal;
};

/**
 * Disclaimer under the chat input saying that the answers are AI-generated and asking the user to rate them.
 *
 * @param props - {@link AiDisclaimerProps}.
 * @returns The disclaimer text.
 */
export default function AiDisclaimer(props: AiDisclaimerProps) {
  const { theme } = props;
  const { t } = useTranslation();

  return (
    <AiDisclaimerContainer theme={theme}>
      <div>{t('ai.disclaimer.poweredByAi')}</div>
      <div> {t('ai.disclaimer.rateRequest')}</div>
    </AiDisclaimerContainer>
  );
}
