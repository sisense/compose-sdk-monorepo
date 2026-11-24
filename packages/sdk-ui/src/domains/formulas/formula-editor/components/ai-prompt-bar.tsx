import styled from '@emotion/styled';

import { useEditorTranslation } from '../hooks/use-editor-translation';
import { tokens as T } from '../tokens';
import { spin } from './common-styles';
import { SparkleIcon, SpinnerIcon, WarningIcon } from './icons';

/** The prompt input's accessible name, a key: a placeholder is not a label. */
const PROMPT_LABEL = 'formulaEditor.ai.prompt.label';

/** The prompt input's placeholder, a key. */
const PROMPT_PLACEHOLDER = 'formulaEditor.ai.prompt.placeholder';

/**
 * Props for {@link AiPromptBar}.
 */
export interface AiPromptBarProps {
  /** The prompt text. */
  value: string;
  /** Called with the edited prompt text. */
  onChange: (v: string) => void;
  /** Called when Generate is requested for a prompt that is not blank. */
  onGenerate: () => void;
  /** Whether a generation is in flight; the bar then shows progress and a Stop button. */
  busy: boolean;
  /** Message from the last failed generation, shown above the input with a Try again button. */
  error?: string | null;
  /** Whether an AI suggestion is awaiting accept or reject; the bar is then dimmed and read-only. */
  decide?: boolean;
  /** Called when Stop is pressed while a generation is in flight. */
  onStop: () => void;
  /** Called when Try again is pressed after a failed generation. */
  onRetry: () => void;
}

/**
 * The AI prompt bar. Controlled by the shell, which also offers the prompt as the default name of a
 * new shared formula. Renders idle / busy / error, and a dimmed read-only strip while an AI
 * suggestion is pending (the accept/reject lives in the formula card).
 *
 * @param props - Component props.
 * @returns The prompt bar in its current state.
 */
export function AiPromptBar(props: AiPromptBarProps) {
  const { value, onChange, onGenerate, busy, error, decide, onStop, onRetry } = props;
  const { t } = useEditorTranslation();
  // Enter generates from the input in every state, as the Generate button beside it does.
  const generateOnEnter = (event: React.KeyboardEvent<HTMLInputElement>) => {
    // Enter that confirms an IME candidate is the input method's.
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter' && value.trim()) {
      event.preventDefault();
      onGenerate();
    }
  };
  if (busy) {
    return (
      <BusyBar>
        <Spinner color={T.brand800} />
        <BusyText>
          {value
            ? t('formulaEditor.ai.prompt.generatingFrom', {
                prompt: value,
                interpolation: { escapeValue: false },
              })
            : t('formulaEditor.ai.prompt.generating')}
        </BusyText>
        <GrayButton type="button" onClick={onStop}>
          {t('formulaEditor.ai.prompt.stop')}
        </GrayButton>
      </BusyBar>
    );
  }

  if (error) {
    return (
      <ErrorBox>
        <ErrorRow>
          <ErrorIcon color={T.negative} />
          <ErrorText>{error}</ErrorText>
          <RetryButton type="button" onClick={onRetry}>
            {t('formulaEditor.common.tryAgain')}
          </RetryButton>
        </ErrorRow>
        <ErrorPromptRow>
          <PromptIcon color={T.brand800} />
          <PromptInput
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={generateOnEnter}
            aria-label={t(PROMPT_LABEL)}
            placeholder={t(PROMPT_PLACEHOLDER)}
          />
          <GenerateButton type="button" onClick={onGenerate} disabled={!value.trim()}>
            {t('formulaEditor.ai.prompt.generate')}
          </GenerateButton>
        </ErrorPromptRow>
      </ErrorBox>
    );
  }

  const idle = !decide;
  return (
    <PromptBar $idle={idle}>
      <PromptIcon color={T.brand800} />
      <PromptInput
        value={value}
        disabled={decide}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={generateOnEnter}
        aria-label={t(PROMPT_LABEL)}
        placeholder={t(PROMPT_PLACEHOLDER)}
      />
      <BarGenerateButton type="button" onClick={onGenerate} disabled={decide || !value.trim()}>
        <SparkleIcon size={18} color={T.textPrimary} />
        {t('formulaEditor.ai.prompt.generate')}
      </BarGenerateButton>
      {decide && <Veil />}
    </PromptBar>
  );
}

const Bar = styled.div`
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 6px 0 14px;
  background: ${T.bgPrimary};
  border-radius: ${T.radiusM};
`;
const BusyBar = styled(Bar)`
  background: ${T.brand25};
  border: 1px solid ${T.brand};
`;
const PromptBar = styled(Bar)<{ $idle: boolean }>`
  border: 1px solid ${({ $idle }) => ($idle ? T.brand : T.borderDefault)};
  position: relative;
`;
const Spinner = styled(SpinnerIcon)`
  flex: none;
  animation: ${spin} 1s linear infinite;
`;
const BusyText = styled.div`
  flex: 1;
  font-family: ${T.fontUi};
  font-size: 13px;
  color: ${T.textPrimary};
`;
const ErrorBox = styled.div`
  display: flex;
  flex-direction: column;
  background: ${T.bgPrimary};
  border: 1px solid ${T.negative};
  border-radius: ${T.radiusM};
  overflow: hidden;
`;
const ErrorRow = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 9px 12px;
  background: ${T.negativeBg};
`;
const ErrorIcon = styled(WarningIcon)`
  margin-top: 2px;
  flex: none;
`;
const ErrorText = styled.div`
  flex: 1;
  font-family: ${T.fontUi};
  font-size: 13px;
  line-height: 18px;
  color: ${T.textPrimary};
`;
const ErrorPromptRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  height: 42px;
  padding: 0 6px 0 14px;
`;
const PromptIcon = styled(SparkleIcon)`
  flex: none;
`;
const PromptInput = styled.input`
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  font-family: ${T.fontUi};
  font-size: 13px;
  color: ${T.textPrimary};
  background: transparent;
`;
const GenerateButton = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 16px;
  border: none;
  background: ${T.brand};
  border-radius: ${T.radiusS};
  font-family: ${T.fontUi};
  font-size: 13px;
  color: ${T.textPrimary};
  cursor: pointer;
`;
/** Inactive while there is nothing to generate from, or a suggestion awaits a decision. */
const BarGenerateButton = styled(GenerateButton)`
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;
const GrayButton = styled.button`
  height: 32px;
  padding: 0 16px;
  border: none;
  background: ${T.secondaryFill};
  border-radius: ${T.radiusS};
  font-family: ${T.fontUi};
  font-size: 13px;
  color: ${T.secondaryText};
  cursor: pointer;
  flex: none;
`;
const RetryButton = styled(GrayButton)`
  height: 26px;
`;
/** Read-only while a suggestion awaits a decision. */
const Veil = styled.div`
  position: absolute;
  inset: 0;
  border-radius: ${T.radiusM};
  background: ${T.veil};
  cursor: not-allowed;
`;
