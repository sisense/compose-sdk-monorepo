import { useState } from 'react';

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { MockedSisenseContextProvider } from '@/__test-helpers__';

import {
  CONVERT_TO_WIDGET_DIALOG_TEST_IDS,
  ConvertToWidgetDialog,
  type ConvertToWidgetDialogProps,
} from './convert-to-widget-dialog';

const SENTENCE_START =
  'Filter Widget with the same settings cannot be configured. Adding this filter to the dashboard will';

const renderDialog = (props: Partial<ConvertToWidgetDialogProps> = {}) => {
  const handlers = { onConfirm: vi.fn(), onCancel: vi.fn() };
  render(
    <MockedSisenseContextProvider>
      <ConvertToWidgetDialog open reasons={['custom']} {...handlers} {...props} />
    </MockedSisenseContextProvider>,
  );
  return handlers;
};

describe('ConvertToWidgetDialog — what it shows', () => {
  it('shows the title, the sentence of a single change and the question', () => {
    renderDialog({ reasons: ['locked'] });

    expect(screen.getByTestId('convert-to-widget-dialog-header')).toHaveTextContent(
      'Add to dashboard',
    );
    expect(screen.getByTestId('convert-to-widget-dialog-body')).toHaveTextContent(
      `${SENTENCE_START} unlock it. Do you still want to add it?`,
    );
  });

  it('lists a line per change when several apply, then asks once', () => {
    renderDialog({ reasons: ['locked', 'primary', 'isWithin'] });

    const body = screen.getByTestId('convert-to-widget-dialog-body');
    expect(within(body).getByText(`${SENTENCE_START}:`)).toBeInTheDocument();
    expect(
      within(body)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['unlock it', 'convert it to regular filter', "convert it to 'Include all' filter"]);
    expect(within(body).getAllByText('Do you still want to add it?')).toHaveLength(1);
  });

  it('offers Add and Cancel', () => {
    renderDialog();

    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });

  it('shows nothing when nothing needs confirming', () => {
    renderDialog({ reasons: [] });

    expect(screen.queryByTestId('convert-to-widget-dialog')).not.toBeInTheDocument();
  });

  it('shows nothing while closed', () => {
    renderDialog({ open: false });

    expect(screen.queryByTestId('convert-to-widget-dialog')).not.toBeInTheDocument();
  });
});

describe('ConvertToWidgetDialog — choices', () => {
  it('confirms with Add', async () => {
    const { onConfirm, onCancel } = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('cancels with Cancel', async () => {
    const { onConfirm, onCancel } = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('cancels with Escape', async () => {
    const { onConfirm, onCancel } = renderDialog();

    await userEvent.keyboard('{Escape}');

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('cancels when the backdrop is clicked', async () => {
    const { onConfirm, onCancel } = renderDialog();

    const backdrop = document.querySelector('.MuiBackdrop-root');
    if (!backdrop) throw new Error('The dialog backdrop is missing');
    await userEvent.click(backdrop);

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

describe('ConvertToWidgetDialog — test ids', () => {
  it('carries a test id on the root, header, body, footer and both buttons, each once', () => {
    renderDialog();

    const ids = Object.values(CONVERT_TO_WIDGET_DIALOG_TEST_IDS);
    expect(ids).toEqual([
      'convert-to-widget-dialog',
      'convert-to-widget-dialog-header',
      'convert-to-widget-dialog-body',
      'convert-to-widget-dialog-footer',
      'convert-to-widget-dialog-confirm',
      'convert-to-widget-dialog-cancel',
    ]);
    ids.forEach((id) => expect(screen.getAllByTestId(id)).toHaveLength(1));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('puts the confirm id on Add and the cancel id on Cancel', () => {
    renderDialog();

    expect(screen.getByTestId('convert-to-widget-dialog-confirm')).toHaveTextContent('Add');
    expect(screen.getByTestId('convert-to-widget-dialog-cancel')).toHaveTextContent('Cancel');
  });

  it('lets each id be set through props and keeps the others', () => {
    renderDialog({ testIds: { root: 'my-dialog', confirm: 'my-add' } });

    expect(screen.getByTestId('my-dialog')).toBeInTheDocument();
    expect(screen.getByTestId('my-add')).toHaveTextContent('Add');
    expect(screen.queryByTestId('convert-to-widget-dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('convert-to-widget-dialog-cancel')).toBeInTheDocument();
  });
});

describe('ConvertToWidgetDialog — accessibility', () => {
  it('is a modal dialog named by its title and described by its text', () => {
    renderDialog({ reasons: ['primary'] });

    const dialog = screen.getByRole('dialog', { name: 'Add to dashboard' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleDescription(/convert it to regular filter/);
  });

  it('moves focus into the dialog and keeps Tab cycling between Add and Cancel', async () => {
    renderDialog();
    const add = screen.getByRole('button', { name: 'Add' });
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    const modal = document.querySelector('.MuiDialog-root') as HTMLElement;
    expect(modal).toContainElement(document.activeElement as HTMLElement);

    await userEvent.tab();
    expect(add).toHaveFocus();
    await userEvent.tab();
    expect(cancel).toHaveFocus();
    await userEvent.tab();
    expect(add).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(cancel).toHaveFocus();
  });

  it('returns focus to the control that opened it', async () => {
    const Harness = () => {
      const [open, setOpen] = useState(false);
      return (
        <MockedSisenseContextProvider>
          <button onClick={() => setOpen(true)}>Open</button>
          <ConvertToWidgetDialog
            open={open}
            reasons={['locked']}
            onConfirm={() => setOpen(false)}
            onCancel={() => setOpen(false)}
          />
        </MockedSisenseContextProvider>
      );
    };
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Open' });

    await userEvent.click(opener);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(opener).toHaveFocus();
  });
});
