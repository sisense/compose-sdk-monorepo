import { createRef } from 'react';

import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ruleValues } from '../__test-helpers__/style-rules';
import type { CodeEditorHandle } from '../engine/code-editor';
import { FormulaCard } from './formula-card';

const explain = {
  active: false,
  busy: false,
  result: null,
  error: null,
  onToggle: vi.fn(),
  onClose: vi.fn(),
};

describe('FormulaCard', () => {
  it('scrolls a long error past three lines, so the formula keeps its room', () => {
    const message = `Invalid formula syntax: ${'unexpected token after the closing bracket; '.repeat(
      12,
    )}formula was not saved`;
    render(
      <FormulaCard
        editorRef={createRef<CodeEditorHandle>()}
        value="SUM([Cost]"
        onChange={vi.fn()}
        onHistoryChange={vi.fn()}
        catalog={[]}
        columns={[]}
        onChipClick={vi.fn()}
        statusKind="error"
        errorCount={1}
        errorMessage={message}
        explain={explain}
      />,
    );

    const status = screen.getByText(message);
    // The only rule that sets each, so one added later to undo the cap fails here.
    expect(ruleValues(status, 'max-height')).toEqual(['45px']);
    expect(ruleValues(status, 'line-height')).toEqual(['15px']);
    expect(ruleValues(status, 'overflow-y')).toEqual(['auto']);
    expect(ruleValues(status, 'overflow-wrap')).toEqual(['anywhere']);
  });
});
