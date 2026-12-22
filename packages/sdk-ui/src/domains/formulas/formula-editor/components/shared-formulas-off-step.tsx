import styled from '@emotion/styled';

import { useEditorTranslation } from '../hooks/use-editor-translation';
import { tokens as T } from '../tokens';
import { StepActionButton, StepBody, StepColumn, StepFooter, ViewRoot } from './step-styles';

/** Props of `SharedFormulasOffStep`. */
interface SharedFormulasOffStepProps {
  /** Closes the dialog. */
  onClose: () => void;
}

/**
 * A shared formula dialog's only level where the instance has shared formulas off: why there is
 * nothing to do there, and Close.
 *
 * @param props - The close handler.
 * @returns The step's body and footer.
 */
export function SharedFormulasOffStep(props: SharedFormulasOffStepProps) {
  const { onClose } = props;
  const { t } = useEditorTranslation();
  return (
    <ViewRoot data-testid="csdk-formula-editor-off-view">
      <StepBody>
        <MessageColumn>
          <Message>{t('formulaEditor.sharedFormulas.off.message')}</Message>
        </MessageColumn>
      </StepBody>
      <StepFooter>
        <CloseButton type="button" onClick={onClose} data-testid="csdk-formula-editor-close-button">
          {t('formulaEditor.common.close')}
        </CloseButton>
      </StepFooter>
    </ViewRoot>
  );
}

// The reason sits in the middle of the body.
const MessageColumn = styled(StepColumn)`
  justify-content: center;
`;
const Message = styled.p`
  margin: 0;
  text-align: center;
  font-family: ${T.fontDisplay};
  font-size: 13px;
  line-height: 19px;
  color: ${T.textSecondary};
`;
// Close alone keeps to the footer's end, as the steps' actions do.
const CloseButton = styled(StepActionButton)`
  margin-left: auto;
`;
