import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { FunctionEntry } from '../types';
import { FunctionCard } from './function-card';

const min: FunctionEntry = {
  name: 'MIN',
  displayName: 'Minimum',
  group: 'statistical',
  signatures: [
    { params: '( <numeric field> )', description: 'Returns the smallest number.' },
    {
      params: '( <date field> )',
      description: 'Returns the earliest date.',
      example: 'MIN([Date])',
    },
    {
      params: '( <group by field>, <aggregation> )',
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
    { params: '( <aggregation>, [ASC/DESC], [Rank Type] )' },
    { params: '( <aggregation>, [ASC/DESC], [Rank Type], [<group by field 1>, …] )' },
  ],
  description: 'Returns the rank of a value in a list of values.',
  example: 'RANK(SUM([Cost]), "ASC", "1224")',
};

const contribution: FunctionEntry = {
  name: 'Contribution',
  displayName: 'Contribution',
  group: 'statistical',
  signatures: [{ params: '( <numeric field> )' }],
  description: 'Calculates the percentage of total.',
  example: 'Contribution(SUM([Revenue]))',
};

const signature = () => screen.getByTestId('function-card-signature').textContent;

describe('FunctionCard', () => {
  it('shows a function with one form as a call, with no pager', () => {
    render(<FunctionCard entry={contribution} />);

    expect(signature()).toBe('Contribution([numeric field])');
    expect(screen.getByText('Calculates the percentage of total.')).toBeInTheDocument();
    expect(screen.getByText('Example')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next form' })).not.toBeInTheDocument();
    expect(screen.queryByText('Description')).not.toBeInTheDocument();
  });

  it('draws each required argument as a chip under its name', () => {
    render(<FunctionCard entry={min} form={2} />);

    expect(screen.getByText('group by field')).toBeInTheDocument();
    expect(screen.getByText('aggregation')).toBeInTheDocument();
  });

  it('names the kind of value the example passes, in its colour, in place of the argument', () => {
    const round: FunctionEntry = {
      name: 'ROUND',
      displayName: 'Round',
      group: 'math',
      signatures: [{ params: '( <numeric value>, <num digits> )' }],
      description: 'Returns the number rounded to a specified number of digits.',
      example: 'ROUND(AVG([Revenue]), 2)',
    };
    render(<FunctionCard entry={round} />);

    // The first argument the example passes as a call: a chip. The second as a number.
    expect(signature()).toBe('ROUND([numeric value], number)');
  });

  it('names a TRUE or FALSE the example passes as `true or false`', () => {
    const tdist: FunctionEntry = {
      name: 'TDIST',
      displayName: 'T Distribution',
      group: 'statistical',
      signatures: [{ params: '( <aggregation>, <degrees_freedom>, <cumulative> )' }],
      description: "Returns the student's T-distribution for a given value.",
      example: 'TDIST(SUM([Revenue]), 3, TRUE)',
    };
    render(<FunctionCard entry={tdist} />);

    expect(signature()).toBe('TDIST([aggregation], number, true or false)');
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

    expect(signature()).toBe('MIN([group by field], [aggregation])');
    expect(screen.getByText('3 of 3')).toBeInTheDocument();
    expect(screen.getByText('Returns the smallest aggregation of a group.')).toBeInTheDocument();
    // No example of its own, and the function's calls another form.
    expect(screen.queryByText('Example')).not.toBeInTheDocument();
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
    expect(screen.getAllByText('Contribution')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Next form' })).not.toBeInTheDocument();

    rerender(<FunctionCard entry={min} activeArg={0} />);
    expect(screen.getByText('Minimum')).toBeInTheDocument();
    expect(screen.getByText('1 of 3')).toBeInTheDocument();
  });

  it('draws the argument after an optional one that brings its own comma on its own', () => {
    const rint: FunctionEntry = {
      name: 'RINT',
      displayName: 'Rint',
      group: 'other',
      signatures: [{ params: '( [<Ordering>,] <R expression>, <numeric value 1> )' }],
      description: 'Returns an integer result of an R expression.',
      example: 'RINT("args[[1]]", SUM([Cost]))',
    };
    render(<FunctionCard entry={rint} />);

    // Text under the argument's own name, in the quotes it is written in.
    expect(signature()).toBe('RINT([ordering,] "R expression", [numeric value 1])');
  });

  it('writes every argument the same way: names in lower case, optional ones without angles', () => {
    const prev: FunctionEntry = {
      name: 'PREV',
      displayName: 'Prev',
      group: 'datetime',
      signatures: [{ params: '( <Time Field>, [<N>] )' }],
      description: 'Returns the member N periods back.',
    };
    render(<FunctionCard entry={prev} />);
    expect(signature()).toBe('PREV([time field], [N])');
  });

  it('draws CASE’s placeholders as chips, a clause a line', () => {
    const caseEntry: FunctionEntry = {
      name: 'CASE',
      displayName: 'CASE',
      group: 'other',
      signatures: [{ params: ' WHEN <condition> THEN <result_expression> END' }],
      description: 'Returns the result expression of the first condition evaluated as true.',
    };
    render(<FunctionCard entry={caseEntry} />);
    // A clause a line, as CASE is written.
    expect(signature()).toBe('CASE WHEN [condition] THEN [result expression]\nEND');
  });

  it('starts a CASE example’s WHEN and ELSE on new lines, but not those inside a text value', () => {
    const caseEntry: FunctionEntry = {
      name: 'CASE',
      displayName: 'CASE',
      group: 'other',
      signatures: [{ params: ' WHEN <condition> THEN <result_expression> END' }],
      description: 'Returns the result expression of the first condition evaluated as true.',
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
      signatures: [{ params: ' WHEN <condition> THEN <result_expression> END' }],
      description: 'Returns the result expression of the first condition evaluated as true.',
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
      signatures: [{ params: ' WHEN <condition> THEN <result_expression> END' }],
      description: 'Returns the result expression of the first condition evaluated as true.',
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
    // The lit argument's text, across the runs its notation is coloured in.
    const lit = () => Array.from(document.querySelectorAll('[data-lit]'), (el) => el.textContent);
    const { rerender } = render(<FunctionCard entry={rank} activeArg={1} />);
    expect(lit()).toEqual(['[ASC/DESC]']);

    rerender(<FunctionCard key="second" entry={rank} form={1} activeArg={5} />);
    expect(lit()).toEqual(['[group by field 1, …]']);
  });
});
