import { useCallback } from 'react';

import styled from '@emotion/styled';

import { isSelfActivationKey } from './browser-activation';
import { CheckboxIcon } from './browser-icons';

/** Test id of the visible checkbox glyph. */
export const BROWSER_SELECTION_INDICATOR_TEST_ID = 'browser-selection-indicator';

type BrowserSelectionControlProps = {
  /** Accessible name of the checkbox. */
  readonly label: string;
  readonly isSelected: boolean;
  /** Whether only some of what the checkbox stands for is selected; shown as a dash. */
  readonly isMixed?: boolean;
  readonly isDisabled: boolean;
  /** Whether the visible checkbox box is rendered. The control stays available either way. */
  readonly isIndicatorVisible: boolean;
  /** Ink of the checkbox glyph, ticked or not. */
  readonly color: string;
  /** The checkbox's fill while its card is hovered; none when omitted. */
  readonly hoverColor?: string;
  readonly onToggle: () => void;
};

/**
 * Named checkbox for one browser card or list row, or for a whole page in the list header.
 *
 * The control does not wrap the card preview, footer, or list cells, so that content stays exposed
 * to assistive technology. When `isIndicatorVisible` is false the control stays in the
 * accessibility tree without taking layout space.
 *
 * @param props - Selection state, the checkbox ink, and the toggle handler.
 * @returns The checkbox, with a visible indicator when selection checkboxes are shown.
 */
export const BrowserSelectionControl = (props: BrowserSelectionControlProps) => {
  const {
    label,
    isSelected,
    isMixed = false,
    isDisabled,
    isIndicatorVisible,
    color,
    hoverColor,
    onToggle,
  } = props;

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      event.stopPropagation();
      if (isDisabled) return;
      onToggle();
    },
    [isDisabled, onToggle],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (isDisabled || !isSelfActivationKey(event)) return;
      event.preventDefault();
      onToggle();
    },
    [isDisabled, onToggle],
  );

  const Control = isIndicatorVisible ? VisibleSelectionControl : HiddenSelectionControl;
  const state = isMixed ? 'mixed' : isSelected ? 'checked' : 'unchecked';

  return (
    <Control
      role="checkbox"
      aria-checked={isMixed ? 'mixed' : isSelected}
      aria-disabled={isDisabled}
      aria-label={label}
      tabIndex={isDisabled ? -1 : 0}
      hoverColor={hoverColor}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      {isIndicatorVisible && (
        <SelectionIndicator
          aria-hidden
          data-testid={BROWSER_SELECTION_INDICATOR_TEST_ID}
          data-checked={state}
          color={color}
        >
          <CheckboxIcon state={state} />
        </SelectionIndicator>
      )}
    </Control>
  );
};

// The design-system checkbox: a 24px box holding its 12px square, so the square is a 24px target.
const VisibleSelectionControl = styled.div<{ hoverColor?: string }>`
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  cursor: pointer;

  /* The picking card's hover: a round fill behind its checkbox, since a click ticks it. */
  [data-browser-item-id]:hover & {
    background: ${({ hoverColor }) => hoverColor ?? 'none'};
  }

  &:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: -2px;
  }
`;

const HiddenSelectionControl = styled.div<{ hoverColor?: string }>`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
  pointer-events: none;
`;

const SelectionIndicator = styled.span<{ color: string }>`
  display: inline-flex;
  flex: 0 0 auto;
  color: ${({ color }) => color};
  pointer-events: none;
`;
