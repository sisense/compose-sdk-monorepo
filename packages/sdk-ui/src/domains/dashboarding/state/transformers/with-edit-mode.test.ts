import { createTestState } from '../__test-helpers__/state-fixtures.js';
import { withEditMode } from './with-edit-mode.js';

describe('withEditMode', () => {
  it('records the edit mode in the session and leaves the document untouched', () => {
    const state = createTestState();

    const next = withEditMode({ isEditing: true })(state);

    expect(next.session.editMode).toEqual({ isEditing: true, batch: null });
    expect(next.document).toBe(state.document);
  });

  it('is a no-op (same reference) for an unchanged value', () => {
    const state = createTestState();

    expect(withEditMode({ isEditing: false })(state)).toBe(state);
  });
});
