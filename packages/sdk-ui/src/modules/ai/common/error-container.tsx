import styled from '@emotion/styled';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';
import ExclamationMarkIcon from '@/shared/icons/exclamation-mark-icon';

type ErrorPageProps = {
  text: string;
  action?: {
    text: string;
    onClick: () => void;
  };
};

const Container = styled.div`
  margin: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  row-gap: 21px;
`;

const Title = styled.div<Themable>`
  color: ${({ theme }) => theme.aiChat.primaryTextColor};
  text-align: center;
  font-weight: 600;
`;

const ActionButton = styled.div`
  color: rgba(54, 163, 217, 1);
  cursor: pointer;
`;

/**
 * Centered error message with an exclamation mark icon and an optional action link.
 *
 * @param props - The error text and an optional action with its label and click handler.
 * @returns The error container element.
 */
export default function ErrorContainer(props: ErrorPageProps) {
  const { text, action } = props;
  const { themeSettings } = useThemeContext();

  return (
    <Container>
      <Title theme={themeSettings}>{text}</Title>
      <ExclamationMarkIcon />
      {action && <ActionButton onClick={action.onClick}>{action.text}</ActionButton>}
    </Container>
  );
}
