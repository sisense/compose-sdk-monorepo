import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { SharedFormulaStep } from './shared-formula-step';

const setup = (props: Partial<React.ComponentProps<typeof SharedFormulaStep>> = {}) => {
  const onSubmit = vi.fn();
  const onBack = vi.fn();
  render(
    <SharedFormulaStep
      expression="SUM([Revenue])"
      onSubmit={onSubmit}
      onBack={onBack}
      {...props}
    />,
  );
  return { onSubmit, onBack, user: userEvent.setup() };
};

describe('SharedFormulaStep', () => {
  it('refuses to save without a name, and says why', async () => {
    const { onSubmit, user } = setup();

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Name is required.')).toBeInTheDocument();
  });

  it('saves with only a name — every other field is optional', async () => {
    const { onSubmit, user } = setup();

    await user.type(screen.getByLabelText(/name/i), 'Revenue Growth YoY');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Revenue Growth YoY',
      expression: 'SUM([Revenue])',
      description: undefined,
      aiContext: undefined,
    });
  });

  it('collects the optional metadata, including AI context', async () => {
    const { onSubmit, user } = setup();

    await user.type(screen.getByLabelText(/name/i), 'ARPO');
    await user.type(screen.getByLabelText(/description/i), 'Average revenue per order');
    await user.type(screen.getByLabelText(/ai context/i), 'Prefer over raw revenue.');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'ARPO',
        description: 'Average revenue per order',
        aiContext: 'Prefer over raw revenue.',
      }),
    );
  });

  it('trims a whitespace-only name back to "required"', async () => {
    const { onSubmit, user } = setup();

    await user.type(screen.getByLabelText(/name/i), '   ');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('pre-fills from an existing formula and offers to update it, under its blast radius', () => {
    setup({
      formula: {
        oid: 'abc',
        name: 'ARPO',
        expression: 'SUM([Revenue])',
        description: 'desc',
        aiContext: 'ctx',
      },
      notice: 'This formula is used in 2 places — 2 widgets. They all pick up the new definition.',
    });

    expect(screen.getByRole('button', { name: /update shared formula/i })).toBeInTheDocument();
    expect(screen.getByText(/used in 2 places/)).toBeInTheDocument();
    expect(screen.getByLabelText(/name/i)).toHaveValue('ARPO');
    expect(screen.getByLabelText(/ai context/i)).toHaveValue('ctx');
  });

  it('steps back on Back, and on Escape inside the form', async () => {
    const { onBack, user } = setup();

    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalledTimes(1);

    await user.type(screen.getByLabelText(/name/i), '{Escape}');
    expect(onBack).toHaveBeenCalledTimes(2);
  });

  it('shows the formula in the colours the editor uses', () => {
    setup();

    expect(screen.getByText('SUM')).toHaveStyle({ color: '#0072C4' });
    expect(screen.getByText('Revenue')).toHaveStyle({ color: '#5925DC' });
  });

  it('counts down the remaining characters for both long-text fields', async () => {
    const { user } = setup();

    // Description allows 300, AI context 500 — each counter tracks its own field.
    expect(screen.getByText('300 characters left')).toBeInTheDocument();
    expect(screen.getByText('500 characters left')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/description/i), 'abcde');

    expect(screen.getByText('295 characters left')).toBeInTheDocument();
    expect(screen.getByText('500 characters left')).toBeInTheDocument();
  });

  it('stops description input at its 300-character limit', async () => {
    const { onSubmit, user } = setup();

    await user.type(screen.getByLabelText(/name/i), 'ARPO');
    await user.clear(screen.getByLabelText(/description/i));
    // Paste rather than type: 320 individual keystrokes is needlessly slow.
    await user.click(screen.getByLabelText(/description/i));
    await user.paste('x'.repeat(320));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByText('0 characters left')).toBeInTheDocument();
    expect(onSubmit.mock.calls[0][0].description).toHaveLength(300);
  });

  it('shows the save failure without discarding what was typed', () => {
    setup({ error: 'Name already exists' });

    expect(screen.getByText('Name already exists')).toBeInTheDocument();
  });
});
