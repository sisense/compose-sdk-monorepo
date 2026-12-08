import { type CSSProperties, useEffect, useId, useLayoutEffect, useRef } from 'react';

import { useThemeContext } from '@sisense/sdk-ui/sisense-internal';

import { useFacadeTranslation } from '../translation/use-facade-translation';

type FusionUnavailableStateProps = {
  /** The minimum Sisense version, as declared. */
  minimum: string;
  /** The Sisense version, as the server reports it. */
  current: string;
  /** The host's `onClose` of the Assistant: the close button is shown only when it is set. */
  onClose?: () => void;
};

const BORDER_BOX = 'border-box';

const visuallyHidden: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
  border: 0,
};

const WarningIcon = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="40"
    height="40"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
  </svg>
);

const CloseIcon = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
  >
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

/**
 * Shown by the facade in place of the Assistant when the Sisense version is older than the
 * Assistant needs. It fills the host's container, draws a minimal header (the title, and the close
 * button when the host passed `onClose`) and a calm message with both versions. Colors and font
 * come from the Compose SDK theme.
 *
 * @param props - The versions and the host's close handler.
 * @returns The state.
 */
export const FusionUnavailableState = (props: FusionUnavailableStateProps) => {
  const { minimum, current, onClose } = props;
  const { themeSettings } = useThemeContext();
  const { typography, general } = themeSettings;
  const { t, language } = useFacadeTranslation();
  const titleId = useId();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const title = t('fusionUnavailable.title');
  const body = t('fusionUnavailable.body', { minimum });

  // A live region announces what is added to it, not what it holds when it appears: it is mounted
  // empty and filled before the frame is painted, so screen readers read the title and body once.
  const statusRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    statusRef.current?.replaceChildren(
      ...[title, body].map((text) => {
        const paragraph = document.createElement('p');
        paragraph.textContent = text;
        return paragraph;
      }),
    );
  }, [title, body]);

  // Focus lands on the first focusable element, as in the Assistant.
  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  return (
    <section
      lang={language || undefined}
      aria-labelledby={titleId}
      data-testid="sdk-assistant-fusion-unavailable"
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        boxSizing: BORDER_BOX,
        background: general.backgroundColor,
        color: typography.primaryTextColor,
        fontFamily: typography.fontFamily,
      }}
    >
      <header
        style={{
          display: 'flex',
          flexShrink: 0,
          alignItems: 'center',
          gap: 16,
          padding: 16,
          minHeight: 60,
          boxSizing: BORDER_BOX,
        }}
      >
        <h2
          style={{
            flex: 1,
            minWidth: 0,
            margin: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            color: typography.primaryTextColor,
            fontFamily: typography.fontFamily,
            fontSize: 15,
            fontWeight: 600,
            lineHeight: '20px',
          }}
        >
          {t('fusionUnavailable.header')}
        </h2>
        {onClose && (
          <button
            ref={closeButtonRef}
            type="button"
            aria-label={t('fusionUnavailable.close')}
            onClick={onClose}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 28,
              height: 28,
              padding: 0,
              border: 'none',
              borderRadius: 4,
              background: 'transparent',
              color: typography.primaryTextColor,
              cursor: 'pointer',
            }}
          >
            <CloseIcon />
          </button>
        )}
      </header>
      {/* The message centres itself with auto margins, not the body with align/justify-content:
          a message taller than the body then overflows only downwards, where it scrolls. */}
      <div
        style={{
          display: 'flex',
          flex: 1,
          minHeight: 0,
          padding: '24px 16px',
          overflowY: 'auto',
          boxSizing: BORDER_BOX,
        }}
      >
        <div
          style={{ maxWidth: 320, margin: 'auto', textAlign: 'center', overflowWrap: 'anywhere' }}
        >
          <WarningIcon />
          <h3
            id={titleId}
            style={{
              margin: '16px 0 8px',
              color: typography.primaryTextColor,
              fontFamily: typography.fontFamily,
              fontSize: 15,
              fontWeight: 600,
              lineHeight: '20px',
            }}
          >
            {title}
          </h3>
          <p
            style={{
              margin: 0,
              color: typography.primaryTextColor,
              fontFamily: typography.fontFamily,
              fontSize: 13,
              lineHeight: '20px',
            }}
          >
            {body}
          </p>
          <p
            style={{
              margin: '16px 0 0',
              color: typography.secondaryTextColor,
              fontFamily: typography.fontFamily,
              fontSize: 12,
              lineHeight: '16px',
              userSelect: 'text',
            }}
          >
            {t('fusionUnavailable.current', { current })}
          </p>
        </div>
      </div>
      <div ref={statusRef} role="status" style={visuallyHidden} />
    </section>
  );
};
