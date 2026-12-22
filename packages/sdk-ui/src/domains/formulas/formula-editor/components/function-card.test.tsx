import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { i18nextInstance } from '@/infra/translation/initialize-i18n';
import { PACKAGE_NAMESPACE } from '@/infra/translation/resources';

import { ruleValues } from '../__test-helpers__/style-rules';
import { SYNTAX_STYLE } from '../engine/codemirror/jaql-language';
import type { FunctionEntry } from '../types';
import { FunctionCard } from './function-card';

const min: FunctionEntry = {
  name: 'MIN',
  displayName: 'Minimum',
  group: 'statistical',
  signatures: [
    { params: '([numeric field])', description: 'Returns the smallest number.' },
    {
      params: '([date field])',
      description: 'Returns the earliest date.',
      example: 'MIN([Date])',
    },
    {
      params: '([group by field], aggregation)',
      description: 'Returns the smallest aggregation of a group.',
    },
  ],
  description: 'Returns the minimum.',
  example: 'MIN([Revenue])',
};

const rank: FunctionEntry = {
  name: 'RANK',
  displayName: 'Rank',
  group: 'statistical',
  signatures: [
    { params: '(aggregation, "ASC/DESC", "rank type")' },
    {
      params: '(aggregation, "ASC/DESC", "rank type", [group by field 1], [group by field 2], …)',
    },
  ],
  description: 'Returns the rank of a value in a list of values.',
  example: 'RANK(SUM([Cost]), "ASC", "1224")',
};

const contribution: FunctionEntry = {
  name: 'CONTRIBUTION',
  displayName: 'Contribution',
  group: 'statistical',
  signatures: [{ params: '(aggregation)' }],
  description: 'Calculates the percentage of total.',
  example: 'CONTRIBUTION(SUM([Revenue]))',
};

const signature = () => screen.getByTestId('csdk-function-card-signature').textContent;

