import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ruleValues } from '../__test-helpers__/style-rules';
import { tokens as T } from '../tokens';
import type { FormulaColumn, FormulaEditorConfig } from '../types';
import { FormulaEditor } from './formula-editor';

// The editor's AI needs a backend; a host callback is the simplest one, and it keeps these tests
// away from the Sisense context entirely.
vi.mock('../hooks/use-formula-ai', () => ({
  useFormulaAi: () => ({ isAvailable: false, generate: vi.fn(), explain: vi.fn() }),
}));
vi.mock('../hooks/use-server-validation', () => ({
  useServerValidation: () => ({ isValidating: false, serverDiagnostic: null }),
}));
vi.mock('./results-preview', () => ({ ResultsPreview: () => null }));

const columns: FormulaColumn[] = [
  { name: 'Revenue', table: 'Commerce', type: 'numeric', element: {} as FormulaColumn['element'] },
];

const setup = (config?: FormulaEditorConfig, defaultExpression?: string) =>
  render(
    <FormulaEditor
      open
      columns={columns}
      defaultExpression={defaultExpression}
      config={config}
      onRequestAiFormula={vi.fn()}
      onExplainFormula={vi.fn()}
      onCancel={vi.fn()}
    />,
  );

const promptBar = () => screen.queryByPlaceholderText(/describe what you want to calculate/i);
const explainBtn = () => screen.queryByRole('button', { name: 'Explain' });

describe('FormulaEditor AI configuration', () => {
  it('writes Accept and Reject in the inks of their own fills', async () => {
    const user = userEvent.setup();
    render(
      <FormulaEditor
        open
        columns={columns}
        onRequestAiFormula={vi.fn().mockResolvedValue({ expression: '[Revenue] * 2' })}
        onExplainFormula={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    await user.click(screen.getByPlaceholderText(/describe what you want to calculate/i));
    await user.paste('twice the revenue');
    await user.click(screen.getByRole('button', { name: 'Generate' }));

    const accept = await screen.findByRole('button', { name: 'Accept' });
    expect(ruleValues(accept, 'color')).toContain(T.brandText);
    const reject = screen.getByRole('button', { name: 'Reject' });
    expect(ruleValues(reject, 'color')).toContain(T.secondaryText);
  });

  it('disables Explain until there is a formula to explain', () => {
    setup();
    expect(explainBtn()).toBeDisabled();
    expect(explainBtn()).toHaveAttribute('title', 'Write a formula to explain it');
  });

  it('enables Explain for a formula', () => {
    setup(undefined, 'SUM([Revenue])');
    expect(explainBtn()).toBeEnabled();
  });

  it('offers both features by default', () => {
    setup();

    expect(promptBar()).toBeInTheDocument();
    expect(explainBtn()).toBeInTheDocument();
  });

  it('hides the prompt bar when generation is off, keeping Explain', () => {
    setup({ ai: { generateFormula: false } });

    expect(promptBar()).not.toBeInTheDocument();
    expect(explainBtn()).toBeInTheDocument();
  });

  it('hides Explain when explanation is off, keeping the prompt bar', () => {
    setup({ ai: { explainFormula: false } });

    expect(explainBtn()).not.toBeInTheDocument();
    expect(promptBar()).toBeInTheDocument();
  });

  it('hides every AI control when both are off', () => {
    setup({ ai: { generateFormula: false, explainFormula: false } });

    expect(promptBar()).not.toBeInTheDocument();
    expect(explainBtn()).not.toBeInTheDocument();
  });

  it('keeps the result preview — it is not an AI feature', () => {
    setup({ ai: { generateFormula: false, explainFormula: false } });

    // Always shown now: the splitter above it is there whenever the preview is.
    expect(
      screen.getByRole('separator', { name: /resize the results preview/i }),
    ).toBeInTheDocument();
  });

  it('still honours the deprecated enableAi=false as an all-off switch', () => {
    render(
      <FormulaEditor
        open
        columns={columns}
        enableAi={false}
        onRequestAiFormula={vi.fn()}
        onExplainFormula={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(promptBar()).not.toBeInTheDocument();
    expect(explainBtn()).not.toBeInTheDocument();
  });
});
