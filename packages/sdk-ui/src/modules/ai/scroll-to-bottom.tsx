import Popper from '@mui/material/Popper';

import { ScrollToBottomButton } from './buttons/scroll-to-bottom-button.js';

type ScrollToBottomProps = {
  isVisible: boolean;
  anchorElement: HTMLDivElement | null;
  onClick: () => void;
};

/**
 * Floating button above the chat input that scrolls the history to the newest message.
 *
 * @param props - Whether it is visible, the element it is anchored to, and the click handler.
 * @returns The button in a popper.
 */
export const ScrollToBottom = (props: ScrollToBottomProps) => {
  const { isVisible, onClick, anchorElement } = props;
  return (
    <Popper anchorEl={anchorElement} open={isVisible} placement={'top'} sx={{ zIndex: 2 }}>
      <ScrollToBottomButton onClick={onClick} />
    </Popper>
  );
};
