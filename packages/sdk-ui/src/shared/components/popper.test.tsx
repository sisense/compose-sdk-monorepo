import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Popper, PopperFrameContext } from './popper';

describe('Popper', () => {
  it('closes on Escape before the page under it sees the key, the newest of two first', async () => {
    const anchor = document.body.appendChild(document.createElement('button'));
    const closeOlder = vi.fn();
    const closeNewer = vi.fn();
    // A handler of the host page, as a dashboard's own Escape would be.
    const host = vi.fn();
    document.addEventListener('keydown', host);
    render(
      <>
        <Popper open anchorEl={anchor} onClose={closeOlder}>
          Members
        </Popper>
        <Popper open anchorEl={anchor} onClose={closeNewer}>
          Calendar
        </Popper>
      </>,
    );

    await userEvent.setup().keyboard('{Escape}');
    document.removeEventListener('keydown', host);

    expect(closeNewer).toHaveBeenCalledTimes(1);
    expect(closeOlder).not.toHaveBeenCalled();
    expect(host).not.toHaveBeenCalled();
  });

  it('listens once while open, and calls the close it was given last', async () => {
    const anchor = document.body.appendChild(document.createElement('button'));
    const subscribe = vi.spyOn(document, 'addEventListener');
    const keyListeners = () => subscribe.mock.calls.filter(([type]) => type === 'keydown').length;
    const first = vi.fn();
    const latest = vi.fn();
    // An inline close, a new function on every render, as the filter editor's selects pass.
    const { rerender } = render(
      <Popper open anchorEl={anchor} onClose={() => first()}>
        Members
      </Popper>,
    );
    const listening = keyListeners();
    rerender(
      <Popper open anchorEl={anchor} onClose={() => latest()}>
        Members
      </Popper>,
    );

    expect(keyListeners()).toBe(listening);
    await userEvent.setup().keyboard('{Escape}');
    subscribe.mockRestore();
    expect(latest).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
  });

  it('renders on the page without a frame', () => {
    const anchor = document.body.appendChild(document.createElement('button'));
    render(
      <Popper open anchorEl={anchor}>
        Members
      </Popper>,
    );

    expect(screen.getByText('Members').closest('[role="tooltip"]')?.parentElement).toBe(
      document.body,
    );
  });

  it("renders into the frame's layer inside a dialog that provides one", () => {
    const anchor = document.body.appendChild(document.createElement('button'));
    const layer = document.body.appendChild(document.createElement('div'));
    const dialog = document.body.appendChild(document.createElement('div'));
    render(
      <PopperFrameContext.Provider
        value={{ container: () => layer, boundary: () => dialog, padding: 8 }}
      >
        <Popper open anchorEl={anchor}>
          Members
        </Popper>
      </PopperFrameContext.Provider>,
    );

    expect(layer).toContainElement(screen.getByText('Members'));
  });
});
