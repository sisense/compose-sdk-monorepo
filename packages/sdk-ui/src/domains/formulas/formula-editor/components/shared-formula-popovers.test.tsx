import { AbstractTranslatableError, type TFunction } from '@sisense/sdk-common';
import { act, render, screen, waitFor, within } from '@testing-library/react';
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

  it('groups the references — each dashboard with its widgets, then the alerts, then the formulas — an icon naming each kind, with no headings', () => {
    // The instance's answer, its kinds and dashboards in another order than the list's.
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
      'Alert',
      'Shared formula',
    ]);
    expect(container.textContent).toBe('OpsSalesNet revenueRevenue alertMargin %');
    // Named for a screen reader only: no group has a heading on screen.
    expect(screen.getAllByRole('group').map((group) => group.getAttribute('aria-label'))).toEqual([
      'Ops',
      'Sales',
      'Alerts',
      'Shared formulas',
    ]);
    expect(screen.queryByText('Alerts')).toBeNull();
    expect(screen.queryByText('Shared formulas')).toBeNull();
  });

  it('lists each widget under its own dashboard, not indented, so widgets of one name tell apart', () => {
    const usage = normalizeUsage([
      {
        formulaId: 'f1',
        usedByWidgets: [
          { title: 'Revenue', oid: 'w1', dashboardid: 'd2', dashboardTitle: 'Ops' },
          { title: 'Revenue', oid: 'w2', dashboardid: 'd1', dashboardTitle: 'Sales' },
          { oid: 'w3', dashboardid: 'd2', dashboardTitle: 'Ops' },
        ],
        usedByDashboards: [
          { dashboardid: 'd1', dashboardTitle: 'Sales' },
          { dashboardid: 'd2', dashboardTitle: 'Ops' },
        ],
      },
    ]);
    const { container } = render(<SharedFormulaUsageList usage={usage} isLoading={false} />);

    // Each dashboard's row heads its group, its widgets right under it, by name, untitled last.
    expect(container.textContent).toBe('OpsRevenue(No title)SalesRevenue');
    const sales = screen.getByRole('group', { name: 'Sales' });
    expect(
      within(sales)
        .getAllByRole('img')
        .map((icon) => icon.getAttribute('aria-label')),
    ).toEqual(['Dashboard', 'Widget']);
    const ops = screen.getByRole('group', { name: 'Ops' });
    expect(
      within(ops)
        .getAllByText(/Revenue|\(No title\)/)
        .map((row) => row.textContent),
    ).toEqual(['Revenue', '(No title)']);
  });

  it("heads a widget whose dashboard has no row of its own with its dashboard's row, and lists one with no dashboard after the dashboards", () => {
    const usage: FormulaUsage = {
      total: 4,
      unknown: false,
      groups: [
        { key: 'dashboards', items: [{ name: 'Sales', dashboardOid: 'd1' }] },
        {
          key: 'widgets',
          items: [
            { name: 'Elsewhere', where: 'Ops', dashboardOid: 'd9' },
            { name: 'Net revenue', where: 'Sales', dashboardOid: 'd1' },
            { name: 'Nowhere' },
          ],
        },
        { key: 'alerts', items: [{ name: 'Revenue alert' }] },
      ],
    };
    const { container } = render(
      <SharedFormulaUsageList
        usage={usage}
        isLoading={false}
        dashboardHref={(oid) => `https://host/dash/${oid}`}
      />,
    );

    expect(container.textContent).toBe('OpsElsewhereSalesNet revenueNowhereRevenue alert');
    expect(
      within(screen.getByRole('group', { name: 'Ops' })).getAllByRole('link')[0],
    ).toHaveAttribute('href', 'https://host/dash/d9');
    // A run of widgets with no dashboard has no name to give a screen reader: it is no group.
    expect(screen.getAllByRole('group').map((group) => group.getAttribute('aria-label'))).toEqual([
      'Ops',
      'Sales',
      'Alerts',
    ]);
  });

  it('heads a widget named like its dashboard with that dashboard, when the answer leaves the dashboard out', () => {
    const usage = normalizeUsage([
      {
        formulaId: 'f1',
        usedByWidgets: [{ title: 'Sales', oid: 'w1', dashboardid: 'd9', dashboardTitle: 'Sales' }],
        usedByDashboards: [],
      },
    ]);
    const { container } = render(<SharedFormulaUsageList usage={usage} isLoading={false} />);

    expect(container.textContent).toBe('SalesSales');
    expect(screen.getByRole('group', { name: 'Sales' })).toBeInTheDocument();
  });

  it('keeps each row, and the focus on its link, when a place comes in above it', () => {
    const href = (oid: string) => `https://host/dash/${oid}`;
    const { rerender } = render(
      <SharedFormulaUsageList usage={used} isLoading={false} dashboardHref={href} />,
    );
    // The dashboard's link, then AOV trend's, then Revenue by brand's.
    const link = screen.getAllByRole('link', { name: /open q3 review/i })[2];
    link.focus();

    const more: FormulaUsage = {
      ...used,
      groups: used.groups.map((group) =>
        group.key === 'widgets'
          ? {
              ...group,
              items: [
                ...group.items,
                { name: 'Margin trend', where: 'Q3 review', dashboardOid: 'd1' },
              ],
            }
          : group,
      ),
    };
    rerender(<SharedFormulaUsageList usage={more} isLoading={false} dashboardHref={href} />);

    // Margin trend sorts in above Revenue by brand, whose row, link and focus stay.
    expect(screen.getByText('Margin trend')).toBeInTheDocument();
    expect(link).toHaveFocus();
  });

  it('sets each group after the first apart with a line lighter than the panel rules, set in to the icons', () => {
    const usage: FormulaUsage = {
      ...used,
      groups: [...used.groups, { key: 'alerts', items: [{ name: 'Revenue alert' }] }],
    };
    render(<SharedFormulaUsageList usage={usage} isLoading={false} />);
    // The line is each group's ::before, which jsdom cannot match: find its rule by the selector.
    const lineOf = (group: Element) =>
      Array.from(document.styleSheets)
        .flatMap((sheet) => Array.from(sheet.cssRules))
        .find(
          (rule): rule is CSSStyleRule =>
            rule instanceof CSSStyleRule &&
            rule.selectorText.endsWith('::before') &&
            group.matches(rule.selectorText.replace(/::before$/, '')),
        );

    const [first, second] = screen.getAllByRole('group');
    // No line above the first group.
    expect(lineOf(first)).toBeUndefined();
    const line = lineOf(second);
    expect(line?.style.getPropertyValue('background')).toBe(T.borderSubtle);
    expect(line?.style.getPropertyValue('height')).toBe('1px');
    expect([line?.style.getPropertyValue('left'), line?.style.getPropertyValue('right')]).toEqual([
      '14px',
      '14px',
    ]);
  });

  it('leaves out a kind with nothing in it, and its line with it', () => {
    const { container } = render(
      <SharedFormulaUsageList
        usage={{
          total: 2,
          unknown: false,
          groups: [
            { key: 'alerts', items: [{ name: 'Revenue alert' }] },
            { key: 'formulas', items: [{ name: 'Margin %' }] },
          ],
        }}
        isLoading={false}
      />,
    );

    expect(container.textContent).toBe('Revenue alertMargin %');
    expect(screen.getAllByRole('group').map((group) => group.getAttribute('aria-label'))).toEqual([
      'Alerts',
      'Shared formulas',
    ]);
  });

  it('sorts each group by name as the language in force does, numbers by value, a place with no title last', () => {
    const usage: FormulaUsage = {
      total: 4,
      unknown: false,
      groups: [
        {
          key: 'alerts',
          items: [{ name: 'Widget 10' }, { name: '' }, { name: 'Widget 2' }, { name: 'alpha' }],
        },
      ],
    };
    const { container } = render(<SharedFormulaUsageList usage={usage} isLoading={false} />);

    expect(container.textContent).toBe('alphaWidget 2Widget 10(No title)');
  });

  it('counts the formulas the viewer may not open on a quiet row at the end of the formulas, with nothing to open', () => {
    const { rerender } = render(
      <SharedFormulaUsageList
        usage={{
          total: 3,
          unknown: false,
          hiddenFormulas: 2,
          groups: [{ key: 'formulas', items: [{ name: 'Margin %' }] }],
        }}
        isLoading={false}
        dashboardHref={(oid) => `https://host/dash/${oid}`}
      />,
    );

    const formulas = screen.getByRole('group', { name: 'Shared formulas' });
    expect(formulas).toHaveTextContent("Margin %2 more you can't open");
    expect(within(formulas).queryByRole('link')).toBeNull();

    // Only formulas the viewer may not open: the group holds that row alone, and the list is not empty.
    rerender(
      <SharedFormulaUsageList
        usage={{ total: 1, unknown: false, hiddenFormulas: 1, groups: [] }}
        isLoading={false}
      />,
    );
    expect(screen.getByRole('group', { name: 'Shared formulas' })).toHaveTextContent(
      "1 more you can't open",
    );
    expect(screen.queryByText(/Not used yet/)).toBeNull();
  });

  it('counts the dashboards the viewer may not open on one quiet row, with no names and nothing to open', () => {
    render(
      <SharedFormulaUsageList
        usage={{
          total: 4,
          unknown: false,
          hiddenWidgets: 3,
          hiddenDashboards: 2,
          groups: [
            { key: 'dashboards', items: [{ name: 'Sales', dashboardOid: 'd1' }] },
            { key: 'widgets', items: [{ name: 'Revenue', where: 'Sales', dashboardOid: 'd1' }] },
          ],
        }}
        isLoading={false}
        dashboardHref={(oid) => `https://host/dash/${oid}`}
      />,
    );

    const hidden = screen.getByText("2 more dashboards you can't open");
    expect(hidden.closest('[role="group"]')).toHaveAttribute('aria-label', 'Dashboard');
    expect(within(hidden.closest('[role="group"]') as HTMLElement).queryByRole('link')).toBeNull();
    expect(screen.getAllByRole('link')).toHaveLength(2);
  });

  it('counts the alerts of other owners on a quiet row at the end of the alerts', () => {
    render(
      <SharedFormulaUsageList
        usage={{
          total: 3,
          unknown: false,
          hiddenAlerts: 2,
          groups: [{ key: 'alerts', items: [{ name: 'Revenue drop' }] }],
        }}
        isLoading={false}
      />,
    );

    const alerts = screen.getByRole('group', { name: 'Alerts' });
    expect(alerts).toHaveTextContent('Revenue drop');
    expect(alerts).toHaveTextContent("2 more alerts you can't open");
  });

  it('lists a formula used only in alerts of other owners, not as unused', () => {
    render(
      <SharedFormulaUsageList
        usage={{ total: 1, unknown: false, hiddenAlerts: 1, groups: [] }}
        isLoading={false}
      />,
    );

    expect(screen.getByText("1 more alert you can't open")).toBeInTheDocument();
    expect(screen.queryByText(/Not used yet/)).toBeNull();
  });

  it('lists a formula used only on dashboards the viewer may not open, not as unused', () => {
    render(
      <SharedFormulaUsageList
        usage={{ total: 1, unknown: false, hiddenWidgets: 1, hiddenDashboards: 1, groups: [] }}
        isLoading={false}
      />,
    );

    expect(screen.getByText("1 more dashboard you can't open")).toBeInTheDocument();
    expect(screen.queryByText(/Not used yet/)).toBeNull();
  });

  it('lists every place in a list that scrolls past maxRows rows', () => {
    render(<SharedFormulaUsageList usage={used} isLoading={false} maxRows={2} />);

    const list = screen.getByRole('group', { name: 'Used in' });
    ['Q3 review', 'Revenue by brand', 'AOV trend'].forEach((name) =>
      expect(within(list).getByText(name)).toBeInTheDocument(),
    );
    expect(list).toHaveStyle({ maxHeight: '60px', overflowY: 'auto' });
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

  it('lists a place the instance names none of as (No title), as Fusion lists it', () => {
    const unnamed: FormulaUsage = {
      total: 1,
      unknown: false,
      groups: [{ key: 'widgets', items: [{ name: '', where: 'Sales' }] }],
    };
    render(<SharedFormulaUsageList usage={unnamed} isLoading={false} />);

    expect(screen.getByText('(No title)')).toBeInTheDocument();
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
