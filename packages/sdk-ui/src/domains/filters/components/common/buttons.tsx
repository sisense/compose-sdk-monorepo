import { type ButtonHTMLAttributes, forwardRef, type FunctionComponent } from 'react';

import Tooltip from '@mui/material/Tooltip';

/** Props of the filter buttons: the native button attributes. */
export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;
/**
 * Filled button in the primary theme color.
 *
 * @param props - Native button attributes; `className` is appended to the button classes.
 * @returns The rendered component.
 */
export const PrimaryButton: FunctionComponent<ButtonProps> = (props) => {
  return (
    <button
      {...props}
      className={
        'csdk-rounded csdk-cursor-pointer disabled:csdk-cursor-not-allowed csdk-leading-none csdk-font-normal csdk-text-text-content  csdk-p-button csdk-bg-primary-primary csdk-h-button hover:csdk-bg-interaction-primaryHovered disabled:csdk-opacity-30 ' +
        (props.className || '')
      }
    >
      {props.children}
    </button>
  );
};

/**
 * Plain secondary button that forwards its ref to the native button element.
 *
 * @param props - Native button attributes; `className` is appended to the button classes.
 * @returns The rendered component.
 */
export const SecondaryButton: FunctionComponent<ButtonProps> = forwardRef<
  HTMLButtonElement,
  ButtonProps
>(function SecondaryButton(props, ref) {
  return (
    <button
      {...props}
      ref={ref}
      className={
        'csdk-rounded csdk-cursor-pointer disabled:csdk-cursor-not-allowed csdk-leading-[18px] csdk-text-[13px] csdk-py-[5px] csdk-px-[8px] csdk-text-text-content disabled:csdk-opacity-30 ' +
        (props.className || '')
      }
    >
      {props.children}
    </button>
  );
});

/** Props of {@link SecondaryButtonWithTooltip}. */
export type ButtonWithTooltipProps = ButtonProps & {
  /** Text of the tooltip. */
  tooltipTitle: string;
  /** Whether hovering the button no longer opens the tooltip. */
  disableTooltip: boolean;
};

/**
 * {@link SecondaryButton} wrapped in a tooltip.
 *
 * @param props - Tooltip title and toggle, plus the props of the wrapped secondary button.
 * @returns The rendered component.
 */
export const SecondaryButtonWithTooltip: FunctionComponent<ButtonWithTooltipProps> = (props) => {
  const { tooltipTitle, disableTooltip, children, disabled, ...buttonProps } = props;
  return (
    <Tooltip title={tooltipTitle} disableHoverListener={disableTooltip}>
      <span>
        <SecondaryButton
          disabled={disabled}
          style={
            disabled ? { ...(buttonProps.style || {}), pointerEvents: 'none' } : buttonProps.style
          }
          {...buttonProps}
        >
          {children}
        </SecondaryButton>
      </span>
    </Tooltip>
  );
};

/**
 * Button without a background, styled as a link.
 *
 * @param props - Native button attributes; `className` is appended to the button classes.
 * @returns The rendered component.
 */
export const LinkButton: FunctionComponent<ButtonProps> = (props) => {
  return (
    <button
      {...props}
      style={{
        background: 'none',
      }}
      className={'csdk-text-xs csdk-text-text-linkButton ' + (props.className || '')}
    >
      {props.children}
    </button>
  );
};
