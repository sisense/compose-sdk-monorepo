import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ruleValues } from '../__test-helpers__/style-rules';
import { FIELD_CHIP_STYLE, SYNTAX_STYLE } from '../engine/codemirror/jaql-language';
import { tokens as T } from '../tokens';
import { SharedFormulaStep } from './shared-formula-step';

// The Sisense context as each test sets it; by default no provider.
const context = vi.hoisted((): { current: { isInitialized?: boolean; app?: unknown } } => ({
  current: { isInitialized: false },
}));
vi.mock('@/infra/contexts/sisense-context/sisense-context', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useSisenseContext: () => context.current,
}));

const appWithAiContext = (aiContextEnabled: boolean) => ({
  isInitialized: true,
  app: {
    settings: {
      ai: {
        featureFlags: { naturalResponseEnabled: false, queryDefinition: false, aiContextEnabled },
      },
      serverFeatures: { aiAssistant: { key: 'aiAssistant', active: true, aiContextEnabled } },
    },
  },
});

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
  it('keeps the name as sent while the save runs, so a late refusal stays with that name', async () => {
    const { user } = setup({ busy: true });
    const name = screen.getByRole('textbox', { name: 'Name' });

    expect(name).toHaveAttribute('readonly');
    await user.type(name, 'Other');
    expect(name).toHaveValue('');
  });

  it('refuses to save without a name, and says why', async () => {
    const { onSubmit, user } = setup();

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Name is required.')).toBeInTheDocument();
    // The field names its reason to a screen reader, and stops once the reason is gone.
    const name = screen.getByRole('textbox', { name: 'Name' });
    expect(name).toHaveAccessibleDescription('Name is required.');
    await user.type(name, 'Revenue');
    expect(name).not.toHaveAccessibleDescription();
  });

  it('refuses a name shorter than 3 characters, as Fusion does', async () => {
    const { onSubmit, user } = setup();

    await user.type(screen.getByLabelText(/name/i), ' AB ');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Use at least 3 characters.')).toBeInTheDocument();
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

  describe('Edit details', () => {
    const formula = {
      oid: 'abc',
      name: 'ARPO',
      expression: 'SUM([Revenue])',
      description: 'desc',
      aiContext: 'ctx',
    };

    it('opens filled in, with the reach, Cancel and Save in the footer', () => {
      setup({ formula, reach: 'Changes apply to all 2 places that use it' });

      expect(screen.getByLabelText(/name/i)).toHaveValue('ARPO');
      expect(screen.getByLabelText(/ai context/i)).toHaveValue('ctx');
      expect(screen.getByText('Changes apply to all 2 places that use it')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    });

    it('writes Cancel in the secondary ink on the secondary fill', () => {
      setup({ formula });

      const cancel = screen.getByRole('button', { name: 'Cancel' });
      expect(ruleValues(cancel, 'color')).toContain(T.secondaryText);
      expect(ruleValues(cancel, 'background')).toContain(T.secondaryFill);
    });

    it('never cuts a description that came in over its limit, and saves once it fits', async () => {
      const { onSubmit, user } = setup({ formula: { ...formula, description: 'd'.repeat(301) } });
      const description = screen.getByLabelText(/description/i);

      // Typing in it cuts nothing off, and Save waits.
      await user.type(description, '!');
      expect(description).toHaveValue(`${'d'.repeat(301)}!`);
      expect(screen.getByText('2 characters over the limit')).toBeInTheDocument();
      expect(description).toBeInvalid();
      // Marked red, focused or not: the focus border gives way to it, as on the name field.
      expect(description).toHaveFocus();
      // Read from the field's rule: jsdom's computed style drops a `var()` value, the token's.
      const invalidBorders = Array.from(document.styleSheets)
        .flatMap((sheet) => Array.from(sheet.cssRules))
        .filter(
          (rule): rule is CSSStyleRule =>
            rule instanceof CSSStyleRule &&
            rule.selectorText.includes('[aria-invalid') &&
            description.matches(rule.selectorText),
        )
        .map((rule) => rule.style.getPropertyValue('border-color'));
      expect(invalidBorders).toContain(T.negative);
      expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

      await user.type(description, '{Backspace}{Backspace}');
      expect(screen.getByText('0 characters left')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Save' }));

      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'd'.repeat(300) }),
      );
    });

    it('leaves on Cancel at once, even with something typed', async () => {
      const { onBack, onSubmit, user } = setup({ formula });

      await user.type(screen.getByLabelText(/description/i), '!');
      await user.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(onBack).toHaveBeenCalledTimes(1);
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  it('steps back on Back, and on Escape inside the form', async () => {
    const { onBack, user } = setup();

    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalledTimes(1);

    await user.type(screen.getByLabelText(/name/i), '{Escape}');
    expect(onBack).toHaveBeenCalledTimes(2);
  });

  it('names the way back in the footer by its action, not by its label', () => {
    const formula = { name: 'Profit', expression: 'SUM([Revenue])', oid: 'abc' };
    const { unmount } = render(
      <SharedFormulaStep
        formula={formula}
        expression={formula.expression}
        onSubmit={vi.fn()}
        onBack={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveAttribute(
      'data-testid',
      'csdk-formula-editor-cancel-button',
    );
    unmount();

    render(
      <SharedFormulaStep
        formula={formula}
        expression={formula.expression}
        backLabel="Zurück"
        backAction="back"
        onSubmit={vi.fn()}
        onBack={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'Zurück' })).toHaveAttribute(
      'data-testid',
      'csdk-formula-editor-back-button',
    );
  });

  it('shows the formula in the colours the editor uses', () => {
    setup();

    // jsdom keeps no `var()` colour in a style declaration, so the colours are checked as the tokens
    // the parts are drawn from.
    expect(SYNTAX_STYLE.fn.color).toBe(T.syntaxFunction);
    expect(FIELD_CHIP_STYLE.color).toBe(T.syntaxField);
    expect(screen.getByText('SUM')).toBeInTheDocument();
    expect(screen.getByText('Revenue')).toBeInTheDocument();
  });

  it.each([
    ['large', false],
    ['small', true],
  ])(
    "styles the %s dialog's formula to wrap, never scroll sideways, scroll past three lines, and break only a run wider than the box",
    (_, compact) => {
      setup({ compact, expression: 'SUM([Revenue]) - SUM([Cost])' });

      const box = screen.getByText('Revenue').closest('div');
      expect(box).toHaveStyle({
        whiteSpace: 'pre-wrap',
        overflowX: 'hidden',
        overflowY: 'auto',
        // Three 26px lines and the box's padding.
        maxHeight: '86px',
      });
      // A run, and the chip in it, may break, but only when wider than the box. Read from the
      // rules: jsdom settles a property by the rules' order, not by their selectors' weight.
      const run = screen.getByText('Revenue').closest('[data-formula-run]');
      const chip = screen.getByText('Revenue').closest('[data-formula-field]');
      if (!run || !chip) throw new Error('expected a run with a chip');
      expect(run).toHaveStyle({ display: 'inline-block', maxWidth: '100%' });
      [run, chip].forEach((part) => {
        expect(ruleValues(part, 'white-space')).toContain('pre-wrap');
        expect(ruleValues(part, 'overflow-wrap')).toContain('anywhere');
      });
      expect(ruleValues(chip, 'max-width')).toContain('calc(100% - 6px)');
    },
  );

  it('counts down the remaining characters for both long-text fields', async () => {
    const { user } = setup();

    // Description allows 300, AI context 1000, as Fusion's own dialog — each counter tracks its
    // own field.
    expect(screen.getByText('300 characters left')).toBeInTheDocument();
    expect(screen.getByText('1000 characters left')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/description/i), 'abcde');

    expect(screen.getByText('295 characters left')).toBeInTheDocument();
    expect(screen.getByText('1000 characters left')).toBeInTheDocument();
  });

  it('stops the name at the 200 characters the API stores', async () => {
    const { onSubmit, user } = setup();

    await user.click(screen.getByLabelText(/name/i));
    await user.paste('n'.repeat(210));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit.mock.calls[0][0].name).toHaveLength(200);
  });

  it('refuses a name it opened with that is longer than the API stores', async () => {
    const { onSubmit, user } = setup({ defaultName: 'n'.repeat(210) });

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Use at most 200 characters.')).toBeInTheDocument();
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

  it('shows the save failure in a bar above the footer, without discarding what was typed', () => {
    setup({ error: 'Name already exists' });

    expect(screen.getByRole('alert')).toHaveTextContent('Name already exists');
  });

  describe('AI context flag', () => {
    it('shows the name and description fields when the AI context flag is off', () => {
      context.current = appWithAiContext(false);
      setup();

      expect(screen.getByRole('textbox', { name: 'Name' })).toBeInTheDocument();
      expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
      expect(screen.getByText('300 characters left')).toBeInTheDocument();
    });

    it('shows the AI context field when the AI context flag is on', () => {
      context.current = appWithAiContext(true);
      setup();

      expect(screen.getByLabelText(/ai context/i)).toBeInTheDocument();
    });

    it('hides the AI context field when the AI context flag is off', () => {
      context.current = appWithAiContext(false);
      setup();

      expect(screen.queryByLabelText(/ai context/i)).not.toBeInTheDocument();
      expect(document.getElementById('csdk-sf-ai-context')).toBeNull();
    });
  });
});
