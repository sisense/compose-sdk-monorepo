import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { FormulaColumn, FormulaEditorProps } from '../types';
import { FormulaEditor } from './formula-editor';

vi.mock('../hooks/use-formula-ai', () => ({
  useFormulaAi: () => ({ isAvailable: false, generate: vi.fn(), explain: vi.fn() }),
}));
vi.mock('../hooks/use-server-validation', () => ({
  useServerValidation: () => ({ isValidating: false, serverDiagnostic: null }),
}));
vi.mock('./results-preview', () => ({ ResultsPreview: () => null }));

/*
 * Each test drives a large, heavily styled tree through several user interactions, a few hundred
 * ms locally but several times that on a busy CI runner. The tests are kept cheap; this is the
 * backstop against the default 5s limit.
 */
vi.setConfig({ testTimeout: 15_000 });

const columns: FormulaColumn[] = [
  { name: 'Revenue', table: 'Commerce', type: 'numeric', element: {} as FormulaColumn['element'] },
];

/** Below a host's header, 15px off the other viewport edges. */
const inset = { top: 63, right: 15, bottom: 15, left: 15 };
/** Beside the item that opened the editor. */
const smallBox = { width: 720, height: 560, top: 120, left: 300 };

const setup = (props: Partial<FormulaEditorProps> = {}) =>
  render(<FormulaEditor open columns={columns} onCancel={vi.fn()} {...props} />);

// A new formula is titled Formula; one opened with an expression, Edit formula.
const dialog = (name = 'Formula') => screen.getByRole('dialog', { name });

describe('FormulaEditor placement', () => {
  it('opens small, centered at 720 × 560', () => {
    setup();

    expect(dialog().style).toMatchObject({ width: '720px', height: '560px', position: '' });
    expect(screen.getByRole('tab', { name: 'Formulas' })).toBeInTheDocument();
  });

  it('opens small at the box the host asks for', () => {
    setup({ smallBox });

    expect(dialog().style).toMatchObject({
      position: 'absolute',
      top: '120px',
      left: '300px',
      width: '720px',
    });
  });

  it('stretches the large size over the inset, 40px from every edge by default', () => {
    const { unmount } = setup({ defaultSize: 'large' });
    expect(dialog().style).toMatchObject({ position: 'absolute', top: '40px', left: '40px' });
    expect(screen.getByRole('tab', { name: 'Shared formulas' })).toBeInTheDocument();
    unmount();

    setup({ defaultSize: 'large', inset });
    expect(dialog().style).toMatchObject({ top: '63px', right: '15px', left: '15px' });
  });

  it('opens on the Columns tab', () => {
    setup({ smallBox });
    expect(screen.getByRole('tab', { name: 'Columns' })).toHaveAttribute('aria-selected', 'true');
  });

  it('expands and collapses without losing the formula or the open tab', async () => {
    const onSizeChange = vi.fn();
    setup({ smallBox, inset, defaultExpression: 'SUM([Revenue])', onSizeChange });
    const user = userEvent.setup({ delay: null });
    await user.click(screen.getByRole('tab', { name: 'Functions' }));

    await user.click(screen.getByRole('button', { name: 'Expand' }));

    expect(onSizeChange).toHaveBeenLastCalledWith('large');
    expect(dialog('Edit formula').style).toMatchObject({ top: '63px', left: '15px' });
    expect(screen.getByRole('tab', { name: 'Functions' })).toHaveAttribute('aria-selected', 'true');
    expect(document.querySelector('[data-chip="Revenue"]')).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'Collapse' }));

    expect(onSizeChange).toHaveBeenLastCalledWith('small');
    expect(dialog('Edit formula').style).toMatchObject({ top: '120px', left: '300px' });
  });

  it('follows a host-controlled size, and hides the switch when the host fixes it', async () => {
    const onSizeChange = vi.fn();
    const { rerender } = setup({ size: 'small', onSizeChange });
    const user = userEvent.setup({ delay: null });

    await user.click(screen.getByRole('button', { name: 'Expand' }));
    expect(onSizeChange).toHaveBeenCalledWith('large');
    // Nothing changes until the host passes the new size.
    expect(screen.getByRole('button', { name: 'Expand' })).toBeInTheDocument();

    rerender(<FormulaEditor open columns={columns} size="large" onSizeChange={onSizeChange} />);
    expect(screen.getByRole('button', { name: 'Collapse' })).toBeInTheDocument();

    rerender(<FormulaEditor open columns={columns} size="large" />);
    expect(screen.queryByRole('button', { name: /^(expand|collapse)$/i })).not.toBeInTheDocument();
  });

  it('places the loading placeholder where the editor will be, at the same size', () => {
    const { rerender } = setup({ smallBox, loading: true });
    expect(dialog().style).toMatchObject({ position: 'absolute', top: '120px', left: '300px' });

    rerender(<FormulaEditor open columns={columns} smallBox={smallBox} />);
    expect(dialog().style).toMatchObject({ position: 'absolute', top: '120px', left: '300px' });
  });

  it('dims the page behind by default and takes the backdrop colour the host asks for', () => {
    const { unmount } = setup();
    expect(dialog().parentElement?.style.background).toBe('rgba(48, 48, 48, 0.2)');
    unmount();

    setup({ smallBox, backdropColor: 'transparent' });
    expect(dialog().parentElement?.style.background).toBe('transparent');
  });
});
