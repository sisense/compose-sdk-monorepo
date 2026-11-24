import { AbstractTranslatableError, type TFunction } from '@sisense/sdk-common';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { i18nextInstance } from '@/infra/translation/initialize-i18n';

import { ruleValues } from '../__test-helpers__/style-rules';
import { type FormulaUsage, normalizeUsage } from '../core/formula-usage';
import { tokens as T } from '../tokens';
import {
  DeleteDialog,
  SharedFormulaDeleteDialog,
  SharedFormulaUsageList,
} from './shared-formula-popovers';

// What the delete dialog reads of the formula's usage, and for which formula it asked.
const references = vi.hoisted((): { usage: FormulaUsage; isLoading: boolean; asked?: string } => ({
  usage: { total: 0, unknown: false, groups: [] },
  isLoading: false,
}));
vi.mock('../hooks/use-formula-usage', () => ({
  useFormulaUsage: (oid?: string) => {
    references.asked = oid;
    return { usage: references.usage, isLoading: references.isLoading };
  },
}));

const used: FormulaUsage = {
  total: 3,
  unknown: false,
  groups: [
    { key: 'dashboards', items: [{ name: 'Q3 review', dashboardOid: 'd1' }] },
    {
      key: 'widgets',
      items: [
        { name: 'Revenue by brand', where: 'Q3 review', dashboardOid: 'd1' },
        { name: 'AOV trend', where: 'Q3 review', dashboardOid: 'd1' },
      ],
    },
  ],
};
const unused: FormulaUsage = { total: 0, unknown: false, groups: [] };

beforeEach(() => {
  window.innerWidth = 1440;
  window.innerHeight = 900;
  references.usage = unused;
  references.isLoading = false;
  references.asked = undefined;
});

