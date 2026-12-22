import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';

import { Button } from '@/shared/components/button';

import type { ResolvedBrowserTheme } from './resolve-browser-theme';

type BrowserFooterProps = {
  readonly selectedCount: number;
  /** The selection count's text while at least one item is selected. */
  readonly selectedCountLabel: (selectedCount: number) => string;
  readonly confirmLabel: string;
  readonly cancelLabel: string;
  readonly onClearSelection: () => void;
  /** Shows the confirm button when set. */
  readonly onConfirm?: () => void;
  /** Shows the cancel button when set. */
  readonly onCancel?: () => void;
  readonly theme: ResolvedBrowserTheme;
};

/**
 * The browser's footer: the selection count, Clear selection while something is selected, and the
 * cancel and confirm buttons.
 *
 * @param props - The selection count, the button captions and handlers, and the browser theme.
 * @returns The footer.
 */
export const BrowserFooter = (props: BrowserFooterProps) => {
  const {
    selectedCount,
    selectedCountLabel,
    confirmLabel,
    cancelLabel,
    onClearSelection,
    onConfirm,
    onCancel,
    theme,
  } = props;
  const { t } = useTranslation();
  const hasSelection = selectedCount > 0;

  return (
    <FooterRoot borderColor={theme.ruleColor}>
      <FooterInfo
        aria-live="polite"
        textColor={hasSelection ? theme.primaryTextColor : theme.secondaryTextColor}
        fontFamily={theme.fontFamily}
      >
        {hasSelection ? selectedCountLabel(selectedCount) : t('browser.nothingSelected')}
      </FooterInfo>
      {hasSelection && (
        <TextButton
          type="button"
          textColor={theme.primaryTextColor}
          fontFamily={theme.fontFamily}
          hoverColor={theme.hoverSurfaceColor}
          focusColor={theme.brandColor}
          onClick={onClearSelection}
        >
          {t('browser.clearSelection')}
        </TextButton>
      )}
      <FooterSpacer />
      {onCancel && (
        <Button type="secondary" onClick={onCancel}>
          {cancelLabel}
        </Button>
      )}
      {onConfirm && (
        <Button type="primary" onClick={onConfirm} disabled={!hasSelection}>
          {confirmLabel}
        </Button>
      )}
    </FooterRoot>
  );
};

const FooterRoot = styled.div<{ borderColor: string }>`
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 8px;
  padding: 16px;
  border-top: 1px solid ${({ borderColor }) => borderColor};
`;

const FooterSpacer = styled.div`
  flex: 1;
`;

// The selection count: in the secondary text colour while nothing is selected, the primary one
// once something is; its words in line with the title and the toolbar, 16px in.
const FooterInfo = styled.div<{ textColor: string; fontFamily: string }>`
  font-family: ${({ fontFamily }) => fontFamily};
  font-size: 13px;
  line-height: 16px;
  color: ${({ textColor }) => textColor};
`;

// The design's text button, Medium: 28px high, 8px sides, a soft fill under the pointer.
const TextButton = styled.button<{
  textColor: string;
  fontFamily: string;
  hoverColor: string;
  focusColor: string;
}>`
  box-sizing: border-box;
  height: 28px;
  padding: 4px 8px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: ${({ textColor }) => textColor};
  font-family: ${({ fontFamily }) => fontFamily};
  font-size: 13px;
  line-height: 16px;
  white-space: nowrap;
  cursor: pointer;

  &:hover {
    background: ${({ hoverColor }) => hoverColor};
  }

  &:focus-visible {
    outline: 2px solid ${({ focusColor }) => focusColor};
    outline-offset: 1px;
  }
`;