describe('FunctionCard', () => {
  it('shows a function with one form as a call, with no pager', () => {
    render(<FunctionCard entry={contribution} />);

    expect(signature()).toBe('CONTRIBUTION(aggregation)');
    expect(screen.getByText('Calculates the percentage of total.')).toBeInTheDocument();
    expect(screen.getByText('Example')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next form' })).not.toBeInTheDocument();
    expect(screen.queryByText('Description')).not.toBeInTheDocument();
  });

  it('draws a field as the chip it becomes, and an aggregation by name in a function’s colour', () => {
    render(<FunctionCard entry={min} form={2} />);

    expect(screen.getByText('group by field').closest('[data-formula-field]')).not.toBeNull();
    const aggregation = screen.getByText('aggregation');
    expect(aggregation.closest('[data-formula-field]')).toBeNull();
    expect(aggregation).toHaveStyle({ fontStyle: 'italic' });
    expect(ruleValues(aggregation, 'color')).toContain(SYNTAX_STYLE.fn.color);
  });

  it('draws an expression in a function’s colour, whatever the example passes there', () => {
    const concat: FunctionEntry = {
      name: 'CONCAT',
      displayName: 'Concat',
      group: 'text',
      signatures: [{ params: '(expression 1, expression 2, …)' }],
      description: 'Merges two or more separate expressions into one unified expression.',
      example: "CONCAT([First], ' ', [Last])",
    };
    render(<FunctionCard entry={concat} />);

    for (const name of ['expression 1', 'expression 2']) {
      expect(ruleValues(screen.getByText(name), 'color')).toContain(SYNTAX_STYLE.fn.color);
    }
  });

  it('names a value for what it is, in the colour of the value the example passes there', () => {
    const tdist: FunctionEntry = {
      name: 'TDIST',
      displayName: 'T Distribution',
      group: 'statistical',
      signatures: [{ params: '(aggregation, degrees of freedom, cumulative)' }],
      description: "Returns the student's T-distribution for a given value.",
      example: 'TDIST(SUM([Revenue]), 3, TRUE)',
    };
    render(<FunctionCard entry={tdist} />);

    expect(signature()).toBe('TDIST(aggregation, degrees of freedom, cumulative)');
    expect(ruleValues(screen.getByText('degrees of freedom'), 'color')).toContain(
      SYNTAX_STYLE.number.color,
    );
    expect(ruleValues(screen.getByText('cumulative'), 'color')).toContain(
      SYNTAX_STYLE.boolean.color,
    );
  });

  it('writes a text value in its quotes, a call the form needs as the formula writes it', () => {
    const pastDay: FunctionEntry = {
      name: 'PASTDAY',
      displayName: 'Past Day',
      group: 'datetime',
      signatures: [{ params: '(MAX([date field]))' }],
      description: 'Returns the date one day back.',
      example: 'PASTDAY(MAX([Date]))',
    };
    const { unmount } = render(<FunctionCard entry={pastDay} />);
    expect(signature()).toBe('PASTDAY(MAX([date field]))');
    unmount();

    // A form with no example of its own: the quotes alone say it takes text.
    render(<FunctionCard entry={rank} form={1} />);
    expect(signature()).toBe(
      'RANK(aggregation, "ASC/DESC", "rank type", [group by field 1], [group by field 2], …)',
    );
    expect(ruleValues(screen.getByText('"ASC/DESC"'), 'color')).toContain(
      SYNTAX_STYLE.string.color,
    );
  });

  it('shows one form in full, with a pager to the others', async () => {
    const user = userEvent.setup();
    render(<FunctionCard entry={min} />);

    expect(screen.getByText('Minimum')).toBeInTheDocument();
    expect(signature()).toBe('MIN([numeric field])');
    expect(screen.getByText('1 of 3')).toBeInTheDocument();
    expect(screen.getByText('Returns the smallest number.')).toBeInTheDocument();
    // The function's own example calls this form.
    expect(screen.getByText('Revenue')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Previous form' }));

    expect(signature()).toBe('MIN([group by field], aggregation)');
    expect(screen.getByText('3 of 3')).toBeInTheDocument();
    expect(screen.getByText('Returns the smallest aggregation of a group.')).toBeInTheDocument();
    // No example of its own, and the function's calls another form.
    expect(screen.queryByText('Example')).not.toBeInTheDocument();
  });

  it('lets a press on its text start a selection, while the pager keeps the formula’s focus', () => {
    render(<FunctionCard entry={min} activeArg={0} />);
    // `fireEvent` answers false for a press the card cancelled, which selects nothing and moves no
    // focus.
    const pressed = (element: Element) => fireEvent.mouseDown(element);

    // The name, the call, what it does and the example: text to select and copy.
    expect(pressed(screen.getByText('Minimum'))).toBe(true);
    expect(pressed(screen.getByTestId('csdk-function-card-signature'))).toBe(true);
    expect(pressed(screen.getByText('Returns the smallest number.'))).toBe(true);
    expect(pressed(screen.getByText('Revenue'))).toBe(true);
    // The pager is a control: a click on it, the form count included, keeps the caret in the formula.
    expect(pressed(screen.getByRole('button', { name: 'Next form' }))).toBe(false);
    expect(pressed(screen.getByText('1 of 3'))).toBe(false);
    // So does a right click: the menu, with Copy, opens on the card the formula keeps up.
    expect(fireEvent.mouseDown(screen.getByText('Revenue'), { button: 2 })).toBe(false);
  });

  it('pages through the forms, round from the last to the first', async () => {
    const user = userEvent.setup();
    render(<FunctionCard entry={min} form={1} />);

    expect(signature()).toBe('MIN([date field])');
    expect(screen.getByText('Date')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next form' }));
    expect(screen.getByText('3 of 3')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next form' }));
    expect(screen.getByText('1 of 3')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Previous form' }));
    expect(screen.getByText('3 of 3')).toBeInTheDocument();
  });

  it('leaves the full name out while a call is typed, unless the pager needs its row', () => {
    const { rerender } = render(<FunctionCard entry={contribution} activeArg={0} />);
    // Only the call's name and the example's: no full name over the call.
    expect(screen.getAllByText('CONTRIBUTION')).toHaveLength(2);
    expect(screen.queryByText('Contribution')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next form' })).not.toBeInTheDocument();

    rerender(<FunctionCard entry={min} activeArg={0} />);
    expect(screen.getByText('Minimum')).toBeInTheDocument();
    expect(screen.getByText('1 of 3')).toBeInTheDocument();
  });

  it('shows a function that means nothing outside a scope inside one, its own argument lit', () => {
    const prev: FunctionEntry = {
      name: 'PREV',
      displayName: 'Prev',
      group: 'datetime',
      signatures: [{ params: '([date field], N)' }],
      description: 'Returns the member N periods back.',
      example: '(SUM([Revenue]), PREV([Months in Date], 2))',
      scopeOnly: true,
    };
    render(<FunctionCard entry={prev} activeArg={1} />);

    expect(signature()).toBe('(aggregation, PREV([date field], N))');
    expect(Array.from(document.querySelectorAll('[data-lit]'), (el) => el.textContent)).toEqual([
      'N',
    ]);
  });

  it('draws CASE a clause a line, its placeholders by name', () => {
    const caseEntry: FunctionEntry = {
      name: 'CASE',
      displayName: 'CASE',
      group: 'other',
      signatures: [{ params: ' WHEN condition THEN result WHEN … ELSE result END' }],
      description: 'Returns the result of the first condition that is true.',
    };
    render(<FunctionCard entry={caseEntry} />);
    // A clause a line, as CASE is written.
    expect(signature()).toBe('CASE WHEN condition THEN result\nWHEN …\nELSE result\nEND');
    expect(screen.getByText('condition')).toHaveStyle({ fontStyle: 'italic' });
  });

  it('starts a CASE example’s WHEN and ELSE on new lines, but not those inside a text value', () => {
    const caseEntry: FunctionEntry = {
      name: 'CASE',
      displayName: 'CASE',
      group: 'other',
      signatures: [{ params: ' WHEN condition THEN result END' }],
      description: 'Returns the result of the first condition that is true.',
      example: `CASE WHEN [Status] = 'A WHEN B' THEN 1 WHEN [Status] = "OR ELSE" THEN 2 ELSE 0 END`,
    };
    render(<FunctionCard entry={caseEntry} />);

    const example = screen.getByText('Example').parentElement?.textContent ?? '';
    expect(example).toContain(`'A WHEN B' THEN 1\nWHEN`);
    expect(example).toContain(`"OR ELSE" THEN 2\nELSE 0`);
    expect(example).not.toContain('A\nWHEN');
    expect(example).not.toContain('OR\nELSE');
  });

  it('keeps a text value whole when it escapes a quote', () => {
    const caseEntry: FunctionEntry = {
      name: 'CASE',
      displayName: 'CASE',
      group: 'other',
      signatures: [{ params: ' WHEN condition THEN result END' }],
      description: 'Returns the result of the first condition that is true.',
      example: 'CASE WHEN [Status] = "say \\" WHEN" THEN 1 ELSE 0 END',
    };
    render(<FunctionCard entry={caseEntry} />);

    const example = screen.getByText('Example').parentElement?.textContent ?? '';
    expect(example).toContain('"say \\" WHEN" THEN 1\nELSE 0');
  });

  it('keeps a field name whole when it holds WHEN or ELSE', () => {
    const caseEntry: FunctionEntry = {
      name: 'CASE',
      displayName: 'CASE',
      group: 'other',
      signatures: [{ params: ' WHEN condition THEN result END' }],
      description: 'Returns the result of the first condition that is true.',
      example: 'CASE WHEN [A WHEN B] > 0 THEN 1 ELSE 0 END',
    };
    render(<FunctionCard entry={caseEntry} />);

    const example = screen.getByText('Example').parentElement?.textContent ?? '';
    expect(example).toContain('CASE WHEN [A WHEN B] > 0 THEN 1\nELSE 0');
  });

  it('lights what to type after a filled argument — the comma, or the closing bracket — instead', () => {
    const { container, rerender } = render(<FunctionCard entry={min} form={2} activeArg={0} />);
    expect(container.querySelectorAll('[data-lit]')).toHaveLength(1);
    expect(container.querySelector('[data-lit-comma]')).toBeNull();

    rerender(<FunctionCard entry={min} form={2} activeArg={0} argFilled />);
    expect(container.querySelector('[data-lit]')).toBeNull();
    expect(container.querySelector('[data-lit-comma]')?.textContent).toBe(',');

    // The comma is written already: nothing to light.
    rerender(<FunctionCard entry={min} form={2} activeArg={0} argFilled commaTyped />);
    expect(container.querySelector('[data-lit]')).toBeNull();
    expect(container.querySelector('[data-lit-comma]')).toBeNull();

    // After the last argument, the closing bracket is next.
    rerender(<FunctionCard entry={min} form={2} activeArg={1} argFilled />);
    expect(container.querySelector('[data-lit]')).toBeNull();
    expect(container.querySelector('[data-lit-comma]')?.textContent).toBe(')');

    // Unless it is written already.
    rerender(<FunctionCard entry={min} form={2} activeArg={1} argFilled closed />);
    expect(container.querySelector('[data-lit-comma]')).toBeNull();
  });

  it('lights the argument being typed, a `…` part for any past the last', () => {
    // The lit argument's text, across the runs it is coloured in.
    const lit = () => Array.from(document.querySelectorAll('[data-lit]'), (el) => el.textContent);
    const { rerender } = render(<FunctionCard entry={rank} activeArg={1} />);
    expect(lit()).toEqual(['"ASC/DESC"']);

    rerender(<FunctionCard key="second" entry={rank} form={1} activeArg={4} />);
    expect(lit()).toEqual(['[group by field 2]']);

    rerender(<FunctionCard key="second" entry={rank} form={1} activeArg={7} />);
    expect(lit()).toEqual(['…']);
  });

  it('names the arguments in the user’s language, keeping the formula and each colour', async () => {
    i18nextInstance.addResourceBundle('xx-TEST', PACKAGE_NAMESPACE, {
      formulaEditor: {
        functions: {
          args: { aggregation: 'Aggregation', rankType: 'Rangtyp', groupByField: 'Gruppenfeld' },
        },
      },
    });
    await i18nextInstance.changeLanguage('xx-TEST');
    try {
      render(<FunctionCard entry={rank} form={1} />);

      expect(signature()).toBe(
        'RANK(Aggregation, "ASC/DESC", "Rangtyp", [Gruppenfeld 1], [Gruppenfeld 2], …)',
      );
      expect(ruleValues(screen.getByText('Aggregation'), 'color')).toContain(SYNTAX_STYLE.fn.color);
      expect(ruleValues(screen.getByText('"Rangtyp"'), 'color')).toContain(
        SYNTAX_STYLE.string.color,
      );
    } finally {
      await i18nextInstance.changeLanguage('en-US');
    }
  });
});
