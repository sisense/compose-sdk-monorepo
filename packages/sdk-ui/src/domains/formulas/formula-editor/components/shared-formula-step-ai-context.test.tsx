import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { SharedFormulaStep } from './shared-formula-step';

// An instance with the AI context setting off.
vi.mock('../hooks/use-ai-context-enabled', () => ({ useAiContextEnabled: () => false }));

const setup = (props: Partial<React.ComponentProps<typeof SharedFormulaStep>> = {}) => {
  const onSubmit = vi.fn();
  const onDraftChange = vi.fn();
  render(
    <SharedFormulaStep
      expression="SUM([Revenue])"
      onSubmit={onSubmit}
      onBack={vi.fn()}
      onDraftChange={onDraftChange}
      {...props}
    />,
  );
  return { onSubmit, onDraftChange, user: userEvent.setup() };
};

describe('SharedFormulaStep with the AI context setting off', () => {
  it('saves a new formula without AI context', async () => {
    const { onSubmit, user } = setup();

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'ARPO');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'ARPO', aiContext: undefined }),
    );
  });

  it('keeps the saved AI context of a formula being edited', async () => {
    const { onSubmit, onDraftChange, user } = setup({
      formula: { oid: 'abc', name: 'ARPO', expression: 'SUM([Revenue])', aiContext: 'ctx' },
    });

    expect(screen.queryByLabelText(/ai context/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'ARPO', aiContext: 'ctx' }),
    );
    expect(onDraftChange).toHaveBeenLastCalledWith(expect.objectContaining({ aiContext: 'ctx' }));
  });

  it('does not hold Save back for a hidden AI context over its limit', async () => {
    const { onSubmit, user } = setup({
      formula: {
        oid: 'abc',
        name: 'ARPO',
        expression: 'SUM([Revenue])',
        aiContext: 'x'.repeat(1001),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).toHaveBeenCalled();
  });
});
