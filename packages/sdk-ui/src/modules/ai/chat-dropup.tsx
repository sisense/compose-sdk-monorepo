import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';
import Popper from '@mui/material/Popper';

import { useThemeContext } from '@/infra/contexts/theme-provider/theme-context';
import type { Themable } from '@/infra/contexts/theme-provider/types';
import LoadingSpinner from '@/shared/components/loading-spinner';

import type { DropupSectionProps } from './common/dropup-section.js';
import DropupSection from './common/dropup-section.js';

const PopupContent = styled.div<Themable>`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.aiChat.primaryFontSize[0]};
  line-height: ${({ theme }) => theme.aiChat.primaryFontSize[1]};
  background-color: ${({ theme }) => theme.aiChat.dropup.backgroundColor};
  border-radius: ${({ theme }) => theme.aiChat.dropup.borderRadius};
  box-shadow: ${({ theme }) => theme.aiChat.dropup.boxShadow};
  padding-top: 8px;
  padding-bottom: 8px;
  display: flex;
  flex-direction: column;
  row-gap: 4px;
`;

const ErrorMessage = styled.div<Themable>`
  font-size: ${({ theme }) => theme.aiChat.primaryFontSize[0]};
  line-height: ${({ theme }) => theme.aiChat.primaryFontSize[1]};
  color: ${({ theme }) => theme.aiChat.dropup.items.textColor};
  padding: 4px 12px;
`;

/**
 * Checks whether chat input text is a drop-up command.
 *
 * @param text - The typed text.
 * @returns `true` if the text starts with `/`.
 */
export const isCommand = (text: string) => text.startsWith('/');

/** Props of {@link ChatDropup}. */
interface ChatDropupProps {
  recentPrompts: string[];
  suggestions: string[];
  isLoading: boolean;
  onSelection: (q: string) => void;
  anchorEl: HTMLElement | null;
  text: string;
  recommendationsError: boolean;
}

/**
 * Drop-up above the chat input that opens on a `/` command, with the recent prompts and AI
 * recommendations sections whose title starts with the typed command.
 *
 * @param props - The prompts, suggestions, anchor element, typed text and selection handler.
 * @returns The drop-up.
 */
export default function ChatDropup(props: ChatDropupProps) {
  const {
    recentPrompts,
    suggestions,
    isLoading,
    onSelection,
    anchorEl,
    text,
    recommendationsError,
  } = props;
  const sections: DropupSectionProps[] = [
    {
      title: '/recent searches',
      items: recentPrompts,
      onSelect: onSelection,
    },
    {
      title: '/ai recommendations',
      items: suggestions,
      onSelect: onSelection,
    },
  ];

  const filteredSections = sections.filter(
    (section) => section.title.slice(0, text.length) === text,
  );

  const { themeSettings } = useThemeContext();
  const { t } = useTranslation();

  const alwaysExpanded = filteredSections.length === 1;

  return (
    <Popper
      open={isCommand(text) && filteredSections.length > 0}
      anchorEl={anchorEl}
      placement={'top-start'}
      modifiers={[
        {
          name: 'offset',
          options: {
            offset: [0, 4],
          },
        },
      ]}
      sx={{ zIndex: 3 }}
    >
      <PopupContent style={{ width: anchorEl?.offsetWidth }} theme={themeSettings}>
        {isLoading && <LoadingSpinner />}
        {!isLoading &&
          !recommendationsError &&
          filteredSections.map((props) => (
            <DropupSection key={props.title} {...props} alwaysExpanded={alwaysExpanded} />
          ))}
        {recommendationsError && (
          <ErrorMessage theme={themeSettings}>
            {t('ai.errors.recommendationsNotAvailable')}
          </ErrorMessage>
        )}
      </PopupContent>
    </Popper>
  );
}
