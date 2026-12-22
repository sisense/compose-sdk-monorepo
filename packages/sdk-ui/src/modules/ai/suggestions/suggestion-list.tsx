import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';

import SuggestedItem from './suggestion-item.js';

const ListContainer = styled.div<Themable>`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  row-gap: ${({ theme }) => theme.aiChat.suggestions.gap};
`;

type Props = {
  questions: string[];
  onSelection: (question: string) => void;
};

/**
 * List of suggested question buttons. When there are more than five questions, only the first four
 * show, followed by a "see more" button that reveals the rest.
 *
 * @param props - The questions and the handler called with the selected question.
 * @returns The suggestion list element.
 */
export default function SuggestionList(props: Props) {
  const { questions, onSelection } = props;
  const { t } = useTranslation();
  const [showLess, setShowLess] = useState(true);

  const questionsToShow = useMemo(() => {
    if (showLess && questions.length > 5) {
      return questions.slice(0, 4);
    }
    return questions;
  }, [questions, showLess]);

  const { themeSettings } = useThemeContext();

  return (
    <ListContainer aria-label="list of suggested questions" theme={themeSettings}>
      {questionsToShow.map((question) => (
        <SuggestedItem key={question} question={question} onClick={() => onSelection(question)} />
      ))}
      {questionsToShow.length < questions.length && (
        <SuggestedItem question={t('ai.buttons.seeMore')} onClick={() => setShowLess(false)} />
      )}
    </ListContainer>
  );
}