describe('Used in', () => {
  it('lists the references by name, each on a dashboard linked to it, without the dashboard', () => {
    render(
      <SharedFormulaUsageList
        usage={used}
        isLoading={false}
        dashboardHref={(oid) => `https://host/dash/${oid}`}
      />,
    );

    expect(screen.getByText('Revenue by brand')).toBeInTheDocument();
    expect(screen.queryByText(/in Q3 review/)).toBeNull();
    expect(screen.getAllByRole('link', { name: /open q3 review/i })[0]).toHaveAttribute(
      'href',
      'https://host/dash/d1',
    );
  });

  it('opens no tooltip on a row, by pointer or keyboard', async () => {
    const user = userEvent.setup();
    render(
      <SharedFormulaUsageList
        usage={used}
        isLoading={false}
        dashboardHref={(oid) => `https://host/dash/${oid}`}
      />,
    );

    await user.hover(screen.getByText('AOV trend'));
    await user.tab();
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('slides a name its row cuts while the pointer is on the row, and only then', async () => {
    const user = userEvent.setup();
    render(<SharedFormulaUsageList usage={used} isLoading={false} />);
    const name = screen.getByText('AOV trend');
    const fits = screen.getByText('Q3 review');
    // The row cuts this name by 40px; the others fit.
    const scroll = vi
      .spyOn(HTMLElement.prototype, 'scrollWidth', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return this === name ? 140 : 0;
      });
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100);

    await user.hover(fits);
    expect(fits.firstElementChild).toBeNull();
    await user.hover(name);
    expect(name.firstElementChild).toHaveTextContent('AOV trend');
    await user.unhover(name);
    expect(name.firstElementChild).toBeNull();
    scroll.mockRestore();
    vi.restoreAllMocks();
  });

  it('gives a cut name a way to read it whole without motion, focusable when its row has no link', () => {
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.hasAttribute('data-usage-name') && this.textContent === 'AOV trend' ? 140 : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100);
    const { unmount } = render(<SharedFormulaUsageList usage={used} isLoading={false} />);

    expect(screen.getByText('AOV trend')).toHaveAttribute('title', 'AOV trend');
    expect(screen.getByText('AOV trend')).toHaveAttribute('tabindex', '0');
    // It fits: nothing to show by focus.
    expect(screen.getByText('Revenue by brand')).not.toHaveAttribute('tabindex');

    unmount();
    render(
      <SharedFormulaUsageList
        usage={used}
        isLoading={false}
        dashboardHref={(oid) => `https://host/dash/${oid}`}
      />,
    );
    // The row's link takes the focus, and the row shows the name whole while it has it.
    expect(screen.getByText('AOV trend')).not.toHaveAttribute('tabindex');
    vi.restoreAllMocks();
  });

  it('puts every reference in one list sorted by kind, an icon naming each kind, with no headings', () => {
    // The instance's answer, its kinds in another order than the list's.
    const usage = normalizeUsage([
      {
        formulaId: 'f1',
        usedByAlerts: [{ _id: 'a1', name: 'Revenue alert' }],
        usedByWidgets: [{ title: 'Net revenue', dashboardid: 'd1', dashboardTitle: 'Sales' }],
        usedByFormulas: ['Margin %'],
        usedByDashboards: [
          { dashboardid: 'd1', dashboardTitle: 'Sales' },
          { dashboardid: 'd2', dashboardTitle: 'Ops' },
        ],
      },
    ]);
    const { container } = render(<SharedFormulaUsageList usage={usage} isLoading={false} />);

    expect(screen.getAllByRole('img').map((icon) => icon.getAttribute('aria-label'))).toEqual([
      'Dashboard',
      'Dashboard',
      'Widget',
      'Shared formula',
      'Alert',
    ]);
    expect(container.textContent).toBe('SalesOpsNet revenueMargin %Revenue alert');
    expect(screen.queryByText('Dashboards')).toBeNull();
    expect(screen.queryByText('Widgets')).toBeNull();
    expect(screen.queryByText('2')).toBeNull();
  });

  it('lists the first places up to its limit, then Show all N lists the rest', async () => {
    const user = userEvent.setup();
    const usage = normalizeUsage([
      {
        formulaId: 'f1',
        usedByWidgets: [
          { title: 'Net revenue', dashboardid: 'd1', dashboardTitle: 'Sales' },
          { title: 'Margin trend', dashboardid: 'd1', dashboardTitle: 'Sales' },
        ],
        usedByFormulas: ['Margin %'],
        usedByDashboards: [
          { dashboardid: 'd1', dashboardTitle: 'Sales' },
          { dashboardid: 'd2', dashboardTitle: 'Ops' },
        ],
      },
    ]);
    render(<SharedFormulaUsageList usage={usage} isLoading={false} limit={3} />);

    // In the kinds' order: the two dashboards and the first widget.
    expect(screen.getAllByRole('img').map((icon) => icon.getAttribute('aria-label'))).toEqual([
      'Dashboard',
      'Dashboard',
      'Widget',
    ]);
    expect(screen.queryByText('Margin trend')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Show all 5' }));

    expect(screen.getByText('Margin trend')).toBeInTheDocument();
    expect(screen.getByText('Margin %')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Show all/ })).toBeNull();
  });

  it('lists every place in a list that scrolls past maxRows rows, in place of a limit', () => {
    render(<SharedFormulaUsageList usage={used} isLoading={false} limit={1} maxRows={2} />);

    const list = screen.getByRole('group', { name: 'Used in' });
    // Every place, inside the list: none waits behind a Show all.
    ['Q3 review', 'Revenue by brand', 'AOV trend'].forEach((name) =>
      expect(within(list).getByText(name)).toBeInTheDocument(),
    );
    expect(list).toHaveStyle({ maxHeight: '60px', overflowY: 'auto' });
    expect(screen.queryByRole('button', { name: /Show all/ })).toBeNull();
  });

  it('shows no Show all when the places fit its limit', () => {
    render(<SharedFormulaUsageList usage={used} isLoading={false} limit={3} />);

    expect(screen.getByText('AOV trend')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Show all/ })).toBeNull();
  });

  describe('Show all and the focus', () => {
    const fourPlaces = normalizeUsage([
      {
        formulaId: 'f1',
        usedByWidgets: [{ title: 'Net revenue', dashboardid: 'd1', dashboardTitle: 'Sales' }],
        usedByFormulas: ['Margin %'],
        usedByDashboards: [
          { dashboardid: 'd1', dashboardTitle: 'Sales' },
          { dashboardid: 'd2', dashboardTitle: 'Ops' },
        ],
      },
    ]);

    it('moves a focus on Show all to the list it opens, as the button goes', async () => {
      const user = userEvent.setup();
      render(<SharedFormulaUsageList usage={fourPlaces} isLoading={false} limit={3} />);

      screen.getByRole('button', { name: 'Show all 4' }).focus();
      await user.keyboard('{Enter}');

      expect(screen.getByRole('group', { name: 'Used in' })).toHaveFocus();
    });

    it('takes no focus when the button had none, as after a press in Safari', () => {
      render(<SharedFormulaUsageList usage={fourPlaces} isLoading={false} limit={3} />);

      fireEvent.click(screen.getByRole('button', { name: 'Show all 4' }));

      expect(screen.getByText('Margin %')).toBeInTheDocument();
      expect(screen.getByRole('group', { name: 'Used in' })).not.toHaveFocus();
    });
  });

  it('shows a spinner while the references load', () => {
    render(<SharedFormulaUsageList usage={unused} isLoading />);

    expect(screen.getByRole('status', { name: 'Loading references' })).toBeInTheDocument();
  });

  it('says when the references could not be read, and when there are none', () => {
    const { rerender } = render(
      <SharedFormulaUsageList usage={{ total: 0, unknown: true, groups: [] }} isLoading={false} />,
    );
    expect(screen.getByText('Could not load what references this formula.')).toBeInTheDocument();

    rerender(<SharedFormulaUsageList usage={unused} isLoading={false} />);
    expect(screen.getByText(/Not used yet/)).toBeInTheDocument();
  });

  it('lists a place the instance names none of as Untitled', () => {
    const unnamed: FormulaUsage = {
      total: 1,
      unknown: false,
      groups: [{ key: 'widgets', items: [{ name: '', where: 'Sales' }] }],
    };
    render(<SharedFormulaUsageList usage={unnamed} isLoading={false} />);

    expect(screen.getByText('Untitled')).toBeInTheDocument();
  });
});

