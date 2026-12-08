/* eslint-disable @typescript-eslint/naming-convention */
import type { JSX } from 'react';
import React from 'react';

import RcTooltip from '@rc-component/tooltip';
import type { TooltipProps } from '@rc-component/tooltip/lib/Tooltip';
import classnames from 'classnames';

import { styleguideConstants } from '../constants/styleguideConstants';
import styles from './DEPRECATED_Tooltip.module.scss';

/**
 * Props of `DEPRECATED_Tooltip`: `@rc-component/tooltip` props plus styling options. A string
 * `overlay` is rendered as HTML, or as an image URL when `imgOverlay` is set.
 */
export type DEPRECATED_TooltipProps = {
  breakingLongWord?: boolean;
  hideArrow?: boolean;
  onClick?: (ev: MouseEvent) => void;
  overlayClassName?: string;
  zIndex?: number;
  imgOverlay?: boolean;
  semanticText?: boolean;
} & TooltipProps;

/**
 * Renders the legacy styleguide tooltip on top of `@rc-component/tooltip`, removing the overlay
 * from the DOM while hidden. A string `overlay` is injected as raw, unsanitized HTML, or used as an
 * image `src` when `imgOverlay` is set; any other overlay is rendered as it is.
 *
 * @param props - The tooltip options, with the trigger element as `children`.
 * @returns The tooltip wrapping its children.
 */
const DEPRECATED_Tooltip = (
  props: React.PropsWithChildren<DEPRECATED_TooltipProps>,
): JSX.Element => {
  const {
    breakingLongWord,
    hideArrow = false,
    overlayClassName,
    overlay,
    imgOverlay = false,
    semanticText,
    ...otherProps
  } = props;

  const overlayClasses = classnames(
    overlayClassName,
    'slf-default',
    styleguideConstants.SISENSE_NAMESPACE,
    {
      'hide-arrow': hideArrow,
      [styles.breakLongWord]: breakingLongWord,
      [styles.semanticText]: semanticText,
      [styles.semanticText]: semanticText,
    },
  );

  const getOverlay = () => {
    if (typeof overlay === 'string') {
      if (imgOverlay) {
        return <img src={overlay} />;
      } else {
        return <div dangerouslySetInnerHTML={{ __html: overlay }} />;
      }
    }

    return overlay;
  };

  return (
    <RcTooltip
      destroyOnHidden
      overlay={getOverlay()}
      {...otherProps}
      overlayClassName={overlayClasses}
    />
  );
};

export default DEPRECATED_Tooltip;
export { DEPRECATED_Tooltip };
