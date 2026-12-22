import { useChatConfig } from '../chat-config.js';
import TextMessage from '../messages/text-message.js';
import SuggestionListSkeleton from './suggestion-list-skeleton.js';
import SuggestionList from './suggestion-list.js';

type Props = {
  questions: string[];
  isLoading: boolean;
  onSelection: (question: string) => void;
};

/**
 * Suggested questions preceded by the configured `suggestionsWelcomeText`. Shows a skeleton while
 * loading and renders nothing when there are no questions.
 *
 * @param props - The questions, the loading state and the handler called with the selected
 *   question.
 * @returns The suggestions element, or `null` when there are no questions.
 */
export default function SuggestionsWithIntro(props: Props) {
  const { questions, isLoading, onSelection } = props;
  const hasQuestions = questions.length > 0;

  const { suggestionsWelcomeText } = useChatConfig();

  if (isLoading) {
    return <SuggestionListSkeleton />;
  }

  if (hasQuestions) {
    return (
      <>
        {suggestionsWelcomeText && <TextMessage align="left">{suggestionsWelcomeText}</TextMessage>}
        <SuggestionList onSelection={onSelection} questions={questions} />
      </>
    );
  }

  return null;
}
