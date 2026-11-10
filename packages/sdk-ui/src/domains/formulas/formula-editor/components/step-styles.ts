import styled from '@emotion/styled';

import { tokens as T } from '../tokens';
import { scrollArea } from './common-styles';

/**
 * A step's body: it fills the frame where the editor's body was, and scrolls.
 */
export const StepBody = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  justify-content: center;
  background: ${T.bgPrimary};
  ${scrollArea}
`;

/**
 * The step's content keeps one readable column, centered in either size.
 */
export const StepColumn = styled.div`
  flex: 1;
  min-width: 0;
  max-width: 560px;
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

/**
 * The same footer row as the editor's, so the frame keeps its shape when a step opens.
 */
export const StepFooter = styled.div`
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 52px;
  box-sizing: border-box;
  padding: 10px 16px;
  background: ${T.bgPrimary};
  border-top: 1px solid ${T.borderDefault};
`;

/**
 * The note at the start of a step's footer — who sees the result, or what it applies to.
 */
export const StepNote = styled.span`
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: ${T.fontDisplay};
  font-size: 12px;
  color: ${T.textSecondary};
`;

/**
 * Back, in a step's footer.
 */
export const StepBackButton = styled.button`
  height: 28px;
  padding: 0 18px;
  border: none;
  background: ${T.borderSubtle};
  border-radius: ${T.radiusS};
  font-family: ${T.fontDisplay};
  font-size: 13px;
  color: ${T.textPrimary};
  cursor: pointer;
`;

/**
 * The step's action — Save, Update shared formula, Apply. Inactive while it cannot be pressed.
 */
export const StepActionButton = styled(StepBackButton)`
  padding: 0 22px;
  background: ${T.brand};
  display: flex;
  align-items: center;
  gap: 6px;

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;
