import type { FC, PropsWithChildren } from 'react';

import { css } from '@emotion/react';
import styled from '@emotion/styled';
import Markdown from 'markdown-to-jsx';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';

type Alignable = {
  align: 'left' | 'right' | 'full';
};

const FlexContainer = styled.div<Alignable>`
  display: flex;

  ${({ align }) =>
    align === 'right'
      ? css`
          justify-content: flex-end;
        `
      : css`
          justify-content: flex-start;
        `}
`;

export const MessageContainer = styled.div<Themable & Alignable>`
  font-size: inherit;
  line-height: inherit;
  padding-top: 8.5px;
  padding-bottom: 8.5px;
  padding-left: 0.5rem;
  padding-right: 0.5rem;
  white-space: pre-wrap;
  overflow-wrap: break-word;
  box-sizing: border-box;

  ${({ align }) =>
    align === 'right'
      ? css`
          text-align: right;
          border-radius: 10px 10px 0px 10px;
        `
      : css`
          text-align: left;
          border-radius: 10px 10px 10px 0px;
        `}

  ${({ align }) =>
    align !== 'full'
      ? css`
          max-width: 85%;
        `
      : ''}

  color: ${({ theme }) => theme.aiChat.primaryTextColor};
  background-color: ${({ theme, align }) =>
    align === 'right'
      ? theme.aiChat.userMessages.backgroundColor
      : theme.aiChat.systemMessages.backgroundColor};
`;

/**
 * Chat message bubble styled as a user message when aligned right and as a system message
 * otherwise. String content is rendered as Markdown.
 *
 * @param props - The alignment and the message content.
 * @returns The text message element.
 */
const TextMessage: FC<PropsWithChildren<Alignable>> = (props) => {
  const { align, children } = props;
  const { themeSettings } = useThemeContext();

  return (
    <FlexContainer theme={themeSettings} align={align}>
      <MessageContainer theme={themeSettings} align={align}>
        {typeof children === 'string' ? <Markdown>{children}</Markdown> : children}
      </MessageContainer>
    </FlexContainer>
  );
};

export default TextMessage;
