import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { useCloseOnEscape } from './use-close-on-escape';

function Layer(props: { onClose: () => void; enabled?: boolean }) {
  useCloseOnEscape(props.onClose, props.enabled);
  return null;
}

describe('useCloseOnEscape', () => {
  it('closes only the newest of two layers open at once', async () => {
    const closeOlder = vi.fn();
    const closeNewer = vi.fn();
    render(
      <>
        <Layer onClose={closeOlder} />
        <Layer onClose={closeNewer} />
      </>,
    );

    await userEvent.setup().keyboard('{Escape}');

    expect(closeNewer).toHaveBeenCalledTimes(1);
    expect(closeOlder).not.toHaveBeenCalled();
  });

  it('takes no key while closed, leaving it to the layer under it', async () => {
    const closeOpen = vi.fn();
    const closeClosed = vi.fn();
    render(
      <>
        <Layer onClose={closeOpen} />
        <Layer onClose={closeClosed} enabled={false} />
      </>,
    );

    await userEvent.setup().keyboard('{Escape}');

    expect(closeOpen).toHaveBeenCalledTimes(1);
    expect(closeClosed).not.toHaveBeenCalled();
  });

  it('leaves a press an input method composes with, and one something already handled', async () => {
    const onClose = vi.fn();
    render(<Layer onClose={onClose} />);

    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true }),
    );
    // Handled before it reaches the document, as a window listener of the host may.
    const handle = (event: KeyboardEvent) => event.preventDefault();
    window.addEventListener('keydown', handle, true);
    await userEvent.setup().keyboard('{Escape}');
    window.removeEventListener('keydown', handle, true);

    expect(onClose).not.toHaveBeenCalled();
  });
});