describe('Delete', () => {
  const formula = { oid: 'f1', name: 'Returning customer share' };
  // An error as sdk-rest-client throws it: its own text, its key, and the server's reason beside them.
  class RequestError extends AbstractTranslatableError {
    constructor(key: string, text: string, interpolationOptions: Record<string, string> = {}) {
      super('sdkRestClient', { key, interpolationOptions }, (() => text) as unknown as TFunction);
    }
  }
  const requestError = (status: string, errorMessage = '') =>
    new RequestError(
      'errors.responseError',
      `[request-error] Request failed with status ${status}.`,
      {
        status,
        errorMessage,
      },
    );
  const renderDialog = (props: Partial<React.ComponentProps<typeof SharedFormulaDeleteDialog>>) => {
    const handlers = { onDelete: vi.fn(), onClose: vi.fn() };
    render(<SharedFormulaDeleteDialog formula={formula} {...handlers} {...props} />);
    return { ...handlers, ...props, user: userEvent.setup() };
  };

  it('confirms the delete of a formula nothing uses, starting on Cancel, then closes', async () => {
    const { onDelete, onClose, user } = renderDialog({});

    expect(references.asked).toBe('f1');
    expect(screen.getByRole('alertdialog', { name: 'Delete shared formula' })).toBeInTheDocument();
    expect(screen.getByText(/will be removed from the library/)).toBeInTheDocument();
    expect(screen.getByText(/Not used by any dashboard/)).toBeInTheDocument();
    // Enter never deletes: the keyboard starts on the safe choice.
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    expect(onDelete).toHaveBeenCalledWith(formula);
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('deletes a formula in use too, saying each place that uses it keeps a copy', async () => {
    references.usage = used;
    const { onDelete, user } = renderDialog({});

    expect(screen.getByText(/will be removed from the library/)).toBeInTheDocument();
    expect(
      screen.getByText(
        'It is used in 2 widgets and 1 dashboard. Each of them will keep a copy of its current definition and will no longer receive updates from this formula.',
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('lets the delete go ahead when where it is used could not be checked', () => {
    references.usage = { total: 0, unknown: true, groups: [] };
    renderDialog({});

    expect(screen.getByText(/Where it is used could not be checked/)).toBeInTheDocument();
    expect(screen.queryByText(/Not used by any dashboard/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeEnabled();
  });

  it('says it is checking while the usage loads, with Delete inactive', () => {
    references.isLoading = true;
    renderDialog({});

    // What is removed is known at once; only the note waits, in a box as tall as the note.
    expect(screen.getByText(/will be removed from the library/)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Checking where it is used…');
    expect(screen.getByText('Checking where it is used…')).toHaveStyle({ minHeight: '74px' });
    expect(screen.queryByText(/Not used by any dashboard/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled();
  });

  it('reads the result of the check out: the note replaces the check in the same live region', () => {
    references.isLoading = true;
    const { rerender } = render(
      <SharedFormulaDeleteDialog formula={formula} onDelete={vi.fn()} onClose={vi.fn()} />,
    );
    const region = screen.getByRole('status');

    references.isLoading = false;
    references.usage = used;
    rerender(<SharedFormulaDeleteDialog formula={formula} onDelete={vi.fn()} onClose={vi.fn()} />);

    expect(screen.getByRole('status')).toBe(region);
    expect(region).toHaveTextContent(/It is used in 2 widgets and 1 dashboard\./);
  });

  it('keeps the note three lines high, so the dialog does not change size when it arrives', () => {
    renderDialog({});

    // The short "not used" note leaves the rest of its place empty.
    const note = screen.getByText(/Not used by any dashboard/);
    expect(note.parentElement).toHaveStyle({ minHeight: '74px' });
  });

  it('says the usage its host has already loaded, without loading it again', () => {
    references.usage = unused;
    render(
      <DeleteDialog
        formula={formula}
        usage={used}
        isLoading={false}
        onDelete={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(references.asked).toBeUndefined();
    expect(screen.getByText(/It is used in 2 widgets and 1 dashboard\./)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeEnabled();
  });

  it('stays while the delete is in flight: Escape, the grey, ✕ and Cancel do nothing', async () => {
    let answer = () => {};
    const { onClose, user } = renderDialog({
      onDelete: vi.fn(
        () =>
          new Promise<void>((resolve) => {
            answer = resolve;
          }),
      ),
    });
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    const scrim = screen.getByRole('alertdialog').parentElement;
    if (!scrim) throw new Error('expected the grey layer under the dialog');
    await user.pointer({ keys: '[MouseLeft]', target: scrim });

    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Deleting…' })).toBeDisabled();
    act(() => answer());
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it("says the server's reason when the delete fails, and keeps Delete to try again", async () => {
    const changed =
      'The formula was changed while it was being deleted. Review it and delete again.';
    const { onClose, user } = renderDialog({
      onDelete: vi.fn().mockRejectedValue(requestError('409', changed)),
    });

    await user.click(screen.getByRole('button', { name: 'Delete' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(changed);
    expect(ruleValues(alert, 'border')).toContainEqual(expect.stringContaining(T.negativeBorder));
    expect(screen.getByRole('button', { name: 'Delete' })).toBeEnabled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('says a generic line when the server gives no reason, and the host its own', async () => {
    const onDelete = vi
      .fn()
      .mockRejectedValueOnce(requestError('502'))
      .mockRejectedValueOnce(new Error('Not allowed.'));
    const { user } = renderDialog({ onDelete });

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The formula could not be deleted. Try again.',
    );

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Not allowed.'));
  });

  it('keeps the text of a Compose SDK error that is not a failed response: access denied, an expired session', async () => {
    const denied =
      '[request-error] Access denied (403). You do not have permission to perform this request.';
    const expired = '[request-error] Session has expired. Re-authentication is required.';
    const onDelete = vi
      .fn()
      .mockRejectedValueOnce(new RequestError('errors.forbidden', denied, { status: '403' }))
      .mockRejectedValueOnce(new RequestError('errors.sessionExpired', expired));
    const { user } = renderDialog({ onDelete });

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(denied);

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(expired));
  });

  it("says a Compose SDK error's own text in the editor's language where its package has one", async () => {
    class GoneError extends AbstractTranslatableError {
      constructor() {
        // The class's own translator: no stand-in to cast.
        super('formulaEditorTest', { key: 'errors.gone' });
      }
    }
    // The text a language has for the error's key, as a package or a host's translations add it.
    i18nextInstance.addResourceBundle('en-US', 'formulaEditorTest', {
      errors: { gone: 'Gone, as the language says it.' },
    });
    try {
      const { user } = renderDialog({ onDelete: vi.fn().mockRejectedValue(new GoneError()) });
      await user.click(screen.getByRole('button', { name: 'Delete' }));
      expect(await screen.findByRole('alert')).toHaveTextContent('Gone, as the language says it.');
    } finally {
      i18nextInstance.removeResourceBundle('en-US', 'formulaEditorTest');
    }
  });

  it('keeps Tab inside the dialog', async () => {
    const { user } = renderDialog({});

    await user.tab();
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveFocus();
  });

  it('brings a lost focus back into the dialog on Tab, as after Delete turns inactive', async () => {
    render(
      <>
        <button type="button">Under the scrim</button>
        <SharedFormulaDeleteDialog formula={formula} onDelete={vi.fn()} onClose={vi.fn()} />
      </>,
    );
    const user = userEvent.setup();
    act(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
    expect(document.body).toHaveFocus();

    await user.tab();

    expect(screen.getByRole('alertdialog').contains(document.activeElement)).toBe(true);
  });

  it('closes on Escape and on a press on the grey layer, not on a press inside', async () => {
    const { onClose, user } = renderDialog({});

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(screen.getByText(/will be removed from the library/));
    expect(onClose).toHaveBeenCalledTimes(1);

    const layer = screen.getByRole('alertdialog').parentElement;
    if (!layer) throw new Error('expected the grey layer under the dialog');
    await user.click(layer);
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
