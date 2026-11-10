import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';
import Dialog from '@mui/material/Dialog';
import Stack from '@mui/material/Stack';
import uniqueId from 'lodash-es/uniqueId';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';
import { Button } from '@/shared/components/button';

import { buildConfirmationText } from './confirmation-text';
import type { ConversionReasonCode } from './types';

/**
 * The test ids of the parts of the {@link ConvertToWidgetDialog}.
 */
export type ConvertToWidgetDialogTestIds = {
  root: string;
  header: string;
  body: string;
  footer: string;
  confirm: string;
  cancel: string;
};

/**
 * The test ids the {@link ConvertToWidgetDialog} uses unless the caller sets its own.
 */
export const CONVERT_TO_WIDGET_DIALOG_TEST_IDS: Readonly<ConvertToWidgetDialogTestIds> = {
  root: 'convert-to-widget-dialog',
  header: 'convert-to-widget-dialog-header',
  body: 'convert-to-widget-dialog-body',
  footer: 'convert-to-widget-dialog-footer',
  confirm: 'convert-to-widget-dialog-confirm',
  cancel: 'convert-to-widget-dialog-cancel',
};

/**
 * Props of the {@link ConvertToWidgetDialog}.
 */
export type ConvertToWidgetDialogProps = {
  open: boolean;
  /** What the conversion changes; the dialog states each change once. Nothing to confirm shows nothing. */
  reasons: readonly ConversionReasonCode[];
  onConfirm: () => void;
  /** Called for Cancel, Escape and a click outside the dialog. */
  onCancel: () => void;
  /** Overrides for the test ids; the others keep their defaults. */
  testIds?: Partial<ConvertToWidgetDialogTestIds>;
};

const Header = styled.div<Themable>`
  display: flex;
  height: 42px;
  align-items: center;
  padding: 0 16px;
  box-sizing: border-box;
  font-size: 15px;
  font-weight: 700;
  background-color: ${({ theme }) => theme.general.popover.header.backgroundColor};
  color: ${({ theme }) => theme.general.popover.header.textColor};
`;

const Body = styled.div<Themable>`
  padding: 16px;
  font-size: 13px;
  line-height: 20px;
  color: ${({ theme }) => theme.general.popover.content.textColor};

  p {
    margin: 0;
  }

  ul {
    margin: 8px 0;
    padding-left: 20px;
  }
`;

const Footer = styled.div<Themable>`
  display: flex;
  height: 61px;
  align-items: center;
  padding: 0 16px;
  box-sizing: border-box;
  border-top: 1px solid #e7e8ea;
  background-color: ${({ theme }) => theme.general.popover.footer.backgroundColor};
  color: ${({ theme }) => theme.general.popover.footer.textColor};
`;

/**
 * Asks the designer to confirm converting a filter into a filter widget when the
 * conversion changes the filter: what changes is listed once, whichever reasons lead to it.
 *
 * @param props - Component props.
 * @returns The dialog, or nothing while it is closed or there is nothing to confirm.
 */
export const ConvertToWidgetDialog = (props: ConvertToWidgetDialogProps) => {
  const { open, reasons, onConfirm, onCancel, testIds } = props;
  const { t } = useTranslation();
  const { themeSettings } = useThemeContext();
  const [idBase] = useState(() => uniqueId('csdk-convert-to-widget-dialog-'));
  const ids = { ...CONVERT_TO_WIDGET_DIALOG_TEST_IDS, ...testIds };
  const popover = themeSettings.general.popover;
  const text = buildConfirmationText(reasons, t);

  if (!text) return null;

  const question = t('filterTile.convertToWidget.dialog.question');
  // Held in a variable, not written inline: a `data-*` key is not part of the Paper props type.
  const paperProps = {
    'data-testid': ids.root,
    sx: {
      width: '440px',
      maxWidth: 'calc(100% - 32px)',
      overflow: 'hidden',
      backgroundColor: popover.content.backgroundColor,
      color: popover.content.textColor,
      borderRadius: popover.cornerRadius,
      boxShadow: popover.shadow,
      fontFamily: themeSettings.typography.fontFamily,
    },
  };

  return (
    <Dialog
      open={open}
      onClose={onCancel}
      aria-labelledby={`${idBase}-title`}
      aria-describedby={`${idBase}-text`}
      slotProps={{ paper: paperProps }}
    >
      <Header theme={themeSettings} id={`${idBase}-title`} data-testid={ids.header}>
        {t('filterTile.convertToWidget.dialog.title')}
      </Header>
      <Body theme={themeSettings} id={`${idBase}-text`} data-testid={ids.body}>
        {text.kind === 'sentence' ? (
          <p>
            {text.sentence} {question}
          </p>
        ) : (
          <>
            <p>{text.stem}</p>
            <ul>
              {text.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p>{question}</p>
          </>
        )}
      </Body>
      <Footer theme={themeSettings} data-testid={ids.footer}>
        <Stack direction="row" spacing="10px" sx={{ width: '100%', justifyContent: 'flex-end' }}>
          <Button onClick={onConfirm} data-testid={ids.confirm}>
            {t('filterTile.convertToWidget.dialog.confirm')}
          </Button>
          <Button type="secondary" onClick={onCancel} data-testid={ids.cancel}>
            {t('cancel')}
          </Button>
        </Stack>
      </Footer>
    </Dialog>
  );
};
