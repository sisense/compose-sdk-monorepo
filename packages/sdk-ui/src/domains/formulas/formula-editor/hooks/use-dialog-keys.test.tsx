import { useRef } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { useCloseOnEscape, useDialogKeys } from './use-dialog-keys';

function Layer({ onClose }: { onClose: () => void }) {
  useCloseOnEscape(onClose);
  return <div role="menu" />;
}

function Dialog(props: { onEscape: () => void; onCloseLayer?: () => void }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useDialogKeys(ref, props.onEscape);
  return (
    <div ref={ref}>
      <button type="button">First</button>
      <input
        aria-label="Field"
        onKeyDown={(event) => {
          // A field that takes Escape for itself, as one undoing an edit does.
          if (event.key === 'Escape' && event.currentTarget.value) event.preventDefault();
        }}
      />
      <button type="button">Last</button>
      {props.onCloseLayer && <Layer onClose={props.onCloseLayer} />}
    </div>
  );
}

describe('useDialogKeys', () => {
  it('goes one level up on Escape, wherever the focus is', async () => {
    const onEscape = vi.fn();
    render(<Dialog onEscape={onEscape} />);

    await userEvent.keyboard('{Escape}');

    expect(onEscape).toHaveBeenCalledTimes(1);
  });

  it('leaves an Escape that something inside already took', async () => {
    const onEscape = vi.fn();
    render(<Dialog onEscape={onEscape} />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Field'), 'abc');
    await user.keyboard('{Escape}');

    expect(onEscape).not.toHaveBeenCalled();
  });

  it('lets a layer over the dialog close first, on the same press only', async () => {
    const onEscape = vi.fn();
    const onCloseLayer = vi.fn();
    render(<Dialog onEscape={onEscape} onCloseLayer={onCloseLayer} />);

    await userEvent.keyboard('{Escape}');

    expect(onCloseLayer).toHaveBeenCalledTimes(1);
    expect(onEscape).not.toHaveBeenCalled();
  });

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

  it('keeps Tab to the dialog’s own controls', async () => {
    render(<Dialog onEscape={vi.fn()} />);
    const user = userEvent.setup();

    screen.getByRole('button', { name: 'Last' }).focus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();

    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Last' })).toHaveFocus();
  });

  it('brings focus lost to the page back into the dialog', async () => {
    render(<Dialog onEscape={vi.fn()} />);
    const user = userEvent.setup();

    (document.activeElement as HTMLElement | null)?.blur();
    await user.tab();

    expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
  });
});
