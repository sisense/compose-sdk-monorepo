import type { JSX } from 'react';
import React from 'react';
import ReactDOM from 'react-dom';

import type { TooltipProps } from '@rc-component/tooltip/lib/Tooltip';
import classNames from 'classnames';

import { DEPRECATED_Tooltip } from '../DEPRECATED_Tooltip';
import type { PositioningConfig } from './align.interface';
import styles from './Popover.module.scss';

const noop = () => {};

const DEFAULT_Z_INDEX = 1069;

/**
 * Props of `Popover`: the trigger, overlay, placement and visibility props of `rc-tooltip`, plus
 * alignment, a click-catching mask, a close handler, and stacking options.
 */
export type PopoverProps = Pick<
  TooltipProps,
  'children' | 'onVisibleChange' | 'overlay' | 'placement' | 'trigger' | 'visible' | 'overlayStyle'
> & {
  align?: PositioningConfig;
  level?: number;
  bubbleMouseEvents?: boolean;
  mask?: boolean;
  maskClassName?: string;
  onRequestClose?: (ev: Event) => void;
  zIndex?: number;
  getTooltipContainer?: () => HTMLElement;
};

/**
 * Renders an overlay anchored to its children, built on `DEPRECATED_Tooltip` without an arrow.
 * While visible, it also renders a mask over the page (in `document.body`, or in the element
 * `getTooltipContainer` returns) that calls `onRequestClose` when clicked. The mask sits at
 * `zIndex + level`, and the overlay one above it.
 *
 * @param props - The trigger, overlay, visibility, alignment, mask and stacking options.
 * @returns The mask (while shown) and the tooltip.
 */
const Popover = (props: PopoverProps): JSX.Element => {
  const {
    bubbleMouseEvents = false,
    level = 0,
    mask: maskVisible = true,
    onRequestClose = noop,
    visible = false,
    zIndex = DEFAULT_Z_INDEX,
    maskClassName,
    getTooltipContainer,
  } = props;

  const getMaskContainer = () => {
    let container = document.body;

    if (getTooltipContainer) {
      container = getTooltipContainer();
    }

    return container;
  };

  const onClick = (e: Event) => {
    if (bubbleMouseEvents) {
      return;
    }

    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <>
      {visible && maskVisible && (
        <PortalFunctionalComponentWrapper portalRootEl={getMaskContainer()}>
          <div
            className={classNames(styles.popoverMask, maskClassName)}
            style={{ zIndex: (zIndex + level).toString() }}
            onClick={(event) => onRequestClose?.(event.nativeEvent)}
          />
        </PortalFunctionalComponentWrapper>
      )}
      <DEPRECATED_Tooltip
        {...props}
        overlayClassName={styles.popover}
        hideArrow
        onClick={onClick}
        zIndex={zIndex + level + 1}
        align={props.align}
      />
    </>
  );
};

const PortalFunctionalComponentWrapper = (props: {
  children: React.ReactNode;
  portalRootEl: HTMLElement;
}) => {
  return ReactDOM.createPortal(props.children, props.portalRootEl);
};

export default Popover;
export { Popover };
