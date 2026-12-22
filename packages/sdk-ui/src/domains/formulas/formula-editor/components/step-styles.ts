import { css } from '@emotion/react';
import styled from '@emotion/styled';

import { tokens as T } from '../tokens';
import { scrollArea } from './common-styles';

/**
 * The root of one view (editor, edit, a step, a dialog), the scope a test finds its footer buttons
 * in: `display: contents`, so it takes no room of its own, and `none` while the view is hidden.
 * Footer buttons carry the id of their action (`apply`, `back`, `save`…), the same in every view.
 */
export const ViewRoot = styled.div<{ $hidden?: boolean }>`
  display: ${({ $hidden }) => ($hidden ? 'none' : 'contents')};
`;

/**
 * A step's body: it fills the frame where the editor's body was, and scrolls.
 */
export const StepBody = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  outline: none;
  display: flex;
  justify-content: center;
  background: ${T.bgPrimary};
  ${scrollArea}
`;

/**
 * A band across the frame under the title bar, no fill and no rule, its content in the steps'
 * column: a token filter's Source, the formula Ranked by ranks by.
 */
export const StepBand = styled.div`
  flex: none;
`;

/**
 * The square pencil that opens something to edit: Manage's formula and details, the formula Ranked
 * by ranks by.
 */
export const PencilButton = styled.button`
  flex: none;
  width: 28px;
  height: 28px;
  box-sizing: border-box;
  padding: 0;
  border: 1px solid ${T.borderDefault};
  background: ${T.bgPrimary};
  border-radius: ${T.radiusS};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  &:hover {
    background: ${T.bgSunken};
  }
`;

/** Every step's column, centred in the frame: a token's filter, Ranked by and the forms alike. */
export const STEP_COLUMN_WIDTH = 720;

/** The column's sides: 640 px of content, 40 px in on the small editor. */
export const STEP_COLUMN_SIDE = 40;

/**
 * The step's content keeps one readable column, centered in either size — the column every step
 * shares, so moving between the steps of one frame moves no edge.
 */
export const StepColumn = styled.div`
  box-sizing: border-box;
  flex: 1;
  min-width: 0;
  max-width: ${STEP_COLUMN_WIDTH}px;
  padding: 28px ${STEP_COLUMN_SIDE}px;
  display: flex;
  flex-direction: column;
  gap: 26px;
`;

/**
 * The same footer row as the editor's, so the frame keeps its shape when a step opens.
 */
export const StepFooter = styled.div`
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 52px;
  box-sizing: border-box;
  padding: 10px 16px;
  background: ${T.bgPrimary};
  border-top: 1px solid ${T.borderDefault};
`;

/**
 * The note at the start of a step's footer — who sees the result, or what it applies to.
 */
export const StepNote = styled.span`
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: ${T.fontDisplay};
  font-size: 13px;
  line-height: 18px;
  color: ${T.textSecondary};
`;

/**
 * Back, in a step's footer.
 */
export const StepBackButton = styled.button`
  height: 28px;
  padding: 0 16px;
  border: none;
  background: ${T.secondaryFill};
  border-radius: ${T.radiusS};
  font-family: ${T.fontDisplay};
  font-size: 13px;
  color: ${T.secondaryText};
  cursor: pointer;
`;

/**
 * The step's action — Save, Update shared formula, Apply. Inactive while it cannot be pressed.
 */
export const StepActionButton = styled(StepBackButton)`
  background: ${T.brand};
  color: ${T.brandText};
  display: flex;
  align-items: center;
  gap: 6px;

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

/**
 * A field's label, above it: Name, Formula, Type, Data source — as the control library's fields
 * label themselves: 13px, semibold, in the primary text colour, 8px above the box.
 */
export const StepLabel = styled.label`
  display: block;
  margin-bottom: 8px;
  font-family: ${T.fontUi};
  font-size: 13px;
  font-weight: 600;
  line-height: 16px;
  color: ${T.textPrimary};
`;

/**
 * The control library's field focus: the page-coloured 1px gap and a 2px brand ring around the box,
 * easing in and out; an invalid field keeps its red border and shows its focus as a solid red ring.
 */
export const stepFocusRing = css`
  transition: border-color 0.12s ease, box-shadow 0.12s ease;
  &:focus:not([aria-invalid='true']) {
    box-shadow: 0 0 0 1px ${T.bgPrimary}, 0 0 0 3px ${T.brand};
  }
  &:focus[aria-invalid='true'] {
    box-shadow: ${T.shadowFocusNegative};
  }
`;

// A step's single-line field: a name, a search. The library's field at its "m" size: 32px, a 1px
// light border, 4px corners, 8px of padding each side.
export const StepInput = styled.input<{ $invalid?: boolean }>`
  width: 100%;
  box-sizing: border-box;
  height: 32px;
  padding: 2px 8px;
  background: ${T.bgPrimary};
  border: 1px solid ${({ $invalid }) => ($invalid ? T.negative : T.borderDefault)};
  border-radius: ${T.radiusS};
  font-family: ${T.fontUi};
  font-size: 13px;
  color: ${T.textPrimary};
  outline: none;
  ${stepFocusRing}
  &::placeholder {
    color: ${T.textTertiary};
  }
`;

/**
 * What is wrong with a field, under it.
 */
export const StepFieldError = styled.div`
  margin-top: 4px;
  font-family: ${T.fontUi};
  font-size: 12px;
  color: ${T.negative};
`;

/**
 * The width of the editor's side panel — the Columns rail and Manage's details alike — at full size,
 * and in the small dialog the rail's least width, which Manage takes until the rail has shown the one
 * it has.
 */
export const SIDE_PANEL_WIDTH = '320px';
export const COMPACT_SIDE_PANEL_WIDTH = '240px';
